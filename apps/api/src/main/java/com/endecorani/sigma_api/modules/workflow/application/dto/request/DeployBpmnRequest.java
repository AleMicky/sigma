package com.endecorani.sigma_api.modules.workflow.application.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeployBpmnRequest(
        @NotBlank(message = "El nombre del recurso es obligatorio")
        @Size(max = 120, message = "El nombre del recurso no puede superar 120 caracteres")
        String resourceName,

        @NotBlank(message = "El XML BPMN es obligatorio")
        @Size(max = 1_000_000, message = "El XML BPMN no puede superar 1 MB")
        String xml
) {
}
