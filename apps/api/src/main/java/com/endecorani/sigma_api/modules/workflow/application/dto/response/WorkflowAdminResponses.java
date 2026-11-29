package com.endecorani.sigma_api.modules.workflow.application.dto.response;

import java.util.List;

/** DTOs de la administración de procesos Flowable (REQ-WF-001). */
public final class WorkflowAdminResponses {

    private WorkflowAdminResponses() {
    }

    public record DefinitionResponse(
            String id,
            String key,
            String name,
            String description,
            Integer version,
            String deploymentId,
            String resource,
            boolean suspended
    ) {
    }

    public record BpmnResponse(
            String definitionId,
            String key,
            String resourceName,
            String xml
    ) {
    }

    /** REQ-WF-003: configuración de un sequenceFlow para el asistente de configuración. */
    public record FlowConfig(
            String flowId,
            String sourceRef,
            String sourceName,
            String targetRef,
            String targetName,
            String name,
            String condition
    ) {
    }

    public record InstanceResponse(
            String id,
            String businessKey,
            String processDefinitionKey,
            String processDefinitionName,
            String startTime,
            String endTime,
            String startUserId,
            String deleteReason,
            String status
    ) {
    }

    public record TaskResponse(
            String id,
            String name,
            String taskDefinitionKey,
            String assignee,
            String processInstanceId,
            String processDefinitionId,
            String createTime
    ) {
    }

    public record PageResult<T>(
            List<T> items,
            int total,
            int page,
            int size
    ) {
    }

    public record TaskFieldConfig(
            @jakarta.validation.constraints.NotBlank
            @jakarta.validation.constraints.Pattern(regexp = "^[A-Za-z_][A-Za-z0-9_]{0,59}$",
                    message = "El id del campo solo admite letras, números y '_'")
            String id,
            @jakarta.validation.constraints.Size(max = 150) String name,
            @jakarta.validation.constraints.Pattern(regexp = "^(string|long|double|boolean|date|enum)$",
                    message = "Tipo de campo no soportado")
            String type,
            boolean required,
            boolean writable,
            @jakarta.validation.constraints.Size(max = 60) String component,
            @jakarta.validation.constraints.Size(max = 60) String source,
            @jakarta.validation.constraints.Size(max = 500) String url,
            @jakarta.validation.constraints.Size(max = 60) String valueField,
            @jakarta.validation.constraints.Size(max = 500) String params
    ) {
    }

    public record TaskProperty(
            @jakarta.validation.constraints.NotBlank
            @jakarta.validation.constraints.Pattern(regexp = "^[A-Za-z_][A-Za-z0-9_.-]{0,59}$",
                    message = "El nombre de la propiedad solo admite letras, números, '.', '_' y '-'")
            String name,
            @jakarta.validation.constraints.Size(max = 5000) String value
    ) {
    }

    /** Configuración editable de una userTask (respuesta y request de actualización). */
    public record TaskConfig(
            String taskKey,
            @jakarta.validation.constraints.NotBlank
            @jakarta.validation.constraints.Size(max = 200) String name,
            @jakarta.validation.constraints.Size(max = 200) String assignee,
            @jakarta.validation.constraints.Size(max = 200) String candidateGroups,
            @jakarta.validation.constraints.NotNull
            @jakarta.validation.constraints.Size(max = 60)
            List<@jakarta.validation.Valid TaskFieldConfig> fields,
            @jakarta.validation.constraints.NotNull
            @jakarta.validation.constraints.Size(max = 60)
            List<@jakarta.validation.Valid TaskProperty> properties
    ) {
    }
}
