import type { WorkflowDefinition } from "../api/workflow-admin.api"

export type DefinitionStatusFilter = "all" | "active" | "suspended"

/** Filtro local del listado: búsqueda por nombre/key/recurso y estado. */
export function filterDefinitions(
  definitions: WorkflowDefinition[],
  search: string,
  status: DefinitionStatusFilter,
): WorkflowDefinition[] {
  const query = search.trim().toLocaleLowerCase()
  return definitions.filter((definition) => {
    if (status === "active" && definition.suspended) return false
    if (status === "suspended" && !definition.suspended) return false
    if (!query) return true
    return [definition.name, definition.key, definition.resource].some((value) =>
      value?.toLocaleLowerCase().includes(query),
    )
  })
}

/** Compara el XML original con el borrador ignorando espacios externos. */
export function hasBpmnChanges(original: string, draft: string): boolean {
  return original.trim() !== draft.trim()
}

/** Conteo aproximado de líneas nuevas/eliminadas para mostrar el alcance del cambio. */
export function countBpmnLineChanges(
  original: string,
  draft: string,
): { added: number; removed: number } {
  const lines = (value: string) =>
    value
      .trim()
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)

  const remaining = new Map<string, number>()
  for (const line of lines(original)) {
    remaining.set(line, (remaining.get(line) ?? 0) + 1)
  }

  let added = 0
  for (const line of lines(draft)) {
    const available = remaining.get(line) ?? 0
    if (available > 0) remaining.set(line, available - 1)
    else added += 1
  }

  let removed = 0
  for (const count of remaining.values()) removed += count
  return { added, removed }
}
