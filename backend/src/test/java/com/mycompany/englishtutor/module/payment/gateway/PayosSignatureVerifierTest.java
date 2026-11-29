package com.mycompany.englishtutor.module.payment.gateway;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.payment.config.PayosProperties;
import com.mycompany.englishtutor.shared.exception.AppException;

class PayosSignatureVerifierTest {
    @Test
    void acceptsValidSignatureAndRejectsInvalidOrMissingSignature() throws Exception {
        PayosProperties properties = new PayosProperties();
        properties.setEnabled(true);
        properties.setClientId("client");
        properties.setApiKey("api");
        properties.setChecksumKey("checksum");
        PayosSignatureVerifier verifier = new PayosSignatureVerifier(properties);
        var data = new ObjectMapper().readTree("{\"amount\":3000,\"description\":\"VQRIO123\",\"orderCode\":123,\"code\":\"00\"}");
        String canonical = "amount=3000&code=00&description=VQRIO123&orderCode=123";

        verifier.verify(data, hmac(canonical, "checksum"));
        assertThatThrownBy(() -> verifier.verify(data, "invalid"))
                .isInstanceOf(AppException.class);
        assertThatThrownBy(() -> verifier.verify(data, null))
                .isInstanceOf(AppException.class);
    }

    private static String hmac(String body, String key) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        StringBuilder result = new StringBuilder();
        for (byte value : mac.doFinal(body.getBytes(StandardCharsets.UTF_8)))
            result.append(String.format("%02x", value));
        return result.toString();
    }
}
