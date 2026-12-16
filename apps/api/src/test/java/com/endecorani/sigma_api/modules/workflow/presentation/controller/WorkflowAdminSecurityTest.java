package com.endecorani.sigma_api.modules.workflow.presentation.controller;

import com.endecorani.sigma_api.config.security.KeycloakJwtAuthenticationConverter;
import com.endecorani.sigma_api.config.security.RestAccessDeniedHandler;
import com.endecorani.sigma_api.config.security.RestAuthenticationEntryPoint;
import com.endecorani.sigma_api.config.security.SecurityConfig;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.DefinitionResponse;
import com.endecorani.sigma_api.modules.workflow.application.dto.response.WorkflowAdminResponses.FlowConfig;
import com.endecorani.sigma_api.modules.workflow.application.service.WorkflowAdminService;
import com.endecorani.sigma_api.shared.presentation.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** REQ-WF-003: matriz de seguridad de los endpoints del asistente de configuración. */
@WebAppConfiguration
@SpringJUnitConfig(classes = WorkflowAdminSecurityTest.TestConfig.class)
class WorkflowAdminSecurityTest {

    private static final String BASE = "/api/v1/workflow/admin/definitions/def-1";
    private static final String FLOWS = BASE + "/flows";
    private static final String FLOW = FLOWS + "/flow4";
    private static final String TASKS = BASE + "/tasks";

    private static final String CONDITION_JSON = """
            {"name":"Aprobar","condition":"decisionCoordinador == 'APROBAR'"}
            """;

    private static final String TASK_JSON = """
            {
              "taskKey":"validarSolicitud",
              "name":"Validar solicitud",
              "assignee":"${aprobadorId}",
              "candidateGroups":null,
              "fields":[],
              "properties":[],
              "insertAfterFlowId":"flow4"
            }
            """;

    @Autowired private WebApplicationContext context;
    @Autowired private WorkflowAdminService service;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        DefinitionResponse definition = new DefinitionResponse(
                "def-1", "solicitudMantenimientoProcess", "Solicitud de Mantenimiento",
                null, 4, "dep-1", "solicitud.bpmn20.xml", false
        );
        when(service.listarFlujosDefinicion(anyString())).thenReturn(List.of(
                new FlowConfig("flow4", "gateway1", "Revisar", "task2", "Aprobar", null, null)
        ));
        when(service.actualizarCondicionFlujo(anyString(), anyString(), any()))
                .thenReturn(definition);
        when(service.crearTarea(anyString(), any())).thenReturn(definition);

        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({SecurityConfig.class, GlobalExceptionHandler.class})
    static class TestConfig {

        @Bean JsonMapper jsonMapper() { return JsonMapper.builder().build(); }
        @Bean RestAuthenticationEntryPoint restAuthenticationEntryPoint(JsonMapper m) { return new RestAuthenticationEntryPoint(m); }
        @Bean RestAccessDeniedHandler restAccessDeniedHandler(JsonMapper m) { return new RestAccessDeniedHandler(m); }
        @Bean KeycloakJwtAuthenticationConverter keycloakJwtAuthenticationConverter() { return new KeycloakJwtAuthenticationConverter(); }
        @Bean JwtDecoder jwtDecoder() { return mock(JwtDecoder.class); }

        @Bean WorkflowAdminService workflowAdminService() { return mock(WorkflowAdminService.class); }
        @Bean WorkflowAdminController workflowAdminController(WorkflowAdminService s) {
            return new WorkflowAdminController(s);
        }
    }

    @Test
    void sinAutenticacion_devuelve401EnLosTresEndpoints() throws Exception {
        mockMvc.perform(get(FLOWS)).andExpect(status().isUnauthorized());
        mockMvc.perform(put(FLOW).contentType(MediaType.APPLICATION_JSON).content(CONDITION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post(TASKS).contentType(MediaType.APPLICATION_JSON).content(TASK_JSON))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "SOLICITANTE")
    void usuarioNoAdmin_recibe403EnLosTresEndpoints() throws Exception {
        mockMvc.perform(get(FLOWS)).andExpect(status().isForbidden());
        mockMvc.perform(put(FLOW).contentType(MediaType.APPLICATION_JSON).content(CONDITION_JSON))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(TASKS).contentType(MediaType.APPLICATION_JSON).content(TASK_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void admin_accedeALosTresEndpointsDelAsistente() throws Exception {
        mockMvc.perform(get(FLOWS)).andExpect(status().isOk());
        mockMvc.perform(put(FLOW).contentType(MediaType.APPLICATION_JSON).content(CONDITION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(post(TASKS).contentType(MediaType.APPLICATION_JSON).content(TASK_JSON))
                .andExpect(status().isCreated());
    }
}
