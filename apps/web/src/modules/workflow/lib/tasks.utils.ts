import type { WorkflowAdminTask, WorkflowDefinition } from "../api/workflow-admin.api"

/** Búsqueda local sobre la página cargada; el backend no expone parámetro `q`. */
export function filterTasksOnPage(
  tasks: WorkflowAdminTask[],
  search: string,
): WorkflowAdminTask[] {
  const query = search.trim().toLocaleLowerCase()
  if (!query) return tasks
  return tasks.filter((task) =>
    [task.name, task.taskDefinitionKey, task.assignee, task.processInstanceId].some((value) =>
      value?.toLocaleLowerCase().includes(query),
    ),
  )
}

/** Cantidad de tareas sin asignar dentro de la página actual. */
export function countUnassignedOnPage(tasks: WorkflowAdminTask[]): number {
  return tasks.filter((task) => !task.assignee?.trim()).length
}

/** Nombre del proceso a partir de la definición; fallback al id técnico. */
export function taskProcessLabel(
  task: WorkflowAdminTask,
  definitions: readonly WorkflowDefinition[],
): string {
  const definition = definitions.find((item) => item.id === task.processDefinitionId)
  return definition?.name || definition?.key || task.processDefinitionId || "—"
}

/** Antigüedad legible de la tarea; `now` inyectable para tests. */
export function formatTaskAge(
  createTime: string | null,
  now: Date = new Date(),
): string {
  if (!createTime) return "—"
  const created = new Date(createTime).getTime()
  const current = now.getTime()
  if (!Number.isFinite(created) || !Number.isFinite(current)) return "—"

  const seconds = Math.max(0, Math.round((current - created) / 1000))
  if (seconds < 60) return "hace un momento"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  return `hace ${days} d`
}
