import { ArrowRight, GitBranch, Pencil, Plus, UserRound } from "lucide-react"

import { FormSection } from "@/shared/components/form-section"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet"

import { nodeKind, type ProcessNode } from "../lib/process-graph.utils"
import { describeCondition, friendlyAssignee } from "./workflow-config-helpers"

const KIND_LABEL = {
  start: "Inicio del proceso",
  task: "Tarea de usuario",
  gateway: "Compuerta de decisión",
  end: "Fin del proceso",
  step: "Paso del proceso",
} as const

/** Panel lateral con la configuración del nodo seleccionado en el grafo. */
export function ProcessNodeDrawer({
  node,
  open,
  onOpenChange,
  onEditTask,
  onCreateTask,
  onEditFlow,
}: {
  node: ProcessNode | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEditTask: () => void
  onCreateTask: () => void
  onEditFlow: (flowId: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-lg">
        <SheetHeader className="shrink-0 border-b border-border/70 px-4 py-3.5 pr-12">
          <p className="text-[10px] font-semibold tracking-wide text-primary uppercase">
            {node ? KIND_LABEL[nodeKind(node)] : "Detalle del paso"}
          </p>
          <SheetTitle className="truncate text-lg">{node?.name ?? "Nodo"}</SheetTitle>
          <SheetDescription className="truncate font-mono text-xs">
            {node?.id ?? ""}
          </SheetDescription>
          {node && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusBadge variant={node.task ? "success" : "neutral"} dot={false}>
                {node.task ? "Con tarea" : "Sin tarea"}
              </StatusBadge>
              <StatusBadge variant="info" dot={false}>
                {node.outgoing.length} condición(es) de salida
              </StatusBadge>
              <StatusBadge variant="neutral" dot={false}>
                {node.incoming.length} entrada(s)
              </StatusBadge>
            </div>
          )}
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
          {node?.task ? (
            <FormSection
              icon={UserRound}
              title="Tarea de este nodo"
              description="Quién la atiende y qué datos se le piden."
              columns={1}
              className="p-3.5"
              contentClassName="gap-2.5"
            >
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3 text-sm">
                <p>
                  Atendida por{" "}
                  <strong>{friendlyAssignee(node.task.assignee)}</strong>
                  {node.task.candidateGroups
                    ? ` · grupo ${node.task.candidateGroups}`
                    : ""}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {node.task.fields.length} campo(s) ·{" "}
                  {node.task.properties.length} opción(es) adicional(es)
                </p>
                <Button size="sm" variant="outline" className="mt-2" onClick={onEditTask}>
                  <Pencil /> Editar tarea
                </Button>
              </div>
            </FormSection>
          ) : (
            <FormSection
              icon={UserRound}
              title="Tarea de este nodo"
              description="Este nodo aún no tiene una tarea de usuario configurada."
              columns={1}
              className="p-3.5"
              contentClassName="gap-2.5"
            >
              <p className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-3 text-sm text-muted-foreground">
                Crea una tarea para definir quién la atiende y qué datos debe registrar.
              </p>
            </FormSection>
          )}

          <FormSection
            icon={GitBranch}
            title="Condiciones de salida"
            description="Cuándo avanza el proceso hacia el siguiente nodo."
            columns={1}
            className="p-3.5"
            contentClassName="gap-2.5"
          >
            {node && node.outgoing.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Este nodo no tiene transiciones de salida.
              </p>
            ) : (
              <ul className="space-y-2">
                {(node?.outgoing ?? []).map((flow) => (
                  <li
                    key={flow.flowId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {flow.name || "Avanzar"}
                        <ArrowRight className="mx-1.5 inline size-3.5 text-muted-foreground" />
                        <span className="font-normal">{flow.targetName || flow.targetRef}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {describeCondition(flow.condition)}
                      </p>
                    </div>
                    <StatusBadge variant={flow.condition ? "info" : "success"} dot={false}>
                      {flow.condition ? "Con condición" : "Sin condición"}
                    </StatusBadge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEditFlow(flow.flowId)}
                      aria-label={`Editar condición hacia ${flow.targetName || flow.targetRef}`}
                    >
                      <Pencil /> Editar
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-muted/10 px-4 py-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button onClick={onCreateTask}>
            <Plus /> Crear tarea aquí
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
