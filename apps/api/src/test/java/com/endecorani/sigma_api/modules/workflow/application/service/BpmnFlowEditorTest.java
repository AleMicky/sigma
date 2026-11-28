package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.CreateTaskRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.FlowConditionRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.FlowConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskFieldConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskProperty;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import com.endecorani.sigma_api.shared.domain.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BpmnFlowEditorTest {

    private static final String BPMN = """
            <?xml version="1.0" encoding="UTF-8"?>
            <definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"
                         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
                         xmlns:flowable="http://flowable.org/bpmn"
                         targetNamespace="sigma">
              <process id="procesoPrueba" name="Prueba" isExecutable="true">
                <startEvent id="start" name="Inicio"/>
                <userTask id="revisar" name="Revisar"/>
                <exclusiveGateway id="gatewayDecision" name="Decisión del coordinador"/>
                <userTask id="corregir" name="OBSERVADO - Corregir y reenviar solicitud"/>
                <sequenceFlow id="flow1" sourceRef="start" targetRef="revisar"/>
                <sequenceFlow id="flow2" sourceRef="revisar" targetRef="gatewayDecision"/>
                <sequenceFlow id="flow3" name="Observar" sourceRef="gatewayDecision" targetRef="corregir">
                  <conditionExpression xsi:type="tFormalExpression"><![CDATA[${decision == 'OBSERVAR'}]]></conditionExpression>
                </sequenceFlow>
                <sequenceFlow id="flow4" sourceRef="gatewayDecision" targetRef="revisar"/>
              </process>
            </definitions>
            """;

    private BpmnFlowEditor editor;

    @BeforeEach
    void setUp() {
        editor = new BpmnFlowEditor(new BpmnTaskEditor());
    }

    @Test
    void listar_conConditionExpression_devuelveCondicionSinWrapperYNombres() {
        FlowConfig flow = find(editor.listar(BPMN), "flow3");

        assertEquals("flow3", flow.flowId());
        assertEquals("gatewayDecision", flow.sourceRef());
        assertEquals("Decisión del coordinador", flow.sourceName());
        assertEquals("corregir", flow.targetRef());
        assertEquals("OBSERVADO - Corregir y reenviar solicitud", flow.targetName());
        assertEquals("Observar", flow.name());
        assertEquals("decision == 'OBSERVAR'", flow.condition());
    }

    @Test
    void listar_sinConditionExpression_devuelveNull() {
        FlowConfig flow = find(editor.listar(BPMN), "flow2");

        assertNull(flow.condition());
        assertEquals("Revisar", flow.sourceName());
    }

    @Test
    void actualizarCondicion_normalizaWrapperYActualizaNombre() {
        String xml = editor.actualizarCondicion(
                BPMN, "flow3", new FlowConditionRequest("Aprobar", "${decision == 'APROBAR'}"));

        FlowConfig flow = find(editor.listar(xml), "flow3");
        assertEquals("Aprobar", flow.name());
        assertEquals("decision == 'APROBAR'", flow.condition());
        assertTrue(xml.contains("xsi:type=\"tFormalExpression\""));
    }

    @Test
    void actualizarCondicion_enBlanco_eliminaLaExpresion() {
        String xml = editor.actualizarCondicion(BPMN, "flow3", new FlowConditionRequest(null, "   "));

        assertNull(find(editor.listar(xml), "flow3").condition());
        assertFalse(xml.contains("conditionExpression"));
    }

    @Test
    void actualizarCondicion_flowInexistente_lanzaFlowNotFound() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> editor.actualizarCondicion(BPMN, "noExiste", new FlowConditionRequest(null, "x == 1")));

        assertEquals("FLOW_NOT_FOUND", ex.getCode());
    }

    @Test
    void crearTarea_parteFlujoConservaCondicionYCampos() {
        CreateTaskRequest request = new CreateTaskRequest(
                "validar", "Validar solicitud", "${aprobadorId}", null,
                List.of(new TaskFieldConfig("aprobadorId", "Aprobador", "string", true, true,
                        null, null, null, null, null)),
                List.of(new TaskProperty("plantillaCorreo", "validar")),
                "flow3");

        String xml = editor.crearTarea(BPMN, request);

        assertTrue(xml.contains("id=\"validar\""));
        assertTrue(xml.contains("name=\"Validar solicitud\""));
        assertTrue(xml.contains("flowable:assignee=\"${aprobadorId}\""));
        assertTrue(xml.contains("flowable:formProperty"));
        assertTrue(xml.contains("flowable:property"));
        assertTrue(xml.indexOf("id=\"gatewayDecision\"") < xml.indexOf("id=\"validar\""));

        assertTrue(xml.contains("id=\"flow3_a_validar\""));
        assertTrue(xml.contains("id=\"validar_a_corregir\""));
        assertFalse(xml.contains("id=\"flow3\""));
        FlowConfig first = find(editor.listar(xml), "flow3_a_validar");
        assertEquals("gatewayDecision", first.sourceRef());
        assertEquals("validar", first.targetRef());
        assertEquals("Observar", first.name());
        assertEquals("decision == 'OBSERVAR'", first.condition());
        FlowConfig second = find(editor.listar(xml), "validar_a_corregir");
        assertEquals("validar", second.sourceRef());
        assertEquals("corregir", second.targetRef());
        assertNull(second.condition());
    }

    @Test
    void crearTarea_idsPropuestosDuplicados_generaSufijos() {
        String withDuplicates = BPMN.replace("</process>", """
                <sequenceFlow id="flow3_a_validar" sourceRef="start" targetRef="revisar"/>
                <sequenceFlow id="validar_a_corregir" sourceRef="revisar" targetRef="corregir"/>
              </process>
                """);

        String xml = editor.crearTarea(withDuplicates, new CreateTaskRequest(
                "validar", "Validar", null, null, List.of(), List.of(), "flow3"));

        assertTrue(xml.contains("id=\"flow3_a_validar_2\""));
        assertTrue(xml.contains("id=\"validar_a_corregir_2\""));
    }

    @Test
    void crearTarea_taskKeyDuplicado_lanzaTASK_ALREADY_EXISTS() {
        ConflictException ex = assertThrows(ConflictException.class,
                () -> editor.crearTarea(BPMN, new CreateTaskRequest(
                        "gatewayDecision", "Validar", null, null, List.of(), List.of(), "flow3")));

        assertEquals("TASK_ALREADY_EXISTS", ex.getCode());
    }

    @Test
    void crearTarea_taskKeyInvalido_lanzaValidationError() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> editor.crearTarea(BPMN, new CreateTaskRequest(
                        "1invalid", "Validar", null, null, List.of(), List.of(), "flow3")));

        assertEquals("VALIDATION_ERROR", ex.getCode());
    }

    @Test
    void crearTarea_flowInexistenteONoSequenceFlow_lanzaFlowNotFound() {
        BusinessException missing = assertThrows(BusinessException.class,
                () -> editor.crearTarea(BPMN, new CreateTaskRequest(
                        "validar", "Validar", null, null, List.of(), List.of(), "noExiste")));
        assertEquals("FLOW_NOT_FOUND", missing.getCode());

        BusinessException notFlow = assertThrows(BusinessException.class,
                () -> editor.crearTarea(BPMN, new CreateTaskRequest(
                        "validar", "Validar", null, null, List.of(), List.of(), "gatewayDecision")));
        assertEquals("FLOW_NOT_FOUND", notFlow.getCode());
    }

    private static FlowConfig find(List<FlowConfig> flows, String id) {
        return flows.stream()
                .filter(f -> id.equals(f.flowId()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Flujo no encontrado: " + id));
    }
}
