import {
  Activity,
  FileCode2,
  GitBranch,
  ListChecks,
  PauseCircle,
  PlayCircle,
  Layers3,
} from "lucide-react"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table"

import {
  useToggleDefinition,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { StatCard, TableCard } from "./workflow-shared"

export function DefinitionsTab({
  loading,
  error,
  definitions,
  onRetry,
  onEdit,
  onTasks,
  onFlows,
}: {
  loading: boolean
  error: boolean
  definitions: WorkflowDefinition[]
  onRetry: () => void
  onEdit: (definition: WorkflowDefinition) => void
  onTasks: (definition: WorkflowDefinition) => void
  onFlows: (definition: WorkflowDefinition) => void
}) {
  const toggle = useToggleDefinition()

  if (loading) return <ListSkeleton />
  if (error) {
    return (
      <FlowableErrorPanel
        title="No se pudo consultar Flowable"
        description="Verifica que el motor de workflows esté disponible."
        onRetry={onRetry}
      />
    )
  }
  if (definitions.length === 0) {
    return (
      <TableCard>
        <EmptyState
          title="Sin definiciones de proceso"
          description="Despliega un BPMN para empezar a configurar tareas y condiciones."
        />
      </TableCard>
    )
  }

  const activas = definitions.filter((d) => !d.suspended).length

  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-3">
        <StatCard label="Definiciones" value={definitions.length} icon={Layers3} />
        <StatCard label="Activas" value={activas} icon={Activity} tone="success" />
        <StatCard
          label="Suspendidas"
          value={definitions.length - activas}
          icon={PauseCircle}
          tone="warning"
        />
      </div>

      <TableCard>
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead>Proceso</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Versión</TableHead>
              <TableHead>Recurso</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {definitions.map((d) => (
              <TableRow key={d.id} className="transition-colors hover:bg-muted/30">
                <TableCell>
                  <p className="font-medium">{d.name || d.key}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Proceso desplegado</p>
                </TableCell>
                <TableCell className="font-mono text-xs">{d.key}</TableCell>
                <TableCell>
                  <StatusBadge variant="indigo" dot={false}>
                    v{d.version}
                  </StatusBadge>
                </TableCell>
                <TableCell className="max-w-48 truncate text-xs text-muted-foreground">
                  {d.resource ?? "—"}
                </TableCell>
                <TableCell>
                  <StatusBadge variant={d.suspended ? "warning" : "success"}>
                    {d.suspended ? "Suspendido" : "Activo"}
                  </StatusBadge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => onTasks(d)}>
                      <ListChecks /> Tareas
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onFlows(d)}>
                      <GitBranch /> Condiciones
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Editar BPMN de ${d.name || d.key}`}
                      onClick={() => onEdit(d)}
                    >
                      <FileCode2 /> BPMN
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate({ id: d.id, suspend: !d.suspended })}
                    >
                      {d.suspended ? <PlayCircle /> : <PauseCircle />}
                      {d.suspended ? "Activar" : "Suspender"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  )
}
