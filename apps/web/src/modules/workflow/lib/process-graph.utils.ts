import type { TaskConfig, WorkflowFlow } from "../api/workflow-admin.api"

export type ProcessNode = {
  id: string
  name: string
  task: TaskConfig | undefined
  outgoing: WorkflowFlow[]
  incoming: WorkflowFlow[]
}

export type ProcessNodeKind = "start" | "task" | "gateway" | "end" | "step"

export type PositionedNode = ProcessNode & {
  row: number
  column: number
  x: number
  y: number
}

export type ProcessGraphEdge = {
  flow: WorkflowFlow
  source: PositionedNode
  target: PositionedNode
  /** true cuando el destino está en la misma fila o antes (ciclo/retroceso). */
  backward: boolean
}

export type ProcessGraphLayout = {
  nodes: PositionedNode[]
  edges: ProcessGraphEdge[]
  width: number
  height: number
}

export const NODE_WIDTH = 208
export const NODE_HEIGHT = 96
const COLUMN_GAP = 56
const ROW_GAP = 72
const PADDING = 24

export function nodeKind(node: ProcessNode): ProcessNodeKind {
  if (node.task) return "task"
  if (node.incoming.length === 0) return "start"
  if (node.outgoing.length > 1) return "gateway"
  if (node.outgoing.length === 0) return "end"
  return "step"
}

/** Ordena los nodos en filas (BFS) para dibujar el proceso de arriba hacia abajo. */
export function layoutProcessGraph(nodes: ProcessNode[]): ProcessGraphLayout {
  if (nodes.length === 0) {
    return { nodes: [], edges: [], width: 0, height: 0 }
  }

  const byId = new Map(nodes.map((node) => [node.id, node]))
  const originalIndex = new Map(nodes.map((node, index) => [node.id, index]))
  const rows = new Map<string, number>()
  const queue: string[] = []

  const starts = nodes.filter((node) => node.incoming.length === 0).map((node) => node.id)
  for (const id of starts.length > 0 ? starts : [nodes[0].id]) {
    if (!rows.has(id)) {
      rows.set(id, 0)
      queue.push(id)
    }
  }

  while (queue.length > 0) {
    const id = queue.shift()!
    const nextRow = (rows.get(id) ?? 0) + 1
    for (const flow of byId.get(id)?.outgoing ?? []) {
      if (!rows.has(flow.targetRef) && byId.has(flow.targetRef)) {
        rows.set(flow.targetRef, nextRow)
        queue.push(flow.targetRef)
      }
    }
  }

  const maxRow = Math.max(...rows.values())
  for (const node of nodes) {
    if (!rows.has(node.id)) rows.set(node.id, maxRow)
  }

  const grouped = new Map<number, ProcessNode[]>()
  for (const node of nodes) {
    const row = rows.get(node.id) ?? 0
    grouped.set(row, [...(grouped.get(row) ?? []), node])
  }
  for (const group of grouped.values()) {
    group.sort((a, b) => (originalIndex.get(a.id) ?? 0) - (originalIndex.get(b.id) ?? 0))
  }

  const positioned: PositionedNode[] = []
  for (const [row, group] of grouped) {
    group.forEach((node, column) => {
      positioned.push({
        ...node,
        row,
        column,
        x: PADDING + column * (NODE_WIDTH + COLUMN_GAP),
        y: PADDING + row * (NODE_HEIGHT + ROW_GAP),
      })
    })
  }
  positioned.sort(
    (a, b) => a.row - b.row || a.column - b.column,
  )

  const positionedById = new Map(positioned.map((node) => [node.id, node]))
  const edges: ProcessGraphEdge[] = []
  for (const node of positioned) {
    for (const flow of node.outgoing) {
      const target = positionedById.get(flow.targetRef)
      if (!target) continue
      edges.push({ flow, source: node, target, backward: target.row <= node.row })
    }
  }

  const maxColumns = Math.max(...Array.from(grouped.values(), (group) => group.length))
  const maxRows = Math.max(...grouped.keys()) + 1
  return {
    nodes: positioned,
    edges,
    width: PADDING * 2 + maxColumns * NODE_WIDTH + (maxColumns - 1) * COLUMN_GAP,
    height: PADDING * 2 + maxRows * NODE_HEIGHT + (maxRows - 1) * ROW_GAP,
  }
}
