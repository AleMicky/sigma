import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import {
  OptionsCombobox,
} from "@/shared/components/options-combobox"
import { StatusBadge } from "@/shared/components/status-badge"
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
import { FilterBar, Pager, TableCard } from "./workflow-shared"
import { formatDate, INSTANCE_STATUS_OPTIONS } from "./workflow-utils"

export function InstancesTab({ processKey }: { processKey: string }) {
  const [status, setStatus] = useState<"" | "true" | "false">("")
  const [page, setPage] = useState(0)
  const query = useQuery(workflowAdminQueries.instances(processKey, status, page))

  return (
    <div className="space-y-3">
      <FilterBar label="Estado">
        <label htmlFor="wf-instance-status" className="sr-only">
          Estado de instancia
        </label>
        <OptionsCombobox
          id="wf-instance-status"
          ariaLabel="Estado de instancia"
          className="w-48"
          options={INSTANCE_STATUS_OPTIONS}
          value={status}
          onValueChange={(next) => {
            setStatus(next as "" | "true" | "false")
            setPage(0)
          }}
          placeholder="Todas"
          size="sm"
          showClear
        />
      </FilterBar>

      {query.isLoading ? (
        <ListSkeleton />
      ) : query.isError ? (
        <FlowableErrorPanel onRetry={() => void query.refetch()} />
      ) : !query.data || query.data.items.length === 0 ? (
        <TableCard>
          <EmptyState
            title="Sin instancias"
            description="No hay instancias que coincidan con los filtros seleccionados."
          />
        </TableCard>
      ) : (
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
                <TableHead>Proceso</TableHead>
                <TableHead>Clave de negocio</TableHead>
                <TableHead>Inicio</TableHead>
                <TableHead>Fin</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((i) => (
                <TableRow key={i.id} className="transition-colors hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">
                    {i.processDefinitionKey ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium">{i.businessKey ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(i.startTime)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(i.endTime)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      variant={
                        i.status === "ACTIVA"
                          ? "info"
                          : i.status === "FINALIZADA"
                            ? "success"
                            : "danger"
                      }
                    >
                      {i.status}
                    </StatusBadge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </div>
  )
}
