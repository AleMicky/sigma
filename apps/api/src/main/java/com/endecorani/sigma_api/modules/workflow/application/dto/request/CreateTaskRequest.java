package com.endecorani.sigma_api.modules.workflow.application.dto.request;

import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskFieldConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** REQ-WF-003: creación de una userTask partiendo un {@code sequenceFlow} existente. */
public record CreateTaskRequest(
        @NotBlank(message = "La clave de la tarea es obligatoria")
        @Pattern(regexp = "^[A-Za-z_][A-Za-z0-9_]{0,59}$",
                message = "La clave de la tarea solo admite letras, números y '_' (máx. 60 caracteres)")
        String taskKey,

        @NotBlank(message = "El nombre de la tarea es obligatorio")
        @Size(max = 200, message = "El nombre de la tarea no puede superar 200 caracteres")
        String name,

        @Size(max = 200, message = "El assignee no puede superar 200 caracteres")
        String assignee,

        @Size(max = 200, message = "Los grupos candidatos no pueden superar 200 caracteres")
        String candidateGroups,

        @NotNull(message = "La lista de campos es obligatoria")
        @Size(max = 60)
        List<@Valid TaskFieldConfig> fields,

        @NotNull(message = "La lista de propiedades es obligatoria")
        @Size(max = 60)
        List<@Valid TaskProperty> properties,

        @NotBlank(message = "El flujo donde insertar la tarea es obligatorio")
        @Size(max = 120, message = "El id del flujo no puede superar 120 caracteres")
        String insertAfterFlowId
) {
}
