package com.endecorani.sigma_api.modules.workflow.application.service;

import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskFieldConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.TaskProperty;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BpmnTaskEditorTest {

    private static final String BPMN = """
            <?xml version="1.0" encoding="UTF-8"?>
            <definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:flowable="http://flowable.org/bpmn" targetNamespace="t">
              <process id="p" name="P" isExecutable="true">
                <startEvent id="s"/>
                <userTask id="t1" name="Paso 1" flowable:assignee="${empleadoId}">
                  <extensionElements>
                    <flowable:formProperty id="km" name="Km" type="long" required="false" writable="true"/>
                  </extensionElements>
                </userTask>
                <userTask id="t2" name="Paso 2"/>
              </process>
            </definitions>
            """;

    private final BpmnTaskEditor editor = new BpmnTaskEditor();
    private final WorkflowAdminService validator =
            new WorkflowAdminService(null, null, new BpmnFlowEditor(new BpmnTaskEditor()));

    @Test
    void listar_devuelveTareasConCampos() {
        List<TaskConfig> tasks = editor.listar(BPMN);
        assertEquals(2, tasks.size());
        assertEquals("km", tasks.get(0).fields().get(0).id());
        assertEquals("${empleadoId}", tasks.get(0).assignee());
        assertTrue(tasks.get(1).fields().isEmpty());
    }

    @Test
    void actualizar_agregaCampoSigmaYPlantillaCorreo_yXmlSigueSiendoValido() {
        TaskConfig config = new TaskConfig("t2", "Paso 2 editado", "${jefe}", "grupoA",
                List.of(new TaskFieldConfig("obs", "Observación", "string", true, true,
                        "select-rest", "api", "/api/v1/algo", "id", null)),
                List.of(new TaskProperty("plantillaCorreo", "Hola <b>${nombre}</b> & gracias")));

        String xml = editor.actualizar(BPMN, "t2", config);

        validator.validarBpmn(xml);
        TaskConfig t2 = editor.listar(xml).get(1);
        assertEquals("Paso 2 editado", t2.name());
        assertEquals("grupoA", t2.candidateGroups());
        assertEquals("select-rest", t2.fields().get(0).component());
        assertEquals("Hola <b>${nombre}</b> & gracias", t2.properties().get(0).value());
        assertEquals("km", editor.listar(xml).get(0).fields().get(0).id());
    }

    @Test
    void actualizar_quitarTodo_eliminaExtensionElements() {
        TaskConfig config = new TaskConfig("t1", "Paso 1", null, null, List.of(), List.of());
        String xml = editor.actualizar(BPMN, "t1", config);
        TaskConfig t1 = editor.listar(xml).get(0);
        assertTrue(t1.fields().isEmpty());
        assertEquals(null, t1.assignee());
    }

    @Test
    void actualizar_tareaInexistente_lanzaTaskNotFound() {
        TaskConfig config = new TaskConfig("zz", "X", null, null, List.of(), List.of());
        BusinessException ex = assertThrows(BusinessException.class, () -> editor.actualizar(BPMN, "zz", config));
        assertEquals("TASK_NOT_FOUND", ex.getCode());
    }

    @Test
    void actualizar_campoDuplicado_seRechaza() {
        TaskFieldConfig f = new TaskFieldConfig("a", "A", "string", false, true, null, null, null, null, null);
        TaskConfig config = new TaskConfig("t1", "Paso 1", null, null, List.of(f, f), List.of());
        assertThrows(BusinessException.class, () -> editor.actualizar(BPMN, "t1", config));
    }
}
