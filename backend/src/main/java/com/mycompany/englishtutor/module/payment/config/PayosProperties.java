package com.mycompany.englishtutor.module.payment.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.payment.payos")
public class PayosProperties {
    private String baseUrl = "https://api-merchant.payos.vn";
    private String clientId = "";
    private String apiKey = "";
    private String checksumKey = "";
    private String returnUrl = "";
    private String cancelUrl = "";
    private long timeoutMs = 10000;
    private boolean enabled;

    public boolean isConfigured() {
        return enabled && !clientId.isBlank() && !apiKey.isBlank() && !checksumKey.isBlank();
    }

    public Duration timeout() {
        return Duration.ofMillis(Math.max(1000, timeoutMs));
    }
}
