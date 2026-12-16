package com.endecorani.sigma_api.modules.workflow.infrastructure.flowable;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.CompleteTaskRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.StartProcessRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.ProcessInstanceResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.FlowablePageResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.HistoricProcessInstanceResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.HistoricTaskResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.TaskResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.exception.FlowableIntegrationException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;

@Component
public class FlowableClient {

    private static final ParameterizedTypeReference<FlowablePageResponse<ProcessDefinitionResponse>> PROCESS_DEF_PAGE_TYPE =
            new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<FlowablePageResponse<TaskResponse>> TASK_PAGE_TYPE =
            new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<FlowablePageResponse<HistoricTaskResponse>> HISTORIC_TASK_PAGE_TYPE =
            new ParameterizedTypeReference<>() {};

    private static final ParameterizedTypeReference<FlowablePageResponse<HistoricProcessInstanceResponse>> HISTORIC_INSTANCE_PAGE_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient;

    public FlowableClient(@Qualifier("flowableRestClient") RestClient restClient) {
        this.restClient = restClient;
    }

    public FlowablePageResponse<ProcessDefinitionResponse> obtenerProcesos() {
        return execute(
                () -> restClient.get()
                        .uri("/repository/process-definitions")
                        .retrieve()
                        .body(PROCESS_DEF_PAGE_TYPE),
                "Error consultando definiciones de procesos en Flowable"
        );
    }

    public ProcessInstanceResponse iniciarProceso(StartProcessRequest request) {
        return execute(
                () -> restClient.post()
                        .uri("/runtime/process-instances")
                        .body(request)
                        .retrieve()
                        .body(ProcessInstanceResponse.class),
                "Error iniciando instancia de proceso en Flowable"
        );
    }

    public FlowablePageResponse<TaskResponse> obtenerTareasPorProceso(String processInstanceId) {
        return execute(
                () -> restClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/runtime/tasks")
                                .queryParam("processInstanceId", processInstanceId)
                                .build())
                        .retrieve()
                        .body(TASK_PAGE_TYPE),
                "Error consultando tareas del proceso %s en Flowable".formatted(processInstanceId)
        );
    }

    public java.util.List<java.util.Map<String, Object>> obtenerVariablesProceso(String processInstanceId) {
        try {
            return restClient.get()
                    .uri("/runtime/process-instances/{id}/variables", processInstanceId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<java.util.List<java.util.Map<String, Object>>>() {});
        } catch (Exception ex) {
            return java.util.List.of();
        }
    }

    public FlowablePageResponse<HistoricTaskResponse> obtenerHistorialTareas(
            String processInstanceId
    ) {
        return execute(
                () -> restClient
                        .get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/history/historic-task-instances")
                                .queryParam(
                                        "processInstanceId",
                                        processInstanceId
                                )
                                .queryParam(
                                        "sort",
                                        "startTime"
                                )
                                .queryParam(
                                        "order",
                                        "asc"
                                )
                                .build()
                        )
                        .retrieve()
                        .body(HISTORIC_TASK_PAGE_TYPE),
                "Error obteniendo historial del proceso %s"
                        .formatted(processInstanceId)
        );
    }

    public ProcessDefinitionResponse obtenerProcessDefinition(String processDefinitionId) {
        return execute(
                () -> restClient.get()
                        .uri("/repository/process-definitions/{id}", processDefinitionId)
                        .retrieve()
                        .body(ProcessDefinitionResponse.class),
                "Error consultando la definición de proceso %s en Flowable".formatted(processDefinitionId)
        );
    }

    public ProcessDefinitionResponse obtenerUltimaDefinicionPorKey(String processDefinitionKey) {
        FlowablePageResponse<ProcessDefinitionResponse> page = execute(
                () -> restClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/repository/process-definitions")
                                .queryParam("key", processDefinitionKey)
                                .queryParam("latest", true)
                                .build())
                        .retrieve()
                        .body(PROCESS_DEF_PAGE_TYPE),
                "Error consultando la última definición del proceso %s en Flowable".formatted(processDefinitionKey)
        );
        if (page == null || page.data() == null || page.data().isEmpty()) {
            return null;
        }
        return page.data().getFirst();
    }

    public void desplegarBpmn(String resourceName, String bpmnXml) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        ByteArrayResource resource = new ByteArrayResource(bpmnXml.trim().getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return resourceName;
            }
        };
        body.add("file", resource);

        executeVoid(
                () -> restClient.post()
                        .uri("/repository/deployments")
                        .contentType(MediaType.MULTIPART_FORM_DATA)
                        .body(body)
                        .retrieve()
                        .toBodilessEntity(),
                "Error desplegando recurso BPMN '%s' en Flowable".formatted(resourceName)
        );
    }

    public String obtenerBpmn(String deploymentId, String resourceName) {
        byte[] xml = execute(
                () -> restClient.get()
                        .uri(
                                "/repository/deployments/{deploymentId}/resourcedata/{resourceName}",
                                deploymentId,
                                resourceName
                        )
                        .retrieve()
                        .body(byte[].class),
                "Error obteniendo recurso BPMN '%s' del deployment %s en Flowable"
                        .formatted(resourceName, deploymentId)
        );
        return BpmnXmlEncoding.decode(xml);
    }

    public void completarTarea(String taskId, CompleteTaskRequest request) {
        executeVoid(
                () -> restClient.post()
                        .uri("/runtime/tasks/{taskId}", taskId)
                        .body(request)
                        .retrieve()
                        .toBodilessEntity(),
                "Error completando la tarea %s en Flowable".formatted(taskId)
        );
    }

    public void agregarComentarioTarea(String taskId, String message) {
        if (taskId == null || taskId.isBlank() || message == null || message.isBlank()) {
            return;
        }
        try {
            restClient.post()
                    .uri("/runtime/tasks/{taskId}/comments", taskId)
                    .body(java.util.Map.of("message", message.trim(), "saveProcessInstanceId", true))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // No bloquear la ejecución si la auditoría de comentarios en Flowable no responde
        }
    }

    public void cancelarProceso(String processInstanceId, String deleteReason) {
        if (processInstanceId == null || processInstanceId.isBlank()) {
            return;
        }
        executeVoid(
                () -> restClient.delete()
                        .uri(uriBuilder -> uriBuilder
                                .path("/runtime/process-instances/{id}")
                                .queryParam("deleteReason", deleteReason != null && !deleteReason.isBlank() ? deleteReason : "Cancelado por usuario")
                                .build(processInstanceId))
                        .retrieve()
                        .toBodilessEntity(),
                "Error cancelando la instancia de proceso %s en Flowable".formatted(processInstanceId)
        );
    }

    public TaskResponse obtenerTarea(String taskId) {
        return execute(
                () -> restClient.get()
                        .uri("/runtime/tasks/{id}", taskId)
                        .retrieve()
                        .body(TaskResponse.class),
                "Error consultando la tarea %s en Flowable".formatted(taskId)
        );
    }

    public FlowablePageResponse<ProcessDefinitionResponse> listarUltimasDefiniciones() {
        return execute(
                () -> restClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/repository/process-definitions")
                                .queryParam("latest", true)
                                .queryParam("size", 200)
                                .queryParam("sort", "name")
                                .build())
                        .retrieve()
                        .body(PROCESS_DEF_PAGE_TYPE),
                "Error consultando definiciones de procesos en Flowable"
        );
    }

    public String obtenerBpmnPorDefinicion(String processDefinitionId) {
        byte[] xml = execute(
                () -> restClient.get()
                        .uri("/repository/process-definitions/{id}/resourcedata", processDefinitionId)
                        .retrieve()
                        .body(byte[].class),
                "Error obteniendo el BPMN de la definición %s".formatted(processDefinitionId)
        );
        return BpmnXmlEncoding.decode(xml);
    }

    public void cambiarEstadoDefinicion(String processDefinitionId, String action) {
        executeVoid(
                () -> restClient.put()
                        .uri("/repository/process-definitions/{id}", processDefinitionId)
                        .body(java.util.Map.of("action", action, "includeProcessInstances", false))
                        .retrieve()
                        .toBodilessEntity(),
                "Error cambiando el estado de la definición %s".formatted(processDefinitionId)
        );
    }

    public FlowablePageResponse<HistoricProcessInstanceResponse> listarInstancias(
            String processDefinitionKey,
            Boolean finished,
            int start,
            int size
    ) {
        return execute(
                () -> restClient.get()
                        .uri(uriBuilder -> {
                            uriBuilder.path("/history/historic-process-instances")
                                    .queryParam("start", start)
                                    .queryParam("size", size)
                                    .queryParam("sort", "startTime")
                                    .queryParam("order", "desc");
                            if (processDefinitionKey != null && !processDefinitionKey.isBlank()) {
                                uriBuilder.queryParam("processDefinitionKey", processDefinitionKey);
                            }
                            if (finished != null) {
                                uriBuilder.queryParam("finished", finished);
                            }
                            return uriBuilder.build();
                        })
                        .retrieve()
                        .body(HISTORIC_INSTANCE_PAGE_TYPE),
                "Error consultando instancias de procesos en Flowable"
        );
    }

    public FlowablePageResponse<TaskResponse> listarTareasActivas(
            String processDefinitionKey,
            int start,
            int size
    ) {
        return execute(
                () -> restClient.get()
                        .uri(uriBuilder -> {
                            uriBuilder.path("/runtime/tasks")
                                    .queryParam("start", start)
                                    .queryParam("size", size)
                                    .queryParam("sort", "createTime")
                                    .queryParam("order", "desc");
                            if (processDefinitionKey != null && !processDefinitionKey.isBlank()) {
                                uriBuilder.queryParam("processDefinitionKey", processDefinitionKey);
                            }
                            return uriBuilder.build();
                        })
                        .retrieve()
                        .body(TASK_PAGE_TYPE),
                "Error consultando tareas activas en Flowable"
        );
    }

    private <T> T execute(Supplier<T> action, String errorMessage) {
        try {
            return action.get();
        } catch (RestClientException ex) {
            throw new FlowableIntegrationException(errorMessage, ex);
        }
    }

    private void executeVoid(Runnable action, String errorMessage) {
        try {
            action.run();
        } catch (RestClientException ex) {
            throw new FlowableIntegrationException(errorMessage, ex);
        }
    }
}