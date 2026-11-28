import { describe, expect, it } from "vitest"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import {
  countBpmnLineChanges,
  filterDefinitions,
  hasBpmnChanges,
} from "./definition-version.utils"

const definition = (overrides: Partial<WorkflowDefinition> = {}): WorkflowDefinition => ({
  id: "def-1",
  key: "solicitudMantenimientoProcess",
  name: "Solicitud de Mantenimiento",
  description: null,
  version: 4,
  deploymentId: "dep-1",
  resource: "solicitud.bpmn20.xml",
  suspended: false,
  ...overrides,
})

describe("definition-version.utils", () => {
  it("filtra por estado y por texto en nombre, key o recurso", () => {
    const definitions = [
      definition(),
      definition({
        id: "def-2",
        key: "incidentes",
        name: "Incidentes",
        resource: "incidentes.bpmn20.xml",
        suspended: true,
      }),
    ]

    expect(filterDefinitions(definitions, "", "all")).toHaveLength(2)
    expect(filterDefinitions(definitions, "", "active").map((d) => d.id)).toEqual(["def-1"])
    expect(filterDefinitions(definitions, "", "suspended").map((d) => d.id)).toEqual(["def-2"])
    expect(filterDefinitions(definitions, "SOLICITUD", "all").map((d) => d.id)).toEqual([
      "def-1",
    ])
    expect(filterDefinitions(definitions, "incidentes", "all").map((d) => d.id)).toEqual([
      "def-2",
    ])
    expect(filterDefinitions(definitions, "bpmn20", "all")).toHaveLength(2)
  })

  it("detecta cambios en el XML ignorando espacios externos", () => {
    const xml = "<definitions/>"
    expect(hasBpmnChanges(xml, `  ${xml}\n`)).toBe(false)
    expect(hasBpmnChanges(xml, "<definitions><process/></definitions>")).toBe(true)
  })

  it("cuenta líneas agregadas y eliminadas", () => {
    const original = "<definitions>\n  <process id=\"a\"/>\n</definitions>"
    const draft = "<definitions>\n  <process id=\"a\"/>\n  <process id=\"b\"/>\n</definitions>"

    expect(countBpmnLineChanges(original, original)).toEqual({ added: 0, removed: 0 })
    expect(countBpmnLineChanges(original, draft)).toEqual({ added: 1, removed: 0 })
    expect(countBpmnLineChanges(draft, original)).toEqual({ added: 0, removed: 1 })
  })
})
