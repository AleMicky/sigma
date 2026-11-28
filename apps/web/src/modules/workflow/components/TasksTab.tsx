import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { Pager, TableCard } from "./workflow-shared"
import { formatDate } from "./workflow-utils"

export function TasksTab({ processKey }: { processKey: string }) {
  const [page, setPage] = useState(0)
  const query = useQuery(workflowAdminQueries.tasks(processKey, page))

  if (query.isLoading) return <ListSkeleton />
  if (query.isError) return <FlowableErrorPanel onRetry={() => void query.refetch()} />
  if (!query.data || query.data.items.length === 0) {
    return (
      <TableCard>
        <EmptyState
          title="Sin tareas activas"
          description="No hay tareas de usuario abiertas para los filtros seleccionados."
        />
      </TableCard>
    )
  }

  return (
    <TableCard
      footer={
        <Pager
          page={page}
          total={query.data.total}
          size={query.data.size}
          onChange={setPage}
        />
      }
    >
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead>Tarea</TableHead>
            <TableHead>Paso</TableHead>
            <TableHead>Asignado</TableHead>
            <TableHead>Instancia</TableHead>
            <TableHead>Creada</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.data.items.map((t) => (
            <TableRow key={t.id} className="transition-colors hover:bg-muted/30">
              <TableCell className="font-medium">{t.name ?? "—"}</TableCell>
              <TableCell className="font-mono text-xs">{t.taskDefinitionKey ?? "—"}</TableCell>
              <TableCell className="text-xs">{t.assignee ?? "Sin asignar"}</TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {t.processInstanceId ?? "—"}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDate(t.createTime)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  )
}
