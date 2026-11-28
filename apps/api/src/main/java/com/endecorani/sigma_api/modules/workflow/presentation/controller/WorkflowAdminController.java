package com.endecorani.sigma_api.modules.workflow.presentation.controller;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.CreateTaskRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.DeployBpmnRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.FlowConditionRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.BpmnResponse;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.DefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.FlowConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.InstanceResponse;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.PageResult;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskResponse;
import com.endecorani.sigma_api.modules.workflow.application.service.WorkflowAdminService;
import com.endecorani.sigma_api.shared.util.ApiConstants;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** REQ-WF-001: módulo de administración Flowable. */
@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping(ApiConstants.API_V1 + "/workflow/admin")
@RequiredArgsConstructor
public class WorkflowAdminController {

    private final WorkflowAdminService service;

    @GetMapping("/definitions")
    public List<DefinitionResponse> listarDefiniciones() {
        return service.listarDefiniciones();
    }

    @GetMapping("/definitions/{definitionId}/bpmn")
    public BpmnResponse obtenerBpmn(@PathVariable String definitionId) {
        return service.obtenerBpmn(definitionId);
    }

    @GetMapping("/definitions/{definitionId}/tasks")
    public List<TaskConfig> listarTareasDefinicion(@PathVariable String definitionId) {
        return service.listarTareasDefinicion(definitionId);
    }

    @PutMapping("/definitions/{definitionId}/tasks/{taskKey}")
    public DefinitionResponse actualizarTarea(
            @PathVariable String definitionId,
            @PathVariable String taskKey,
            @Valid @RequestBody TaskConfig request
    ) {
        return service.actualizarTarea(definitionId, taskKey, request);
    }

    @GetMapping("/definitions/{definitionId}/flows")
    public List<FlowConfig> listarFlujos(@PathVariable String definitionId) {
        return service.listarFlujosDefinicion(definitionId);
    }

    @PutMapping("/definitions/{definitionId}/flows/{flowId}")
    public DefinitionResponse actualizarCondicionFlujo(
            @PathVariable String definitionId,
            @PathVariable String flowId,
            @Valid @RequestBody FlowConditionRequest request
    ) {
        return service.actualizarCondicionFlujo(definitionId, flowId, request);
    }

    @PostMapping("/definitions/{definitionId}/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public DefinitionResponse crearTarea(
            @PathVariable String definitionId,
            @Valid @RequestBody CreateTaskRequest request
    ) {
        return service.crearTarea(definitionId, request);
    }

    @PostMapping("/definitions/deploy")
    @ResponseStatus(HttpStatus.CREATED)
    public DefinitionResponse desplegar(@Valid @RequestBody DeployBpmnRequest request) {
        return service.desplegar(request);
    }

    @PostMapping("/definitions/{definitionId}/suspend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suspender(@PathVariable String definitionId) {
        service.cambiarEstado(definitionId, true);
    }

    @PostMapping("/definitions/{definitionId}/activate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void activar(@PathVariable String definitionId) {
        service.cambiarEstado(definitionId, false);
    }

    @GetMapping("/instances")
    public PageResult<InstanceResponse> listarInstancias(
            @RequestParam(required = false) String processDefinitionKey,
            @RequestParam(required = false) Boolean finished,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.listarInstancias(processDefinitionKey, finished, page, size);
    }

    @GetMapping("/tasks")
    public PageResult<TaskResponse> listarTareas(
            @RequestParam(required = false) String processDefinitionKey,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.listarTareas(processDefinitionKey, page, size);
    }
}
