package com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto;

public record HistoricProcessInstanceResponse(
        String id,
        String businessKey,
        String processDefinitionId,
        String processDefinitionKey,
        String processDefinitionName,
        String startTime,
        String endTime,
        String startUserId,
        String deleteReason
) {
}
