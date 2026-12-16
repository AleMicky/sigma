import { describe, expect, it } from "vitest"

import type { TaskConfig, WorkflowFlow } from "../api/workflow-admin.api"
import { buildProcessNodes } from "./workflow-utils"

const task = (taskKey: string, name: string): TaskConfig => ({
  taskKey,
  name,
  assignee: "${solicitanteId}",
  candidateGroups: null,
  fields: [],
  properties: [],
})

const flow = (
  flowId: string,
  sourceRef: string,
  targetRef: string,
  condition: string | null = null,
): WorkflowFlow => ({
  flowId,
  sourceRef,
  sourceName: null,
  targetRef,
  targetName: null,
  name: null,
  condition,
})

describe("panel único de configuración Flowable", () => {
  it("agrupa tareas y transiciones en nodos con sus entradas y salidas", () => {
    const nodes = buildProcessNodes(
      [task("revisar", "Revisar solicitud")],
      [
        flow("f1", "start", "revisar"),
        flow("f2", "revisar", "gateway1"),
        flow("f3", "gateway1", "revisar", "${decision == 'OBSERVAR'}"),
      ],
    )

    expect(nodes.map((node) => node.id)).toEqual(["start", "revisar", "gateway1"])
    const revisar = nodes.find((node) => node.id === "revisar")
    expect(revisar?.name).toBe("Revisar solicitud")
    expect(revisar?.task?.taskKey).toBe("revisar")
    expect(revisar?.outgoing.map((item) => item.flowId)).toEqual(["f2"])
    expect(revisar?.incoming.map((item) => item.flowId)).toEqual(["f1", "f3"])

    const gateway = nodes.find((node) => node.id === "gateway1")
    expect(gateway?.task).toBeUndefined()
    expect(gateway?.outgoing.map((item) => item.flowId)).toEqual(["f3"])
  })

  it("usa el nombre de la transición cuando la tarea aún no existe", () => {
    const nodes = buildProcessNodes([], [flow("f1", "gateway1", "fin")])
    const gateway = nodes.find((node) => node.id === "gateway1")

    expect(gateway?.name).toBe("gateway1")
    expect(gateway?.outgoing).toHaveLength(1)
    expect(nodes.find((node) => node.id === "fin")?.incoming).toHaveLength(1)
  })

  it("devuelve una lista vacía cuando el proceso no tiene transiciones ni tareas", () => {
    expect(buildProcessNodes([], [])).toEqual([])
  })
})
