package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskConfig;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.FlowableClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.FlowablePageResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.TaskResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.mail.MailServiceClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.mail.MailServiceClient.MailRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * REQ-WF-002: cuando una tarea se activa, si su BPMN define la propiedad {@code plantillaCorreo}
 * se envía la plantilla al microservicio de correo. Nunca propaga errores al flujo de negocio.
 */
@Service
@RequiredArgsConstructor
public class TaskMailNotifier {

    public static final String PROP_TEMPLATE = "plantillaCorreo";
    public static final String PROP_SUBJECT = "asuntoCorreo";
    public static final String PROP_RECIPIENTS = "destinatarios";

    private static final Logger log = LoggerFactory.getLogger(TaskMailNotifier.class);
    private static final Pattern SENSITIVE_KEY = Pattern.compile("(?i).*(password|token|secret).*");

    private final FlowableClient flowableClient;
    private final BpmnTaskEditor taskEditor;
    private final MailServiceClient mailClient;

    /** Notifica las tareas activas de la instancia que tengan plantilla de correo. */
    public void notificarTareasActivas(String processInstanceId) {
        if (processInstanceId == null || processInstanceId.isBlank() || !mailClient.isEnabled()) {
            return;
        }
        try {
            FlowablePageResponse<TaskResponse> tasks = flowableClient.obtenerTareasPorProceso(processInstanceId);
            if (tasks == null || tasks.data() == null || tasks.data().isEmpty()) {
                return;
            }
            Map<String, Object> variables = null;
            for (TaskResponse task : tasks.data()) {
                TaskConfig config = buscarConfig(task);
                if (config == null) {
                    continue;
                }
                Map<String, String> props = new HashMap<>();
                config.properties().forEach(p -> props.put(p.name(), p.value()));
                String template = props.get(PROP_TEMPLATE);
                if (template == null || template.isBlank()) {
                    continue;
                }
                if (variables == null) {
                    variables = cargarVariables(processInstanceId);
                }
                ProcessDefinitionResponse definition = flowableClient.obtenerProcessDefinition(task.processDefinitionId());
                mailClient.enviar(new MailRequest(
                        template,
                        props.getOrDefault(PROP_SUBJECT, ""),
                        resolverDestinatarios(props.get(PROP_RECIPIENTS), variables),
                        variables,
                        processInstanceId,
                        definition != null ? definition.key() : null,
                        task.taskDefinitionKey(),
                        task.name()));
            }
        } catch (Exception ex) {
            log.warn("Notificación de correo omitida para la instancia {}: {}", processInstanceId, ex.getMessage());
        }
    }

    private TaskConfig buscarConfig(TaskResponse task) {
        ProcessDefinitionResponse definition = flowableClient.obtenerProcessDefinition(task.processDefinitionId());
        if (definition == null || definition.deploymentId() == null || definition.resource() == null) {
            return null;
        }
        String resource = definition.resource();
        String resourceName = resource.substring(resource.lastIndexOf('/') + 1);
        String xml = flowableClient.obtenerBpmn(definition.deploymentId(), resourceName);
        if (xml == null || xml.isBlank()) {
            return null;
        }
        return taskEditor.listar(xml).stream()
                .filter(t -> t.taskKey().equals(task.taskDefinitionKey()))
                .findFirst()
                .orElse(null);
    }

    private Map<String, Object> cargarVariables(String processInstanceId) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (Map<String, Object> variable : flowableClient.obtenerVariablesProceso(processInstanceId)) {
            Object name = variable.get("name");
            Object value = variable.get("value");
            if (name != null && value != null && !SENSITIVE_KEY.matcher(name.toString()).matches()) {
                result.put(name.toString(), value);
            }
        }
        return result;
    }

    List<String> resolverDestinatarios(String raw, Map<String, Object> variables) {
        List<String> result = new ArrayList<>();
        if (raw == null || raw.isBlank()) {
            return result;
        }
        String resolved = raw;
        for (Map.Entry<String, Object> e : variables.entrySet()) {
            resolved = resolved.replace("${" + e.getKey() + "}", String.valueOf(e.getValue()));
        }
        for (String part : resolved.split("[,;\\s]+")) {
            if (!part.isBlank() && !part.contains("${")) {
                result.add(part.trim());
            }
        }
        return result;
    }
}
