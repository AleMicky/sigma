package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.CreateTaskRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.FlowConditionRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.FlowConfig;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import com.endecorani.sigma_api.shared.domain.exception.ConflictException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * REQ-WF-003: asistente de configuración de flujos y tareas BPMN sin editar XML.
 * Reutiliza el parseo/serialización y los helpers de campos/propiedades de
 * {@link BpmnTaskEditor} para no duplicar reglas de edición.
 */
@Component
@RequiredArgsConstructor
public class BpmnFlowEditor {

    private static final String XSI_NS = "http://www.w3.org/2001/XMLSchema-instance";
    private static final Pattern TASK_KEY = Pattern.compile("^[A-Za-z_][A-Za-z0-9_]{0,59}$");
    private static final int MAX_ID_LENGTH = 60;

    private final BpmnTaskEditor taskEditor;

    /** Lista todos los sequenceFlow con su condición expuesta sin el wrapper ${...}. */
    public List<FlowConfig> listar(String xml) {
        Document doc = taskEditor.parse(xml);
        List<FlowConfig> result = new ArrayList<>();
        for (Element flow : elements(doc, "sequenceFlow")) {
            Element source = findElementById(doc, flow.getAttribute("sourceRef"));
            Element target = findElementById(doc, flow.getAttribute("targetRef"));
            result.add(new FlowConfig(
                    taskEditor.emptyToNull(flow.getAttribute("id")),
                    taskEditor.emptyToNull(flow.getAttribute("sourceRef")),
                    nameOf(source),
                    taskEditor.emptyToNull(flow.getAttribute("targetRef")),
                    nameOf(target),
                    taskEditor.emptyToNull(flow.getAttribute("name")),
                    conditionOf(flow)
            ));
        }
        return result;
    }

    /** Actualiza nombre/condición de un sequenceFlow; una condición vacía elimina la expresión. */
    public String actualizarCondicion(String xml, String flowId, FlowConditionRequest request) {
        Document doc = taskEditor.parse(xml);
        Element flow = findElementById(doc, flowId);
        if (flow == null || !"sequenceFlow".equals(taskEditor.localName(flow))) {
            throw new BusinessException(
                    "FLOW_NOT_FOUND", "El flujo '%s' no existe en la definición".formatted(flowId));
        }

        if (request.name() != null) {
            taskEditor.setOrRemove(flow, "name", request.name());
        }

        Element expression = firstChild(flow, "conditionExpression");
        String condition = request.condition();
        if (condition == null || condition.isBlank()) {
            if (expression != null) {
                flow.removeChild(expression);
            }
        } else {
            if (expression == null) {
                expression = doc.createElement("conditionExpression");
                flow.appendChild(expression);
            }
            taskEditor.ensureNs(doc.getDocumentElement(), "xmlns:xsi", XSI_NS);
            expression.setAttribute("xsi:type", "tFormalExpression");
            expression.setTextContent("${" + unwrap(condition) + "}");
        }
        return taskEditor.serialize(doc);
    }

    /**
     * Crea una userTask después del origen del flujo indicado y parte ese flujo en dos,
     * conservando la condición original en el primer tramo.
     */
    public String crearTarea(String xml, CreateTaskRequest request) {
        String taskKey = request.taskKey();
        if (taskKey == null || !TASK_KEY.matcher(taskKey).matches()) {
            throw new BusinessException(
                    "VALIDATION_ERROR",
                    "La clave de la tarea solo admite letras, números y '_' (máx. 60 caracteres)");
        }
        if (!taskEditor.hasText(request.name())) {
            throw new BusinessException("VALIDATION_ERROR", "El nombre de la tarea es obligatorio");
        }

        Document doc = taskEditor.parse(xml);
        if (findElementById(doc, taskKey) != null) {
            throw new ConflictException(
                    "TASK_ALREADY_EXISTS", "Ya existe un elemento con id '%s' en la definición".formatted(taskKey));
        }
        Element flow = findElementById(doc, request.insertAfterFlowId());
        if (flow == null || !"sequenceFlow".equals(taskEditor.localName(flow))) {
            throw new BusinessException(
                    "FLOW_NOT_FOUND", "El flujo '%s' no existe en la definición".formatted(request.insertAfterFlowId()));
        }

        String sourceRef = flow.getAttribute("sourceRef");
        String targetRef = flow.getAttribute("targetRef");
        Node originalCondition = firstChild(flow, "conditionExpression");
        String originalName = taskEditor.emptyToNull(flow.getAttribute("name"));

        taskEditor.ensureNs(doc.getDocumentElement(), "xmlns:flowable", BpmnTaskEditor.FLOWABLE_NS);
        Element task = doc.createElement("userTask");
        task.setAttribute("id", taskKey);
        task.setAttribute("name", request.name().trim());
        taskEditor.setOrRemove(task, "flowable:assignee", request.assignee());
        taskEditor.setOrRemove(task, "flowable:candidateGroups", request.candidateGroups());
        Element ext = taskEditor.extensionElements(doc, task);
        taskEditor.applyFields(doc, ext, request.fields() == null ? List.of() : request.fields());
        taskEditor.applyProperties(doc, ext, request.properties() == null ? List.of() : request.properties());
        if (!ext.hasChildNodes()) {
            task.removeChild(ext);
        }

        // La tarea se inserta como hermana inmediatamente posterior al origen del flujo.
        Element source = findElementById(doc, sourceRef);
        if (source != null) {
            Node next = source.getNextSibling();
            if (next == null) {
                source.getParentNode().appendChild(task);
            } else {
                source.getParentNode().insertBefore(task, next);
            }
        } else {
            flow.getParentNode().insertBefore(task, flow);
        }

        // Primer tramo: origen -> nueva tarea, con el nombre y la condición originales.
        Element firstFlow = doc.createElement("sequenceFlow");
        firstFlow.setAttribute("id", uniqueId(doc, flowIdOf(flow) + "_a_" + taskKey));
        if (originalName != null) {
            firstFlow.setAttribute("name", originalName);
        }
        firstFlow.setAttribute("sourceRef", sourceRef);
        firstFlow.setAttribute("targetRef", taskKey);
        if (originalCondition != null) {
            firstFlow.appendChild(originalCondition.cloneNode(true));
        }

        Node flowParent = flow.getParentNode();
        Node afterFlow = flow.getNextSibling();
        flowParent.replaceChild(firstFlow, flow);

        // Segundo tramo: nueva tarea -> destino original.
        Element secondFlow = doc.createElement("sequenceFlow");
        secondFlow.setAttribute("id", uniqueId(doc, taskKey + "_a_" + targetRef));
        secondFlow.setAttribute("sourceRef", taskKey);
        secondFlow.setAttribute("targetRef", targetRef);
        flowParent.insertBefore(secondFlow, afterFlow);

        return taskEditor.serialize(doc);
    }

    // ------------------------------------------------------------------ helpers

    private String flowIdOf(Element flow) {
        return taskEditor.emptyToNull(flow.getAttribute("id"));
    }

    /** Quita el wrapper ${...} que el usuario pueda haber escrito en la condición. */
    private String unwrap(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.startsWith("${")) {
            value = value.substring(2);
        }
        if (value.endsWith("}")) {
            value = value.substring(0, value.length() - 1);
        }
        return value.trim();
    }

    private String conditionOf(Element flow) {
        Element expression = firstChild(flow, "conditionExpression");
        if (expression == null) {
            return null;
        }
        return unwrap(expression.getTextContent());
    }

    private String nameOf(Element element) {
        return element == null ? null : taskEditor.emptyToNull(element.getAttribute("name"));
    }

    private Element firstChild(Element parent, String local) {
        for (Node n = parent.getFirstChild(); n != null; n = n.getNextSibling()) {
            if (n instanceof Element e && local.equals(taskEditor.localName(e))) {
                return e;
            }
        }
        return null;
    }

    private List<Element> elements(Document doc, String local) {
        List<Element> result = new ArrayList<>();
        NodeList all = doc.getElementsByTagName("*");
        for (int i = 0; i < all.getLength(); i++) {
            Element e = (Element) all.item(i);
            if (local.equals(taskEditor.localName(e))) {
                result.add(e);
            }
        }
        return result;
    }

    private Element findElementById(Document doc, String id) {
        if (id == null || id.isBlank()) {
            return null;
        }
        NodeList all = doc.getElementsByTagName("*");
        for (int i = 0; i < all.getLength(); i++) {
            Element e = (Element) all.item(i);
            if (id.equals(e.getAttribute("id"))) {
                return e;
            }
        }
        return null;
    }

    /** Genera ids únicos con sufijo _2, _3... truncando de forma segura a 60 caracteres. */
    private String uniqueId(Document doc, String base) {
        String prefix = base == null || base.isBlank() ? "flow" : base;
        if (prefix.length() > MAX_ID_LENGTH) {
            prefix = prefix.substring(0, MAX_ID_LENGTH);
        }
        if (findElementById(doc, prefix) == null) {
            return prefix;
        }
        for (int n = 2; n < 1000; n++) {
            String suffix = "_" + n;
            int maxPrefix = MAX_ID_LENGTH - suffix.length();
            String head = prefix.length() > maxPrefix ? prefix.substring(0, maxPrefix) : prefix;
            String candidate = head + suffix;
            if (findElementById(doc, candidate) == null) {
                return candidate;
            }
        }
        throw new BusinessException("VALIDATION_ERROR", "No fue posible generar un id único para el flujo");
    }
}
