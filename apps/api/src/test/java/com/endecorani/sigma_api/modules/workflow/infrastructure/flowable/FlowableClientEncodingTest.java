package com.endecorani.sigma_api.modules.workflow.infrastructure.flowable;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** Los recursos BPMN de Flowable llegan en UTF-8 aunque no declaren charset. */
class FlowableClientEncodingTest {

    private static final String BASE_URL = "http://flowable.test";

    private MockRestServiceServer server;
    private FlowableClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl(BASE_URL);
        server = MockRestServiceServer.bindTo(builder).build();
        client = new FlowableClient(builder.build());
    }

    @Test
    void obtenerBpmnPorDefinicion_conXmlSinCharset_debeLeerUtf8() {
        String xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                + "<definitions><exclusiveGateway name=\"Decisión del coordinador\"/></definitions>";
        server.expect(requestTo(BASE_URL + "/repository/process-definitions/def-1/resourcedata"))
                .andRespond(withSuccess(xml.getBytes(StandardCharsets.UTF_8), MediaType.APPLICATION_XML));

        String result = client.obtenerBpmnPorDefinicion("def-1");

        assertEquals(xml, result);
        server.verify();
    }

    @Test
    void obtenerBpmn_conDefinicionYaMojibakeada_debeRepararElTexto() {
        String xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                + "<definitions><exclusiveGateway name=\"DecisiÃ³n del coordinador\"/></definitions>";
        server.expect(requestTo(BASE_URL + "/repository/deployments/dep-1/resourcedata/proceso.bpmn20.xml"))
                .andRespond(withSuccess(xml.getBytes(StandardCharsets.UTF_8), MediaType.APPLICATION_XML));

        String result = client.obtenerBpmn("dep-1", "proceso.bpmn20.xml");

        assertEquals(
                "<definitions><exclusiveGateway name=\"Decisión del coordinador\"/></definitions>",
                result.substring(result.indexOf("<definitions>")));
        server.verify();
    }

    @Test
    void repair_conTextoSinMojibake_noDebeModificarlo() {
        assertEquals("Decisión", BpmnXmlEncoding.repair("Decisión"));
        assertEquals("Mantenimiento", BpmnXmlEncoding.repair("Mantenimiento"));
    }
}
