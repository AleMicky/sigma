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

import type { WorkflowAdminInstance } from "../api/workflow-admin.api"
import {
  formatInstanceDuration,
  instanceCloseReason,
} from "../lib/instances.utils"
import { formatDate } from "./workflow-utils"

/** Ficha de una instancia: quién la inició, cuándo cerró y por qué. */
export function InstanceDetailSheet({
  instance,
  open,
  onOpenChange,
}: {
  instance: WorkflowAdminInstance | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!instance) return null

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    {
      label: "Proceso",
      value: instance.processDefinitionName || instance.processDefinitionKey || "—",
    },
    { label: "Clave de proceso", value: instance.processDefinitionKey ?? "—", mono: true },
    { label: "Iniciado por", value: instance.startUserId ?? "—", mono: true },
    { label: "Inicio", value: formatDate(instance.startTime) },
    { label: "Fin", value: formatDate(instance.endTime) },
    { label: "Duración", value: formatInstanceDuration(instance) },
    { label: "Motivo de cierre", value: instanceCloseReason(instance) },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-md">
        <SheetHeader className="shrink-0 gap-1 border-b border-border/70 px-4 py-3 pr-12">
          <p className="text-[10px] font-semibold tracking-wide text-primary uppercase">
            Detalle de instancia
          </p>
          <SheetTitle className="truncate text-lg">
            {instance.businessKey || instance.id}
          </SheetTitle>
          <SheetDescription className="truncate font-mono text-[11px]">
            {instance.id}
          </SheetDescription>
          <div className="mt-1">
            <StatusBadge
              variant={
                instance.status === "ACTIVA"
                  ? "info"
                  : instance.status === "FINALIZADA"
                    ? "success"
                    : "danger"
              }
              dot={false}
            >
              {instance.status}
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
                ?.writeText(instance.id)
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
