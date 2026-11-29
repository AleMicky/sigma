package com.endecorani.sigma_api.config.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Integración con el microservicio externo de correo (SIGMA solo le envía la plantilla). */
@ConfigurationProperties(prefix = "mail-service")
public record MailServiceProperties(
        boolean enabled,
        String baseUrl,
        String sendPath,
        String apiKey
) {
    public boolean isConfigured() {
        return enabled && baseUrl != null && !baseUrl.isBlank();
    }
}
