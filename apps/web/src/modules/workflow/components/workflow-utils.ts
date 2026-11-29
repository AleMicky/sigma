import type { OptionsComboboxOption } from "@/shared/components/options-combobox"

import type {
  TaskConfig,
  WorkflowDefinition,
  WorkflowFlow,
} from "../api/workflow-admin.api"
import type { ProcessNode } from "../lib/process-graph.utils"

export type { ProcessNode } from "../lib/process-graph.utils"

export function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("es-BO", { timeZone: "America/La_Paz" })
}

export function definitionOptions(definitions: WorkflowDefinition[]): OptionsComboboxOption[] {
  return definitions.map((definition) => ({
    value: definition.key,
    label: definition.name || definition.key,
    keywords: [definition.key],
  }))
}

export const INSTANCE_STATUS_OPTIONS: OptionsComboboxOption[] = [
  { value: "false", label: "En curso" },
  { value: "true", label: "Finalizadas" },
]

/** Agrupa tareas y transiciones en nodos para el panel único de configuración. */
export function buildProcessNodes(tasks: TaskConfig[], flows: WorkflowFlow[]): ProcessNode[] {
  const map = new Map<string, ProcessNode>()
  const ensure = (id: string, name: string): ProcessNode => {
    const existing = map.get(id)
    if (existing) {
      if (name && name !== id && existing.name === id) existing.name = name
      return existing
    }
    const node: ProcessNode = { id, name: name || id, task: undefined, outgoing: [], incoming: [] }
    map.set(id, node)
    return node
  }

  for (const flow of flows) {
    ensure(flow.sourceRef, flow.sourceName || flow.sourceRef).outgoing.push(flow)
    ensure(flow.targetRef, flow.targetName || flow.targetRef).incoming.push(flow)
  }
  for (const task of tasks) {
    ensure(task.taskKey, task.name || task.taskKey).task = task
  }
  return Array.from(map.values())
}
