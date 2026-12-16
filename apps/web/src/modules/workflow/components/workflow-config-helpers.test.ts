import { describe, expect, it } from "vitest"

import {
  ASSIGNEE_OPTIONS,
  FIELD_TYPE_OPTIONS,
  buildCondition,
  describeCondition,
  friendlyAssignee,
  parseCondition,
  slugifyTaskKey,
} from "./workflow-config-helpers"

describe("asistente de configuración Flowable", () => {
  it("convierte pregunta/comparación/valor en una expresión sin ${}", () => {
    expect(buildCondition("decisionCoordinador", "==", "APROBAR")).toBe(
      "decisionCoordinador == 'APROBAR'",
    )
    expect(buildCondition("monto", ">", "100")).toBe("monto > 100")
    expect(buildCondition("aprobado", "true", "")).toBe("aprobado == true")
    expect(buildCondition("comentario", "empty", "")).toBe("comentario == null")
    expect(buildCondition("", "==", "APROBAR")).toBe("")
  })

  it("reconoce condiciones existentes con y sin el wrapper ${}", () => {
    expect(parseCondition("${decisionCoordinador == 'OBSERVAR'}")).toEqual({
      variable: "decisionCoordinador",
      operator: "==",
      value: "OBSERVAR",
      recognized: true,
    })
    expect(parseCondition("aprobado == true").operator).toBe("==")
    expect(parseCondition("expresion personalizada").recognized).toBe(false)
  })

  it("explica la condición en lenguaje natural", () => {
    expect(describeCondition(null)).toBe("Siempre avanza")
    expect(describeCondition("${decisionCoordinador == 'APROBAR'}")).toBe(
      "decisionCoordinador es igual a APROBAR",
    )
  })

  it("genera identificadores BPMN válidos a partir del nombre", () => {
    expect(slugifyTaskKey("Validar solicitud de mantenimiento")).toBe(
      "validar_solicitud_de_mantenimiento",
    )
    expect(slugifyTaskKey("3ª Revisión")).toBe("tarea_3_revision")
    expect(slugifyTaskKey("áéí")).toBe("aei")
  })

  it("expone presets legibles para asignación y tipos de campo", () => {
    expect(ASSIGNEE_OPTIONS.find((o) => o.value === "${aprobadorId}")?.label).toBe(
      "Aprobador asignado",
    )
    expect(friendlyAssignee("${solicitanteId}")).toBe("Quien inició la solicitud")
    expect(friendlyAssignee("${desconocidoId}")).toBe("${desconocidoId}")
    expect(FIELD_TYPE_OPTIONS.map((o) => o.value)).toEqual([
      "string",
      "long",
      "double",
      "boolean",
      "date",
      "enum",
    ])
  })
})
