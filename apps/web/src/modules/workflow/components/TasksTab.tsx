import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Eye, RotateCcw } from "lucide-react"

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
  workflowAdminQueries,
  type WorkflowAdminTask,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import {
  filterTasksOnPage,
  formatTaskAge,
  taskProcessLabel,
} from "../lib/tasks.utils"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { Pager, TableCard } from "./workflow-shared"
import { TaskDetailSheet } from "./TaskDetailSheet"
import { formatDate } from "./workflow-utils"

/** Listado operativo de tareas: contexto del trámite y acceso al detalle. */
export function TasksTab({
  processKey,
  search,
  definitions,
  onClearFilters,
  onClearSearch,
}: {
  processKey: string
  search: string
  definitions: readonly WorkflowDefinition[]
  onClearFilters: () => void
  onClearSearch: () => void
}) {
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState<WorkflowAdminTask | null>(null)
  const query = useQuery(workflowAdminQueries.tasks(processKey, page))

  if (query.isLoading) return <ListSkeleton />
  if (query.isError) {
    return <FlowableErrorPanel onRetry={() => void query.refetch()} />
  }

  const allItems = query.data?.items ?? []
  const items = filterTasksOnPage(allItems, search)
  const total = query.data?.total ?? 0
  const size = query.data?.size ?? 20
  const hasFilters = Boolean(processKey || search)

  if (items.length === 0) {
    return (
      <TableCard>
        <EmptyState
          title={allItems.length === 0 ? "Sin tareas activas" : "Sin coincidencias en esta página"}
          description={
            allItems.length === 0
              ? "No hay tareas abiertas para los filtros seleccionados."
              : "La búsqueda se aplica solo a la página cargada. Probá con otro texto o limpiá los filtros."
          }
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={hasFilters ? onClearFilters : onClearSearch}
            >
              <RotateCcw /> {hasFilters ? "Limpiar filtros" : "Limpiar búsqueda"}
            </Button>
          }
        />
      </TableCard>
    )
  }

  return (
    <div className="space-y-2">
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {search ? `${items.length} de ${allItems.length} tareas visibles en esta página` : `${items.length} de ${total} tareas en esta página`}
        {search ? " · la búsqueda se aplica a la página cargada" : ""}
      </p>
      <TableCard
        footer={<Pager page={page} total={total} size={size} onChange={setPage} />}
      >
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead>Tarea</TableHead>
              <TableHead>Proceso</TableHead>
              <TableHead>Asignado</TableHead>
              <TableHead>Trámite</TableHead>
              <TableHead>Creada</TableHead>
              <TableHead>Antigüedad</TableHead>
              <TableHead className="text-right">Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((task) => {
              const assigned = Boolean(task.assignee?.trim())
              return (
                <TableRow
                  key={task.id}
                  className={`transition-colors hover:bg-muted/30 ${assigned ? "" : "bg-warning/5"}`}
                >
                  <TableCell className="min-w-0">
                    <p className="max-w-48 truncate font-medium">{task.name || "Tarea sin nombre"}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {task.taskDefinitionKey ?? ""}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-40 truncate text-xs">
                    {taskProcessLabel(task, definitions)}
                  </TableCell>
                  <TableCell>
                    {assigned ? (
                      <span className="max-w-32 truncate font-mono text-xs">{task.assignee}</span>
                    ) : (
                      <StatusBadge variant="warning" dot={false}>
                        Sin asignar
                      </StatusBadge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {task.processInstanceId ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(task.createTime)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatTaskAge(task.createTime)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Ver detalle de ${task.name || task.id}`}
                      onClick={() => setDetail(task)}
                    >
                      <Eye /> Ver
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableCard>

      <TaskDetailSheet
        task={detail}
        definitions={definitions}
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null)
        }}
      />
    </div>
  )
}
