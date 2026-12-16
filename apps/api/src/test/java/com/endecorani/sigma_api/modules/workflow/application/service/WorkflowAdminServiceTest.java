package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.CreateTaskRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.DeployBpmnRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.request.FlowConditionRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.DefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.FlowableClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import com.endecorani.sigma_api.shared.domain.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkflowAdminServiceTest {

    private static final String VALID_BPMN = """
            <?xml version="1.0" encoding="UTF-8"?>
            <definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" targetNamespace="sigma">
              <process id="procesoPrueba" name="Prueba" isExecutable="true">
                <startEvent id="start"/>
              </process>
            </definitions>
            """;

    private static final String BPMN_CON_FLUJO = """
            <?xml version="1.0" encoding="UTF-8"?>
            <definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"
                         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
                         xmlns:flowable="http://flowable.org/bpmn"
                         targetNamespace="sigma">
              <process id="procesoPrueba" name="Prueba" isExecutable="true">
                <startEvent id="start" name="Inicio"/>
                <userTask id="revisar" name="Revisar"/>
                <exclusiveGateway id="gateway" name="Decisión"/>
                <userTask id="corregir" name="Corregir"/>
                <sequenceFlow id="flow1" sourceRef="start" targetRef="revisar"/>
                <sequenceFlow id="flow3" name="Observar" sourceRef="gateway" targetRef="corregir">
                  <conditionExpression xsi:type="tFormalExpression"><![CDATA[${decision == 'OBSERVAR'}]]></conditionExpression>
                </sequenceFlow>
              </process>
            </definitions>
            """;

    @Mock
    private FlowableClient flowableClient;

    private WorkflowAdminService service;

    @BeforeEach
    void setUp() {
        BpmnTaskEditor taskEditor = new BpmnTaskEditor();
        service = new WorkflowAdminService(flowableClient, taskEditor, new BpmnFlowEditor(taskEditor));
    }

    @Test
    void desplegar_xmlValido_agregaMarcaYDevuelveDefinicion() {
        when(flowableClient.obtenerUltimaDefinicionPorKey("procesoPrueba")).thenReturn(
                new ProcessDefinitionResponse("def:2", null, "procesoPrueba", 2, "Prueba", null,
                        "dep1", null, "procesoPrueba.bpmn20.xml", null, null, false, false, false));

        DefinitionResponse response = service.desplegar(new DeployBpmnRequest("procesoPrueba", VALID_BPMN));

        ArgumentCaptor<String> xml = ArgumentCaptor.forClass(String.class);
        verify(flowableClient).desplegarBpmn(eq("procesoPrueba.bpmn20.xml"), xml.capture());
        assertTrue(xml.getValue().contains(WorkflowAdminService.ADMIN_MANAGED_MARKER));
        assertEquals("procesoPrueba", response.key());
        assertEquals(2, response.version());
    }

    @Test
    void desplegar_xmlMalFormado_lanzaInvalidBpmn() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.desplegar(new DeployBpmnRequest("x.bpmn20.xml", "<definitions>")));
        assertEquals("INVALID_BPMN", ex.getCode());
        verify(flowableClient, never()).desplegarBpmn(any(), any());
    }

    @Test
    void desplegar_conDoctype_seRechaza() {
        String xxe = "<?xml version=\"1.0\"?><!DOCTYPE d [<!ENTITY e SYSTEM \"file:///etc/passwd\">]>"
                + "<definitions xmlns=\"http://www.omg.org/spec/BPMN/20100524/MODEL\"><process id=\"p\"/></definitions>";
        assertThrows(BusinessException.class,
                () -> service.desplegar(new DeployBpmnRequest("x.bpmn20.xml", xxe)));
        verify(flowableClient, never()).desplegarBpmn(any(), any());
    }

    @Test
    void desplegar_rootNoBpmn_seRechaza() {
        assertThrows(BusinessException.class,
                () -> service.desplegar(new DeployBpmnRequest("x.bpmn20.xml", "<root><process id=\"p\"/></root>")));
    }

    @Test
    void desplegar_nombreRecursoConRutaTraversal_seRechaza() {
        assertThrows(BusinessException.class,
                () -> service.desplegar(new DeployBpmnRequest("../etc/passwd", VALID_BPMN)));
    }

    @Test
    void actualizarCondicionFlujo_definicionVigente_despliegaNuevaVersion() {
        stubDefinicion("def:1", "def:1");

        DefinitionResponse response = service.actualizarCondicionFlujo(
                "def:1", "flow3", new FlowConditionRequest("Aprobar", "decision == 'APROBAR'"));

        ArgumentCaptor<String> xml = ArgumentCaptor.forClass(String.class);
        verify(flowableClient).desplegarBpmn(eq("procesoPrueba.bpmn20.xml"), xml.capture());
        assertTrue(xml.getValue().contains("${decision == 'APROBAR'}"));
        assertEquals(2, response.version());
    }

    @Test
    void actualizarCondicionFlujo_definicionObsoleta_lanzaDefinitionNotLatest() {
        stubDefinicion("def:1", "def:2");

        ConflictException ex = assertThrows(ConflictException.class,
                () -> service.actualizarCondicionFlujo(
                        "def:1", "flow3", new FlowConditionRequest(null, "decision == 'APROBAR'")));

        assertEquals("DEFINITION_NOT_LATEST", ex.getCode());
        verify(flowableClient, never()).desplegarBpmn(any(), any());
    }

    @Test
    void crearTarea_definicionVigente_despliegaNuevaVersionConTareaInsertada() {
        stubDefinicion("def:1", "def:1");

        DefinitionResponse response = service.crearTarea("def:1", new CreateTaskRequest(
                "validar", "Validar solicitud", null, null, List.of(), List.of(), "flow3"));

        ArgumentCaptor<String> xml = ArgumentCaptor.forClass(String.class);
        verify(flowableClient).desplegarBpmn(eq("procesoPrueba.bpmn20.xml"), xml.capture());
        assertTrue(xml.getValue().contains("<userTask id=\"validar\" name=\"Validar solicitud\""));
        assertTrue(xml.getValue().contains("id=\"flow3_a_validar\""));
        assertTrue(xml.getValue().contains("id=\"validar_a_corregir\""));
        assertEquals(2, response.version());
    }

    private void stubDefinicion(String definitionId, String latestId) {
        when(flowableClient.obtenerProcessDefinition(definitionId)).thenReturn(
                new ProcessDefinitionResponse(definitionId, null, "procesoPrueba", 1, "Prueba", null,
                        "dep1", null, "procesoPrueba.bpmn20.xml", null, null, false, false, false));
        when(flowableClient.obtenerBpmnPorDefinicion(definitionId)).thenReturn(BPMN_CON_FLUJO);
        when(flowableClient.obtenerUltimaDefinicionPorKey("procesoPrueba")).thenReturn(
                new ProcessDefinitionResponse(latestId, null, "procesoPrueba", 2, "Prueba", null,
                        "dep2", null, "procesoPrueba.bpmn20.xml", null, null, false, false, false));
    }
}
