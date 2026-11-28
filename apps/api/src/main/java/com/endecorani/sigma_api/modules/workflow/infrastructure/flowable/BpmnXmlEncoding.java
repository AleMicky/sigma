package com.endecorani.sigma_api.modules.workflow.infrastructure.flowable;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/**
 * Decodificación segura del XML BPMN devuelto por Flowable.
 *
 * <p>Flowable responde los recursos BPMN como {@code application/xml} sin indicar charset;
 * el conversor de String de Spring usa ISO-8859-1 y convierte "Decisión" en "DecisiÃ³n".
 * Los bytes se decodifican aquí explícitamente como UTF-8 (codificación declarada en el XML).
 * También repara definiciones desplegadas antes de este ajuste que ya guardaron el texto
 * doblemente codificado.
 */
public final class BpmnXmlEncoding {

    private static final Pattern MOJIBAKE = Pattern.compile("Ã[\u00A1-\u00FF]");

    private BpmnXmlEncoding() {
    }

    public static String decode(byte[] bytes) {
        if (bytes == null) {
            return null;
        }
        return repair(new String(bytes, StandardCharsets.UTF_8));
    }

    /** Convierte secuencias UTF-8 interpretadas como Latin-1 ("Ã³" -> "ó"). */
    public static String repair(String value) {
        if (value == null || !MOJIBAKE.matcher(value).find()) {
            return value;
        }
        String repaired = new String(
                value.getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8);
        // Si la reparación aún muestra mojibake, el texto original era legítimo: no se toca.
        return MOJIBAKE.matcher(repaired).find() ? value : repaired;
    }
}
