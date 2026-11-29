import type { WorkflowAdminInstance } from "../api/workflow-admin.api"

export type InstanceStatusFilter = "" | "false" | "true"

export const INSTANCE_STATUS_TABS: ReadonlyArray<{
  value: InstanceStatusFilter
  label: string
}> = [
  { value: "", label: "Todas" },
  { value: "false", label: "En curso" },
  { value: "true", label: "Cerradas" },
]

/** Duración legible para una instancia; "—" cuando aún no terminó. */
export function formatInstanceDuration(instance: WorkflowAdminInstance): string {
  if (!instance.startTime || !instance.endTime) return "—"
  const start = new Date(instance.startTime).getTime()
  const end = new Date(instance.endTime).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return "—"

  const seconds = Math.max(1, Math.round((end - start) / 1000))
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ${minutes % 60} min`
  return `${Math.floor(hours / 24)} d ${hours % 24} h`
}

/** Motivo legible de cierre; las cancelaciones suelen traer deleteReason. */
export function instanceCloseReason(instance: WorkflowAdminInstance): string {
  return instance.deleteReason?.trim() || "Sin motivo registrado"
}
