package com.endecorani.sigma_api.modules.workflow.application.service;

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
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.FlowableClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.FlowablePageResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.HistoricProcessInstanceResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.exception.FlowableIntegrationException;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import com.endecorani.sigma_api.shared.domain.exception.ConflictException;
import com.endecorani.sigma_api.shared.domain.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.function.Supplier;
import java.util.regex.Pattern;

/**
 * REQ-WF-001: administración de procesos Flowable desde SIGMA (definiciones, despliegue
 * de nuevas versiones BPMN, instancias y tareas activas). Solo ADMIN (ver controlador).
 */
@Service
@RequiredArgsConstructor
public class WorkflowAdminService {

    /** Marca los despliegues hechos desde el módulo para que el arranque no los sobrescriba con el classpath. */
    public static final String ADMIN_MANAGED_MARKER = "<!-- sigma-admin-managed -->";

    private static final String BPMN_NS = "http://www.omg.org/spec/BPMN/20100524/MODEL";
    private static final Pattern RESOURCE_NAME = Pattern.compile("^[A-Za-z0-9][A-Za-z0-9_.-]{0,119}$");
    private static final int MAX_PAGE_SIZE = 100;

    private final FlowableClient flowableClient;
    private final BpmnTaskEditor taskEditor;
    private final BpmnFlowEditor flowEditor;

    public List<DefinitionResponse> listarDefiniciones() {
        FlowablePageResponse<ProcessDefinitionResponse> page = call(flowableClient::listarUltimasDefiniciones);
        if (page == null || page.data() == null) {
            return List.of();
        }
        return page.data().stream().map(this::toDefinition).toList();
    }

    public BpmnResponse obtenerBpmn(String definitionId) {
        ProcessDefinitionResponse definition = call(() -> flowableClient.obtenerProcessDefinition(definitionId));
        if (definition == null) {
            throw new ResourceNotFoundException("Definición de proceso", definitionId);
        }
        String xml = call(() -> flowableClient.obtenerBpmnPorDefinicion(definitionId));
        return new BpmnResponse(definition.id(), definition.key(), resourceName(definition.resource()), xml);
    }

    public List<TaskConfig> listarTareasDefinicion(String definitionId) {
        return taskEditor.listar(obtenerBpmn(definitionId).xml());
    }

    /** Edita una userTask y despliega el resultado como nueva versión (solo sobre la última versión). */
    public DefinitionResponse actualizarTarea(String definitionId, String taskKey, TaskConfig config) {
        BpmnResponse bpmn = obtenerBpmn(definitionId);
        validarUltimaVersion(bpmn, definitionId);
        String updated = taskEditor.actualizar(bpmn.xml(), taskKey, config);
        return desplegar(new DeployBpmnRequest(resourceName(bpmn), updated));
    }

    /** REQ-WF-003: lista los sequenceFlow y sus condiciones editables. */
    public List<FlowConfig> listarFlujosDefinicion(String definitionId) {
        return flowEditor.listar(obtenerBpmn(definitionId).xml());
    }

    /** REQ-WF-003: edita nombre/condición de un flujo y despliega una nueva versión. */
    public DefinitionResponse actualizarCondicionFlujo(
            String definitionId, String flowId, FlowConditionRequest request
    ) {
        BpmnResponse bpmn = obtenerBpmn(definitionId);
        validarUltimaVersion(bpmn, definitionId);
        String updated = flowEditor.actualizarCondicion(bpmn.xml(), flowId, request);
        return desplegar(new DeployBpmnRequest(resourceName(bpmn), updated));
    }

    /** REQ-WF-003: crea una userTask partiendo un flujo y despliega una nueva versión. */
    public DefinitionResponse crearTarea(String definitionId, CreateTaskRequest request) {
        BpmnResponse bpmn = obtenerBpmn(definitionId);
        validarUltimaVersion(bpmn, definitionId);
        String updated = flowEditor.crearTarea(bpmn.xml(), request);
        return desplegar(new DeployBpmnRequest(resourceName(bpmn), updated));
    }

    public DefinitionResponse desplegar(DeployBpmnRequest request) {
        String resourceName = normalizarNombreRecurso(request.resourceName());
        String processKey = validarBpmn(request.xml());
        String xml = request.xml().contains(ADMIN_MANAGED_MARKER)
                ? request.xml().trim()
                : agregarMarca(request.xml().trim());

        call(() -> {
            flowableClient.desplegarBpmn(resourceName, xml);
            return Boolean.TRUE;
        });

        ProcessDefinitionResponse latest = call(() -> flowableClient.obtenerUltimaDefinicionPorKey(processKey));
        if (latest == null) {
            throw new BusinessException(
                    "WORKFLOW_DEPLOY_FAILED",
                    "Flowable no registró la definición '%s' tras el despliegue".formatted(processKey)
            );
        }
        return toDefinition(latest);
    }

    public void cambiarEstado(String definitionId, boolean suspender) {
        call(() -> {
            flowableClient.cambiarEstadoDefinicion(definitionId, suspender ? "suspend" : "activate");
            return Boolean.TRUE;
        });
    }

    public PageResult<InstanceResponse> listarInstancias(String processDefinitionKey, Boolean finished, int page, int size) {
        int safeSize = clampSize(size);
        int safePage = Math.max(page, 0);
        FlowablePageResponse<HistoricProcessInstanceResponse> result = call(() ->
                flowableClient.listarInstancias(processDefinitionKey, finished, safePage * safeSize, safeSize));
        if (result == null || result.data() == null) {
            return new PageResult<>(List.of(), 0, safePage, safeSize);
        }
        List<InstanceResponse> items = result.data().stream().map(this::toInstance).toList();
        return new PageResult<>(items, result.total() != null ? result.total() : items.size(), safePage, safeSize);
    }

    public PageResult<TaskResponse> listarTareas(String processDefinitionKey, int page, int size) {
        int safeSize = clampSize(size);
        int safePage = Math.max(page, 0);
        FlowablePageResponse<com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.TaskResponse> result =
                call(() -> flowableClient.listarTareasActivas(processDefinitionKey, safePage * safeSize, safeSize));
        if (result == null || result.data() == null) {
            return new PageResult<>(List.of(), 0, safePage, safeSize);
        }
        List<TaskResponse> items = result.data().stream()
                .map(t -> new TaskResponse(
                        t.id(), t.name(), t.taskDefinitionKey(), t.assignee(),
                        t.processInstanceId(), t.processDefinitionId(), t.createTime()))
                .toList();
        return new PageResult<>(items, result.total() != null ? result.total() : items.size(), safePage, safeSize);
    }

    // ------------------------------------------------------------------ helpers

    private void validarUltimaVersion(BpmnResponse bpmn, String definitionId) {
        ProcessDefinitionResponse latest = call(() -> flowableClient.obtenerUltimaDefinicionPorKey(bpmn.key()));
        if (latest != null && !definitionId.equals(latest.id())) {
            throw new ConflictException(
                    "DEFINITION_NOT_LATEST",
                    "Existe una versión más reciente de '%s'. Recarga antes de editar.".formatted(bpmn.key())
            );
        }
    }

    private String resourceName(BpmnResponse bpmn) {
        return bpmn.resourceName() != null ? bpmn.resourceName() : bpmn.key() + ".bpmn20.xml";
    }

    String normalizarNombreRecurso(String raw) {
        String name = raw == null ? "" : raw.trim();
        if (!name.endsWith(".bpmn20.xml") && !name.endsWith(".bpmn")) {
            name = name + ".bpmn20.xml";
        }
        if (!RESOURCE_NAME.matcher(name).matches()) {
            throw new BusinessException(
                    "VALIDATION_ERROR",
                    "El nombre del recurso solo admite letras, números, '.', '_' y '-'"
            );
        }
        return name;
    }

    /** Valida XML BPMN 2.0 (sin DOCTYPE/XXE) y devuelve el id (key) del primer proceso. */
    String validarBpmn(String xml) {
        Document doc;
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setNamespaceAware(true);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            doc = factory.newDocumentBuilder()
                    .parse(new ByteArrayInputStream(xml.trim().getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new BusinessException("INVALID_BPMN", "El XML BPMN no es válido o no está bien formado");
        }

        Element root = doc.getDocumentElement();
        if (!BPMN_NS.equals(root.getNamespaceURI()) || !"definitions".equals(root.getLocalName())) {
            throw new BusinessException("INVALID_BPMN", "El documento no es un BPMN 2.0 (se esperaba <definitions>)");
        }
        NodeList processes = doc.getElementsByTagNameNS(BPMN_NS, "process");
        if (processes.getLength() == 0) {
            throw new BusinessException("INVALID_BPMN", "El BPMN debe contener al menos un <process>");
        }
        String key = ((Element) processes.item(0)).getAttribute("id");
        if (key == null || key.isBlank()) {
            throw new BusinessException("INVALID_BPMN", "El <process> debe tener un atributo id");
        }
        return key;
    }

    private String agregarMarca(String xml) {
        if (xml.startsWith("<?xml")) {
            int end = xml.indexOf("?>");
            if (end >= 0) {
                return xml.substring(0, end + 2) + "\n" + ADMIN_MANAGED_MARKER + xml.substring(end + 2);
            }
        }
        return ADMIN_MANAGED_MARKER + "\n" + xml;
    }

    private DefinitionResponse toDefinition(ProcessDefinitionResponse d) {
        return new DefinitionResponse(
                d.id(), d.key(), d.name(), d.description(), d.version(),
                d.deploymentId(), resourceName(d.resource()), Boolean.TRUE.equals(d.suspended()));
    }

    private InstanceResponse toInstance(HistoricProcessInstanceResponse i) {
        String status = i.endTime() == null
                ? "ACTIVA"
                : (i.deleteReason() != null && !i.deleteReason().isBlank() ? "CANCELADA" : "FINALIZADA");
        return new InstanceResponse(
                i.id(), i.businessKey(), i.processDefinitionKey(), i.processDefinitionName(),
                i.startTime(), i.endTime(), i.startUserId(), i.deleteReason(), status);
    }

    private String resourceName(String resource) {
        if (resource == null) {
            return null;
        }
        int slash = resource.lastIndexOf('/');
        return slash >= 0 ? resource.substring(slash + 1) : resource;
    }

    private int clampSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }

    private <T> T call(Supplier<T> action) {
        try {
            return action.get();
        } catch (FlowableIntegrationException ex) {
            throw new BusinessException(
                    "FLOWABLE_UNAVAILABLE",
                    "No fue posible comunicarse con el motor de workflows. " + ex.getMessage()
            );
        }
    }
}
