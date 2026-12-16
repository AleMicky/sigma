import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { ArrowLeft, SlidersHorizontal } from "lucide-react"

import { routes } from "@/app/config/routes"
import { parseCondition } from "@/modules/workflow/components/workflow-config-helpers"
import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { PageShell } from "@/shared/components/page-shell"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

import {
  workflowAdminQueries,
  workflowFlowQueries,
  workflowTaskConfigQueries,
  type TaskConfig,
  type WorkflowFlow,
} from "../api/workflow-admin.api"
import { CreateTaskDialog, TaskEditorDialog } from "../components/DefinitionTasksDialog"
import { FlowConditionDialog } from "../components/DefinitionFlowsDialog"
import { FlowableErrorPanel } from "../components/FlowableErrorPanel"
import { ProcessNodeDrawer } from "../components/ProcessNodeDrawer"
import { ProcessNodeGraph } from "../components/ProcessNodeGraph"
import { buildProcessNodes } from "../components/workflow-utils"
import { PageHeader } from "../components/workflow-shared"

const COMMON_VARIABLES = [
  "decisionCoordinador",
  "decisionSupervisor",
  "aprobado",
  "solucionAprobada",
]

/** Página única de configuración: grafo a pantalla completa y detalle en panel lateral. */
export function DefinitionConfigPage({ definitionId }: { definitionId: string }) {
  const navigate = useNavigate()
  const definitionsQuery = useQuery(workflowAdminQueries.definitions())
  const tasksQuery = useQuery(workflowTaskConfigQueries.list(definitionId))
  const flowsQuery = useQuery(workflowFlowQueries.list(definitionId))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingTask, setEditingTask] = useState<TaskConfig | null>(null)
  const [editingFlow, setEditingFlow] = useState<WorkflowFlow | null>(null)
  const [creating, setCreating] = useState(false)

  const definition = definitionsQuery.data?.find((item) => item.id === definitionId)
  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data])
  const flows = useMemo(() => flowsQuery.data ?? [], [flowsQuery.data])
  const nodes = useMemo(() => buildProcessNodes(tasks, flows), [flows, tasks])

  const variables = useMemo(() => {
    const fromFields = tasks.flatMap((task) => task.fields.map((field) => field.id))
    const fromFlows = flows.flatMap((flow) => {
      const parsed = parseCondition(flow.condition)
      return parsed.variable ? [parsed.variable] : []
    })
    return Array.from(new Set([...COMMON_VARIABLES, ...fromFields, ...fromFlows]))
  }, [flows, tasks])

  const selected = nodes.find((node) => node.id === selectedId) ?? null
  const loading =
    definitionsQuery.isLoading || tasksQuery.isLoading || flowsQuery.isLoading
  const error = definitionsQuery.isError || tasksQuery.isError || flowsQuery.isError
  const showGraph = !loading && !error && Boolean(definition) && nodes.length > 0

  function handleEditFlow(flowId: string) {
    const flow = flows.find((item) => item.flowId === flowId)
    if (flow) setEditingFlow(flow)
  }

  function goBack() {
    // La configuración es una vista de detalle: no deja entradas en el historial.
    void navigate({ to: routes.flowable.definiciones, replace: true })
  }

  return (
    <PageShell layout="fill" className="h-full min-h-0 gap-2.5">
      <div className="shrink-0">
        <PageHeader
          compact
          title={definition ? `Configurar · ${definition.name || definition.key}` : "Configurar proceso"}
          description="Clic en un nodo: detalle lateral · clic en una flecha: condición · los cambios publican una nueva versión."
          icon={SlidersHorizontal}
          action={
            <Button size="sm" variant="outline" onClick={goBack}>
              <ArrowLeft /> Volver a definiciones
            </Button>
          }
        />
      </div>

      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-2.5",
          showGraph ? "overflow-hidden" : "overflow-y-auto",
        )}
      >
        {loading ? (
          <ListSkeleton rows={3} />
        ) : error ? (
          <FlowableErrorPanel
            title="No se pudo cargar la configuración"
            description="Verifica que el motor de workflows esté disponible."
            onRetry={() => {
              if (definitionsQuery.isError) void definitionsQuery.refetch()
              if (tasksQuery.isError) void tasksQuery.refetch()
              if (flowsQuery.isError) void flowsQuery.refetch()
            }}
          />
        ) : !definition ? (
          <EmptyState
            title="Definición no encontrada"
            description="Es posible que la versión del proceso haya cambiado. Vuelve a la lista y elige una definición vigente."
            action={
              <Button size="sm" onClick={goBack}>
                <ArrowLeft /> Volver a definiciones
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-lg border border-border/70 bg-card px-2.5 py-1.5 shadow-xs">
              <StatusBadge variant={definition.suspended ? "warning" : "success"}>
                {definition.suspended ? "Suspendido" : "Activo"}
              </StatusBadge>
              <StatusBadge variant="indigo" dot={false}>
                v{definition.version}
              </StatusBadge>
              <span className="font-mono text-xs text-muted-foreground">{definition.key}</span>
              <span className="ml-auto text-[11px] text-muted-foreground">
                {nodes.length} nodos · {tasks.length} tareas · {flows.length} transiciones
              </span>
            </div>

            {nodes.length === 0 ? (
              <EmptyState
                title="Este proceso no tiene pasos configurables"
                description="Despliega un BPMN con tareas de usuario y transiciones para empezar."
              />
            ) : (
              <ProcessNodeGraph
                nodes={nodes}
                selectedId={selected?.id}
                onSelect={setSelectedId}
                onEditFlow={handleEditFlow}
              />
            )}
          </>
        )}
      </div>

      <ProcessNodeDrawer
        node={selected}
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null)
        }}
        onEditTask={() => selected?.task && setEditingTask(selected.task)}
        onCreateTask={() => setCreating(true)}
        onEditFlow={handleEditFlow}
      />

      {editingTask && definition && (
        <TaskEditorDialog
          definition={definition}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSaved={() => setEditingTask(null)}
        />
      )}
      {editingFlow && definition && (
        <FlowConditionDialog
          definition={definition}
          flow={editingFlow}
          variables={variables}
          onClose={() => setEditingFlow(null)}
          onSaved={() => setEditingFlow(null)}
        />
      )}
      {creating && definition && (
        <CreateTaskDialog
          definition={definition}
          tasks={tasks}
          initialFlowId={selected?.outgoing[0]?.flowId ?? ""}
          onClose={() => setCreating(false)}
          onSaved={() => setCreating(false)}
        />
      )}
    </PageShell>
  )
}
