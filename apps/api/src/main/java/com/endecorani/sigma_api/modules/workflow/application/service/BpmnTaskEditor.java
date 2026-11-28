package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskFieldConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskProperty;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import java.io.ByteArrayInputStream;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REQ-WF-001: lectura y edición estructurada de userTasks en un BPMN.
 * Trabaja sin namespaces (como {@code BpmnDefinitionParser}) para preservar los prefijos
 * {@code flowable:} y {@code sigma:} existentes.
 */
@Component
public class BpmnTaskEditor {

    static final String SIGMA_NS = "http://endecorani.com/sigma/workflow";
    static final String FLOWABLE_NS = "http://flowable.org/bpmn";

    public List<TaskConfig> listar(String xml) {
        Document doc = parse(xml);
        List<TaskConfig> result = new ArrayList<>();
        for (Element task : userTasks(doc)) {
            result.add(toConfig(task));
        }
        return result;
    }

    public String actualizar(String xml, String taskKey, TaskConfig config) {
        Document doc = parse(xml);
        Element task = userTasks(doc).stream()
                .filter(t -> taskKey.equals(t.getAttribute("id")))
                .findFirst()
                .orElseThrow(() -> new BusinessException(
                        "TASK_NOT_FOUND", "La tarea '%s' no existe en la definición".formatted(taskKey)));

        Element root = doc.getDocumentElement();
        ensureNs(root, "xmlns:flowable", FLOWABLE_NS);

        task.setAttribute("name", config.name().trim());
        setOrRemove(task, "flowable:assignee", config.assignee());
        setOrRemove(task, "flowable:candidateGroups", config.candidateGroups());

        Element ext = extensionElements(doc, task);
        applyFields(doc, ext, config.fields());
        applyProperties(doc, ext, config.properties());
        if (!ext.hasChildNodes()) {
            task.removeChild(ext);
        }
        return serialize(doc);
    }

    // ------------------------------------------------------------------ lectura

    private TaskConfig toConfig(Element task) {
        List<TaskFieldConfig> fields = new ArrayList<>();
        List<TaskProperty> properties = new ArrayList<>();
        for (Element ext : children(task, "extensionElements")) {
            for (Element fp : children(ext, "formProperty")) {
                fields.add(new TaskFieldConfig(
                        fp.getAttribute("id"),
                        fp.getAttribute("name"),
                        blankToDefault(fp.getAttribute("type"), "string"),
                        Boolean.parseBoolean(fp.getAttribute("required")),
                        !"false".equalsIgnoreCase(fp.getAttribute("writable")),
                        attr(fp, "component"), attr(fp, "source"), attr(fp, "url"),
                        attr(fp, "valueField"), attr(fp, "params")));
            }
            for (Element props : children(ext, "properties")) {
                for (Element p : children(props, "property")) {
                    properties.add(new TaskProperty(p.getAttribute("name"), p.getAttribute("value")));
                }
            }
        }
        return new TaskConfig(
                task.getAttribute("id"),
                task.getAttribute("name"),
                emptyToNull(task.getAttribute("flowable:assignee")),
                emptyToNull(task.getAttribute("flowable:candidateGroups")),
                fields, properties);
    }

    private String attr(Element e, String name) {
        String v = e.getAttribute("sigma:" + name);
        if (v.isEmpty()) {
            v = e.getAttribute(name);
        }
        return emptyToNull(v);
    }

    // ------------------------------------------------------------------ escritura

    private void applyFields(Document doc, Element ext, List<TaskFieldConfig> fields) {
        Map<String, Element> existing = new LinkedHashMap<>();
        for (Element fp : children(ext, "formProperty")) {
            existing.put(fp.getAttribute("id"), fp);
            ext.removeChild(fp);
        }
        List<String> seen = new ArrayList<>();
        for (TaskFieldConfig f : fields) {
            if (seen.contains(f.id())) {
                throw new BusinessException("VALIDATION_ERROR", "Campo duplicado: " + f.id());
            }
            seen.add(f.id());
            Element fp = existing.get(f.id());
            if (fp == null) {
                fp = doc.createElement("flowable:formProperty");
            }
            fp.setAttribute("id", f.id());
            fp.setAttribute("name", f.name() == null || f.name().isBlank() ? f.id() : f.name().trim());
            fp.setAttribute("type", f.type() == null ? "string" : f.type());
            fp.setAttribute("required", String.valueOf(f.required()));
            fp.setAttribute("writable", String.valueOf(f.writable()));
            boolean usesSigma = hasText(f.component()) || hasText(f.source()) || hasText(f.url())
                    || hasText(f.valueField()) || hasText(f.params());
            if (usesSigma) {
                fp.setAttribute("xmlns:sigma", SIGMA_NS);
            }
            sigmaAttr(fp, "component", f.component());
            sigmaAttr(fp, "source", f.source());
            sigmaAttr(fp, "url", f.url());
            sigmaAttr(fp, "valueField", f.valueField());
            sigmaAttr(fp, "params", f.params());
            ext.appendChild(fp);
        }
    }

    private void applyProperties(Document doc, Element ext, List<TaskProperty> properties) {
        for (Element props : children(ext, "properties")) {
            ext.removeChild(props);
        }
        if (properties.isEmpty()) {
            return;
        }
        Element props = doc.createElement("flowable:properties");
        for (TaskProperty p : properties) {
            Element el = doc.createElement("flowable:property");
            el.setAttribute("name", p.name());
            el.setAttribute("value", p.value() == null ? "" : p.value());
            props.appendChild(el);
        }
        ext.appendChild(props);
    }

    private void sigmaAttr(Element fp, String name, String value) {
        fp.removeAttribute(name);
        if (hasText(value)) {
            fp.setAttribute("sigma:" + name, value.trim());
        } else {
            fp.removeAttribute("sigma:" + name);
        }
    }

    private Element extensionElements(Document doc, Element task) {
        List<Element> found = children(task, "extensionElements");
        if (!found.isEmpty()) {
            return found.get(0);
        }
        Element ext = doc.createElement("extensionElements");
        Node insertBefore = task.getFirstChild();
        // BPMN: <documentation> precede a <extensionElements>
        for (Node n = task.getFirstChild(); n != null; n = n.getNextSibling()) {
            if (n instanceof Element e && "documentation".equals(localName(e))) {
                insertBefore = n.getNextSibling();
            }
        }
        task.insertBefore(ext, insertBefore);
        return ext;
    }

    private void ensureNs(Element root, String attr, String ns) {
        if (!root.hasAttribute(attr)) {
            root.setAttribute(attr, ns);
        }
    }

    private void setOrRemove(Element e, String attr, String value) {
        if (hasText(value)) {
            e.setAttribute(attr, value.trim());
        } else {
            e.removeAttribute(attr);
        }
    }

    // ------------------------------------------------------------------ DOM utils

    private List<Element> userTasks(Document doc) {
        List<Element> tasks = new ArrayList<>();
        NodeList all = doc.getElementsByTagName("*");
        for (int i = 0; i < all.getLength(); i++) {
            Element e = (Element) all.item(i);
            if ("userTask".equals(localName(e))) {
                tasks.add(e);
            }
        }
        return tasks;
    }

    private List<Element> children(Element parent, String local) {
        List<Element> result = new ArrayList<>();
        for (Node n = parent.getFirstChild(); n != null; n = n.getNextSibling()) {
            if (n instanceof Element e && local.equals(localName(e))) {
                result.add(e);
            }
        }
        return result;
    }

    private String localName(Element e) {
        String name = e.getTagName();
        int colon = name.indexOf(':');
        return colon >= 0 ? name.substring(colon + 1) : name;
    }

    private Document parse(String xml) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setNamespaceAware(false);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            return factory.newDocumentBuilder()
                    .parse(new ByteArrayInputStream(xml.trim().getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new BusinessException("INVALID_BPMN", "El XML BPMN no es válido o no está bien formado");
        }
    }

    private String serialize(Document doc) {
        try {
            TransformerFactory tf = TransformerFactory.newInstance();
            tf.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            var transformer = tf.newTransformer();
            transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
            transformer.setOutputProperty(OutputKeys.INDENT, "no");
            StringWriter out = new StringWriter();
            transformer.transform(new DOMSource(doc), new StreamResult(out));
            return out.toString();
        } catch (Exception ex) {
            throw new BusinessException("INVALID_BPMN", "No fue posible generar el XML BPMN actualizado");
        }
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private String emptyToNull(String s) {
        return s == null || s.isEmpty() ? null : s;
    }

    private String blankToDefault(String s, String def) {
        return s == null || s.isBlank() ? def : s;
    }
}
