import { describe, expect, it } from "vitest"

import type { WorkflowFlow } from "../api/workflow-admin.api"
import { buildProcessNodes } from "../components/workflow-utils"
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  layoutProcessGraph,
  nodeKind,
} from "./process-graph.utils"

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

describe("layoutProcessGraph", () => {
  it("coloca una cadena de pasos en filas sucesivas", () => {
    const nodes = buildProcessNodes(
      [],
      [flow("f1", "start", "revisar"), flow("f2", "revisar", "fin")],
    )
    const layout = layoutProcessGraph(nodes)

    expect(layout.nodes.map((node) => [node.id, node.row])).toEqual([
      ["start", 0],
      ["revisar", 1],
      ["fin", 2],
    ])
    expect(layout.edges).toHaveLength(2)
    expect(layout.edges.every((edge) => !edge.backward)).toBe(true)
    expect(layout.nodes[0].x).toBeGreaterThanOrEqual(0)
    expect(layout.nodes[1].y - layout.nodes[0].y).toBeGreaterThan(NODE_HEIGHT)
    expect(layout.width).toBeGreaterThan(NODE_WIDTH)
  })

  it("separa las ramas en columnas y marca los ciclos como retroceso", () => {
    const nodes = buildProcessNodes(
      [],
      [
        flow("f1", "start", "gateway"),
        flow("f2", "gateway", "aprobar"),
        flow("f3", "gateway", "observar", "decision == 'OBSERVAR'"),
        flow("f4", "observar", "revisar"),
        flow("f5", "revisar", "gateway"),
      ],
    )
    const layout = layoutProcessGraph(nodes)

    const gateway = layout.nodes.find((node) => node.id === "gateway")!
    const aprobar = layout.nodes.find((node) => node.id === "aprobar")!
    const observar = layout.nodes.find((node) => node.id === "observar")!
    expect(gateway.row).toBe(1)
    expect(aprobar.row).toBe(2)
    expect(observar.row).toBe(2)
    expect(observar.column).not.toBe(aprobar.column)

    const backEdge = layout.edges.find((edge) => edge.flow.flowId === "f5")!
    expect(backEdge.backward).toBe(true)
    expect(nodeKind(gateway)).toBe("gateway")
  })

  it("devuelve un layout vacío cuando no hay pasos", () => {
    expect(layoutProcessGraph([])).toEqual({ nodes: [], edges: [], width: 0, height: 0 })
  })
})
