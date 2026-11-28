package com.endecorani.sigma_api.modules.workflow.application.dto.request;

import jakarta.validation.constraints.Size;

/** REQ-WF-003: condición editable de un {@code sequenceFlow} (sin wrapper ${...}). */
public record FlowConditionRequest(
        @Size(max = 150, message = "El nombre del flujo no puede superar 150 caracteres")
        String name,

        @Size(max = 500, message = "La condición no puede superar 500 caracteres")
        String condition
) {
}
