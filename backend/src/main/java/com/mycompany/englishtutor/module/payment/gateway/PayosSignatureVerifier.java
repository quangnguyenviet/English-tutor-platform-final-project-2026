package com.mycompany.englishtutor.module.payment.gateway;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Map;
import java.util.stream.Collectors;

import com.fasterxml.jackson.databind.JsonNode;

import org.springframework.stereotype.Component;

import com.mycompany.englishtutor.module.payment.config.PayosProperties;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/**
 * Xác thực chữ ký webhook PayOS theo cơ chế HMAC-SHA256 (tài liệu PayOS:
 * header {@code x-callback-signature} = hex(HMAC-SHA256(body, checksumKey))).
 * So sánh constant-time; thiếu/sai chữ ký đều bị từ chối trước khi ghi event.
 */
@Component
public class PayosSignatureVerifier {
    private final PayosProperties properties;

    public PayosSignatureVerifier(PayosProperties properties) {
        this.properties = properties;
    }

    /** Xác thực signature trong payload webhook theo canonical data của PayOS. */
    public void verify(JsonNode data, String signature) {
        if (!properties.isConfigured()) {
            throw new AppException(ErrorCode.PAYOS_NOT_CONFIGURED);
        }
        if (data == null || !data.isObject() || signature == null || signature.isBlank()) {
            throw new AppException(ErrorCode.INVALID_WEBHOOK);
        }
        String canonical = data.properties().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> entry.getKey() + "=" + canonicalValue(entry.getValue()))
                .collect(Collectors.joining("&"));
        String expected = hmacSha256Hex(canonical, properties.getChecksumKey());
        if (!constantTimeEquals(expected, signature)) {
            throw new AppException(ErrorCode.INVALID_WEBHOOK);
        }
    }

    private String canonicalValue(JsonNode value) {
        if (value == null || value.isNull()) return "";
        if (value.isContainerNode()) return value.toString();
        return value.asText();
    }

    private String hmacSha256Hex(String body, String key) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(body.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (GeneralSecurityException e) {
            // HmacSHA256 có mặt trên mọi JDK; không thể thất bại ở đây.
            throw new IllegalStateException("HmacSHA256 không khả dụng", e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        byte[] x = a.getBytes(StandardCharsets.UTF_8);
        byte[] y = b.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(x, y);
    }
}
