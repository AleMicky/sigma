package com.endecorani.sigma_api.modules.workflow.infrastructure.mail;

import com.endecorani.sigma_api.config.mail.MailServiceProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Cliente del microservicio de correo. SIGMA envía la plantilla cruda más las variables del
 * proceso; el microservicio resuelve {@code ${variables}} y despacha el correo.
 */
@Component
public class MailServiceClient {

    private static final Logger log = LoggerFactory.getLogger(MailServiceClient.class);

    private final RestClient restClient;
    private final MailServiceProperties properties;

    public MailServiceClient(
            @Qualifier("mailServiceRestClient") RestClient restClient,
            MailServiceProperties properties
    ) {
        this.restClient = restClient;
        this.properties = properties;
    }

    public record MailRequest(
            String template,
            String subject,
            List<String> to,
            Map<String, Object> variables,
            String processInstanceId,
            String processDefinitionKey,
            String taskKey,
            String taskName
    ) {
    }

    public boolean isEnabled() {
        return properties.isConfigured();
    }

    /** Envío best-effort: un fallo del microservicio nunca debe romper el flujo de negocio. */
    public boolean enviar(MailRequest request) {
        if (!properties.isConfigured()) {
            return false;
        }
        String path = properties.sendPath() == null || properties.sendPath().isBlank()
                ? "/api/v1/emails" : properties.sendPath();
        try {
            restClient.post().uri(path).body(request).retrieve().toBodilessEntity();
            return true;
        } catch (Exception ex) {
            log.warn("No se pudo enviar la plantilla de correo (tarea {} / instancia {}): {}",
                    request.taskKey(), request.processInstanceId(), ex.getMessage());
            return false;
        }
    }
}
