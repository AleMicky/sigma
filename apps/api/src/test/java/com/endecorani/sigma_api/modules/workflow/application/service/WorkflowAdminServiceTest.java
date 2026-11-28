package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.request.DeployBpmnRequest;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.DefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.FlowableClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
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

    @Mock
    private FlowableClient flowableClient;

    @InjectMocks
    private WorkflowAdminService service;

    @Test
    void desplegar_xmlValido_agregaMarcaYDevuelveDefinicion() {
        when(flowableClient.obtenerUltimaDefinicionPorKey("procesoPrueba")).thenReturn(
                new ProcessDefinitionResponse("def:2", null, "procesoPrueba", 2, "Prueba", null,
                        "dep1", null, "procesoPrueba.bpmn20.xml", null, null, false, false, false));

        DefinitionResponse response = service.desplegar(new DeployBpmnRequest("procesoPrueba", VALID_BPMN));

        ArgumentCaptor<String> xml = ArgumentCaptor.forClass(String.class);
        verify(flowableClient).desplegarBpmn(org.mockito.ArgumentMatchers.eq("procesoPrueba.bpmn20.xml"), xml.capture());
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
}
