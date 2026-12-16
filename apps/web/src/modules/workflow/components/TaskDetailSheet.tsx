import { Copy } from "lucide-react"
import { toast } from "sonner"

import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet"

import type {
  WorkflowAdminTask,
  WorkflowDefinition,
} from "../api/workflow-admin.api"
import { formatTaskAge, taskProcessLabel } from "../lib/tasks.utils"
import { formatDate } from "./workflow-utils"

/** Ficha de una tarea abierta: responsable, trámite y antigüedad. */
export function TaskDetailSheet({
  task,
  definitions,
  open,
  onOpenChange,
}: {
  task: WorkflowAdminTask | null
  definitions: readonly WorkflowDefinition[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!task) return null

  const assigned = Boolean(task.assignee?.trim())
  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: "Proceso", value: taskProcessLabel(task, definitions) },
    { label: "Paso", value: task.taskDefinitionKey || "—", mono: true },
    { label: "Trámite (ID)", value: task.processInstanceId || "—", mono: true },
    { label: "Asignado a", value: task.assignee?.trim() || "Sin asignar", mono: assigned },
    { label: "Creada", value: formatDate(task.createTime) },
    { label: "Antigüedad", value: formatTaskAge(task.createTime) },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-md">
        <SheetHeader className="shrink-0 gap-1 border-b border-border/70 px-4 py-3 pr-12">
          <p className="text-[10px] font-semibold tracking-wide text-primary uppercase">
            Detalle de tarea
          </p>
          <SheetTitle className="truncate text-lg">{task.name || "Tarea sin nombre"}</SheetTitle>
          <SheetDescription className="truncate font-mono text-[11px]">{task.id}</SheetDescription>
          <div className="mt-1">
            <StatusBadge variant={assigned ? "info" : "warning"} dot={false}>
              {assigned ? "Asignada" : "Sin asignar"}
            </StatusBadge>
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-4 py-3">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"
            >
              <span className="text-xs text-muted-foreground">{row.label}</span>
              <span className={`min-w-0 break-words text-xs font-medium ${row.mono ? "font-mono" : ""}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>

        <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-t border-border/70 bg-muted/10">
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(task.id)
                .then(() => toast.success("ID copiado al portapapeles"))
            }}
          >
            <Copy /> Copiar ID
          </Button>
          <Button onClick={() => onOpenChange(false)}>Cerrar</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
