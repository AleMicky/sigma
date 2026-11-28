package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskProperty;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.FlowableClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.FlowablePageResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.ProcessDefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.flowable.dto.TaskResponse;
import com.endecorani.sigma_api.modules.workflow.infrastructure.mail.MailServiceClient;
import com.endecorani.sigma_api.modules.workflow.infrastructure.mail.MailServiceClient.MailRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskMailNotifierTest {

    @Mock FlowableClient flowableClient;
    @Mock BpmnTaskEditor taskEditor;
    @Mock MailServiceClient mailClient;

    private TaskMailNotifier notifier() {
        return new TaskMailNotifier(flowableClient, taskEditor, mailClient);
    }

    private void stubTask(List<TaskProperty> props) {
        when(mailClient.isEnabled()).thenReturn(true);
        when(flowableClient.obtenerTareasPorProceso("pi1")).thenReturn(new FlowablePageResponse<>(
                List.of(new TaskResponse("t1", "Aprobar", "aprobar", null, "pi1", "def1", null)),
                1, 0, null, null, 1));
        when(flowableClient.obtenerProcessDefinition("def1")).thenReturn(
                new ProcessDefinitionResponse("def1", null, "proc", 1, "P", null, "dep", null,
                        "proc.bpmn20.xml", null, null, false, false, false));
        when(flowableClient.obtenerBpmn("dep", "proc.bpmn20.xml")).thenReturn("<xml/>");
        when(taskEditor.listar("<xml/>")).thenReturn(List.of(
                new TaskConfig("aprobar", "Aprobar", null, null, List.of(), props)));
    }

    @Test
    void conPlantilla_enviaAlMicroservicioConVariablesFiltradas() {
        stubTask(List.of(
                new TaskProperty("plantillaCorreo", "Hola ${nombre}"),
                new TaskProperty("asuntoCorreo", "Aprobación"),
                new TaskProperty("destinatarios", "${correo}; otro@x.com")));
        when(flowableClient.obtenerVariablesProceso("pi1")).thenReturn(List.of(
                Map.of("name", "nombre", "value", "Ana"),
                Map.of("name", "correo", "value", "ana@x.com"),
                Map.of("name", "apiToken", "value", "SECRETO")));

        notifier().notificarTareasActivas("pi1");

        ArgumentCaptor<MailRequest> captor = ArgumentCaptor.forClass(MailRequest.class);
        verify(mailClient).enviar(captor.capture());
        MailRequest sent = captor.getValue();
        assertEquals("Hola ${nombre}", sent.template());
        assertEquals(List.of("ana@x.com", "otro@x.com"), sent.to());
        assertEquals("proc", sent.processDefinitionKey());
        assertEquals("aprobar", sent.taskKey());
        assertFalse(sent.variables().containsKey("apiToken"));
    }

    @Test
    void sinPlantilla_noEnvia() {
        stubTask(List.of(new TaskProperty("asuntoCorreo", "x")));
        notifier().notificarTareasActivas("pi1");
        verify(mailClient, never()).enviar(any());
    }

    @Test
    void servicioDeshabilitado_noConsultaFlowable() {
        when(mailClient.isEnabled()).thenReturn(false);
        notifier().notificarTareasActivas("pi1");
        verify(flowableClient, never()).obtenerTareasPorProceso(any());
    }

    @Test
    void errorEnFlowable_noPropagaExcepcion() {
        when(mailClient.isEnabled()).thenReturn(true);
        when(flowableClient.obtenerTareasPorProceso("pi1")).thenThrow(new RuntimeException("boom"));
        notifier().notificarTareasActivas("pi1");
        verify(mailClient, never()).enviar(any());
    }
}
