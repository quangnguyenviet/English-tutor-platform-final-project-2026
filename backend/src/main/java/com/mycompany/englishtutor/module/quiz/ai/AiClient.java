package com.mycompany.englishtutor.module.quiz.ai;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.function.BiConsumer;
import java.util.stream.Stream;

import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.ResourceAccessException;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.quiz.ai.dto.AiChatPayload;
import com.mycompany.englishtutor.module.quiz.ai.dto.AiChatResult;
import com.mycompany.englishtutor.module.quiz.config.AiProperties;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * HTTP client gọi AI Service (AD-2: Backend là cổng duy nhất, timeout 60s +
 * retry 1 lần — API_DESIGN §3.7). Mọi lỗi mạng / 5xx được map về
 * {@code AI_SERVICE_UNAVAILABLE} để giao diện hiện nút "Thử lại" (UC-T06 bước 4a).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiClient {

    private static final ObjectMapper JSON = Jackson2ObjectMapperBuilder.json().build();

    private final AiProperties aiProperties;

    private volatile RestClient restClient;
    private volatile HttpClient httpClient;

    private HttpClient streamClient() {
        if (httpClient == null) {
            synchronized (this) {
                if (httpClient == null) {
                    httpClient =
                            HttpClient.newBuilder()
                                    .version(HttpClient.Version.HTTP_1_1)
                                    .connectTimeout(Duration.ofSeconds(5))
                                    .build();
                }
            }
        }
        return httpClient;
    }

    private RestClient client() {
        if (restClient == null) {
            synchronized (this) {
                if (restClient == null) {
                    SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
                    factory.setConnectTimeout((int) Duration.ofSeconds(5).toMillis());
                    factory.setReadTimeout((int) Duration.ofSeconds(aiProperties.getTimeoutSeconds()).toMillis());
                    restClient =
                            RestClient.builder()
                                    .baseUrl(aiProperties.getServiceUrl())
                                    .requestFactory(factory)
                                    .build();
                }
            }
        }
        return restClient;
    }

    /** Gọi POST /api/v1/ai/quiz/chat, retry 1 lần khi lỗi 5xx/mạng. */
    public AiChatResult quizChat(AiChatPayload payload) {
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                return client()
                        .post()
                        .uri("/api/v1/ai/quiz/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept(MediaType.APPLICATION_JSON)
                        .body(payload)
                        .retrieve()
                        .body(AiChatResult.class);
            } catch (HttpServerErrorException ex) {
                log.warn(
                        "AI service lỗi (lần {}): {} {}",
                        attempt,
                        ex.getStatusCode(),
                        ex.getResponseBodyAsString());
                if (attempt == 2) {
                    throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
                }
            } catch (ResourceAccessException ex) {
                log.warn("Không gọi được AI service (lần {}): {}", attempt, ex.getMessage());
                if (attempt == 2) {
                    throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
                }
            }
        }
        throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
    }

    /** Gọi POST /api/v1/ai/quiz/chat/stream và đẩy từng SSE event (eventName, dataJson). */
    public void quizChatStream(AiChatPayload payload, BiConsumer<String, String> onEvent) {
        try {
            String bodyJson = JSON.writeValueAsString(payload);
            String baseUrl = aiProperties.getServiceUrl();
            String url = (baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl)
                    + "/api/v1/ai/quiz/chat/stream";

            HttpRequest request =
                    HttpRequest.newBuilder()
                            .uri(URI.create(url))
                            .timeout(Duration.ofSeconds(aiProperties.getTimeoutSeconds()))
                            .header("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                            .header("Accept", MediaType.TEXT_EVENT_STREAM_VALUE)
                            .POST(HttpRequest.BodyPublishers.ofString(bodyJson, StandardCharsets.UTF_8))
                            .build();

            HttpResponse<Stream<String>> response =
                    streamClient().send(request, HttpResponse.BodyHandlers.ofLines());
            if (response.statusCode() >= 400) {
                String errBody;
                try (Stream<String> lines = response.body()) {
                    errBody = lines.limit(20).collect(java.util.stream.Collectors.joining("\n"));
                }
                log.warn("AI service stream lỗi HTTP {}: {}", response.statusCode(), errBody);
                throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
            }

            try (Stream<String> lines = response.body()) {
                String currentEvent = "message";
                StringBuilder dataBuffer = new StringBuilder();
                var it = lines.iterator();
                while (it.hasNext()) {
                    String line = it.next();
                    if (line.isEmpty()) {
                        if (dataBuffer.length() > 0) {
                            onEvent.accept(currentEvent, dataBuffer.toString());
                            currentEvent = "message";
                            dataBuffer.setLength(0);
                        }
                    } else if (line.startsWith("event:")) {
                        currentEvent = line.substring(6).trim();
                    } else if (line.startsWith("data:")) {
                        if (dataBuffer.length() > 0) {
                            dataBuffer.append('\n');
                        }
                        dataBuffer.append(line.substring(5).trim());
                    }
                }
                if (dataBuffer.length() > 0) {
                    onEvent.accept(currentEvent, dataBuffer.toString());
                }
            }
        } catch (AppException ex) {
            throw ex;
        } catch (IOException | InterruptedException ex) {
            if (ex instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.warn("Không stream được từ AI service: {}", ex.getMessage());
            throw new AppException(ErrorCode.AI_SERVICE_UNAVAILABLE);
        }
    }
}
