package com.mycompany.englishtutor.module.payment.gateway;

import java.io.IOException;
import java.net.URI;
import java.security.GeneralSecurityException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.payment.config.PayosProperties;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class PayosHttpGateway implements PayosGateway {
    private final PayosProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final PayosSignatureVerifier signatureVerifier;

    public PayosHttpGateway(PayosProperties properties, ObjectMapper objectMapper,
            PayosSignatureVerifier signatureVerifier) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.signatureVerifier = signatureVerifier;
        this.httpClient = HttpClient.newBuilder().connectTimeout(properties.timeout()).build();
    }

    @Override
    public CreatePaymentResponse createPayment(CreatePaymentRequest request) {
        requireConfigured();
        // Gửi hạn cho PayOS để mã cũ thật sự không nhận tiền khi hệ thống tạo mã mới.
        OffsetDateTime expiresAt = OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(15);
        try {
            String body = objectMapper.writeValueAsString(Map.of(
                    "orderCode", Long.parseLong(request.orderCode()),
                    "amount", request.amount().longValueExact(),
                    "description", request.description(),
                    "returnUrl", request.returnUrl(),
                    "cancelUrl", request.cancelUrl(),
                    "expiredAt", expiresAt.toEpochSecond(),
                    "signature", createPaymentSignature(request)));
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(trimSlash(properties.getBaseUrl()) + "/v2/payment-requests"))
                    .timeout(properties.timeout())
                    .header("x-client-id", properties.getClientId())
                    .header("x-api-key", properties.getApiKey())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("PayOS tạo QR thất bại, HTTP status={}, body={}", response.statusCode(), response.body());
                throw new AppException(ErrorCode.PAYOS_CREATE_FAILED);
            }
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode data = root.path("data");
            if (!data.isObject() || !data.hasNonNull("orderCode") || !data.hasNonNull("amount")
                    || (!data.hasNonNull("qrCode") && !data.hasNonNull("checkoutUrl"))) {
                log.warn("PayOS trả về dữ liệu tạo QR không hợp lệ, body={}", response.body());
                throw new AppException(ErrorCode.PAYOS_CREATE_FAILED);
            }
            return new CreatePaymentResponse(
                    data.path("orderCode").asText(),
                    data.path("amount").decimalValue(),
                    textOrNull(data, "checkoutUrl"),
                    textOrNull(data, "qrCode"),
                    expiresAt,
                    textOrNull(data, "description"),
                    textOrNull(data, "bin"),
                    textOrNull(data, "accountNumber"),
                    textOrNull(data, "accountName"));
        } catch (AppException e) {
            log.warn("PayOS từ chối tạo QR, orderCode={}, amount={}, errorCode={}",
                    request.orderCode(), request.amount(), e.getErrorCode().getCode());
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AppException(ErrorCode.PAYOS_CREATE_FAILED);
        } catch (IOException | RuntimeException e) {
            log.warn("PayOS không phản hồi khi tạo QR: {}", e.getClass().getSimpleName());
            throw new AppException(ErrorCode.PAYOS_CREATE_FAILED);
        }
    }

    @Override
    public PaymentStatusResult getPayment(String orderCode) {
        requireConfigured();
        try {
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(trimSlash(properties.getBaseUrl()) + "/v2/payment-requests/" + Long.parseLong(orderCode)))
                    .timeout(properties.timeout())
                    .header("x-client-id", properties.getClientId())
                    .header("x-api-key", properties.getApiKey())
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode data = objectMapper.readTree(response.body()).path("data");
            if (response.statusCode() != 200 || !data.hasNonNull("status")) {
                log.warn("PayOS không trả trạng thái, orderCode={}, HTTP status={}", orderCode, response.statusCode());
                throw new AppException(ErrorCode.PAYOS_STATUS_FAILED);
            }
            return new PaymentStatusResult(data.path("status").asText(), data.path("amountPaid").decimalValue(),
                    response.body());
        } catch (AppException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AppException(ErrorCode.PAYOS_STATUS_FAILED);
        } catch (IOException | RuntimeException e) {
            log.warn("PayOS không phản hồi khi hỏi trạng thái: {}", e.getClass().getSimpleName());
            throw new AppException(ErrorCode.PAYOS_STATUS_FAILED);
        }
    }

    @Override
    public WebhookNotification verifyAndParseWebhook(String rawBody) {
        requireConfigured();
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            JsonNode data = root.path("data");
            String signature = textOrNull(root, "signature");
            signatureVerifier.verify(data, signature);
            String orderCode = textOrNull(data, "orderCode");
            String status = textOrNull(data, "code");
            if (orderCode == null || status == null || !data.hasNonNull("amount")) {
                throw new AppException(ErrorCode.INVALID_WEBHOOK);
            }
            return new WebhookNotification(orderCode, textOrNull(root, "id"), status,
                    data.path("amount").decimalValue(), textOrNull(data, "description"), rawBody);
        } catch (AppException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw new AppException(ErrorCode.INVALID_WEBHOOK);
        }
    }

    private String createPaymentSignature(CreatePaymentRequest request) {
        String data = "amount=" + request.amount().longValueExact()
                + "&cancelUrl=" + request.cancelUrl()
                + "&description=" + request.description()
                + "&orderCode=" + Long.parseLong(request.orderCode())
                + "&returnUrl=" + request.returnUrl();
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.getChecksumKey().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không thể tạo chữ ký PayOS", e);
        }
    }

    private void requireConfigured() {
        if (!properties.isConfigured()) throw new AppException(ErrorCode.PAYOS_NOT_CONFIGURED);
    }

    private static String trimSlash(String value) { return value == null ? "" : value.replaceAll("/$", ""); }

    private static String textOrNull(JsonNode node, String field) {
        return node.hasNonNull(field) ? node.path(field).asText() : null;
    }
}
