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
  type WorkflowAdminInstance,
} from "../api/workflow-admin.api"
import type { InstanceStatusFilter } from "../lib/instances.utils"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { InstanceDetailSheet } from "./InstanceDetailSheet"
import { Pager, TableCard } from "./workflow-shared"
import { formatDate } from "./workflow-utils"

export function InstancesTab({
  processKey,
  status,
  onClearFilters,
}: {
  processKey: string
  status: InstanceStatusFilter
  onClearFilters: () => void
}) {
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState<WorkflowAdminInstance | null>(null)
  const query = useQuery(workflowAdminQueries.instances(processKey, status, page))

  if (query.isLoading) return <ListSkeleton />
  if (query.isError) {
    return <FlowableErrorPanel onRetry={() => void query.refetch()} />
  }

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  if (items.length === 0) {
    return (
      <TableCard>
        <EmptyState
          title="Sin instancias"
          description="No hay instancias que coincidan con los filtros seleccionados."
          action={
            <Button size="sm" variant="outline" onClick={onClearFilters}>
              <RotateCcw /> Limpiar filtros
            </Button>
          }
        />
      </TableCard>
    )
  }

  return (
    <div className="space-y-2">
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {items.length} de {total} instancias en esta página
      </p>
      <TableCard
        footer={<Pager page={page} total={total} size={query.data?.size ?? 20} onChange={setPage} />}
      >
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead>Proceso</TableHead>
              <TableHead>Clave de negocio</TableHead>
              <TableHead>Iniciado por</TableHead>
              <TableHead>Inicio</TableHead>
              <TableHead>Fin</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} className="transition-colors hover:bg-muted/30">
                <TableCell className="min-w-0">
                  <p className="max-w-48 truncate font-medium">
                    {item.processDefinitionName || item.processDefinitionKey || "—"}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                    {item.processDefinitionKey ?? ""}
                  </p>
                </TableCell>
                <TableCell className="font-mono text-xs">{item.businessKey ?? "—"}</TableCell>
                <TableCell className="max-w-32 truncate text-xs text-muted-foreground">
                  {item.startUserId ?? "—"}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(item.startTime)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(item.endTime)}
                </TableCell>
                <TableCell>
                  <StatusBadge
                    variant={
                      item.status === "ACTIVA"
                        ? "info"
                        : item.status === "FINALIZADA"
                          ? "success"
                          : "danger"
                    }
                  >
                    {item.status}
                  </StatusBadge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Ver detalle de ${item.businessKey || item.id}`}
                    onClick={() => setDetail(item)}
                  >
                    <Eye /> Ver
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>

      <InstanceDetailSheet
        instance={detail}
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null)
        }}
      />
    </div>
  )
}
