import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"

import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog"
import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { RowActions } from "@/shared/components/row-actions"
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
  useDeleteWorkflowRegistro,
  workflowRegistroQueries,
  type WorkflowDefinition,
  type WorkflowRegistro,
} from "../api/workflow-admin.api"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { RegistroDialog } from "./RegistroDialog"
import { TableCard } from "./workflow-shared"

export function RegistroTab({ definitions }: { definitions: WorkflowDefinition[] }) {
  const query = useQuery(workflowRegistroQueries.list())
  const remove = useDeleteWorkflowRegistro()
  const [editing, setEditing] = useState<WorkflowRegistro | "new" | null>(null)
  const [pendingDelete, setPendingDelete] = useState<WorkflowRegistro | null>(null)
  const items = query.data?.content ?? []

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus /> Nuevo registro
        </Button>
      </div>

      {query.isLoading ? (
        <ListSkeleton />
      ) : query.isError ? (
        <FlowableErrorPanel onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <TableCard>
          <EmptyState
            title="Sin workflows registrados"
            description="Asocia un código de negocio con un proceso BPMN desplegado."
          />
        </TableCard>
      ) : (
        <TableCard>
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Módulo</TableHead>
                <TableHead>Proceso (key)</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((w) => (
                <TableRow key={w.id} className="group transition-colors hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{w.codigo}</TableCell>
                  <TableCell className="font-medium">{w.nombre}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{w.modulo}</TableCell>
                  <TableCell className="font-mono text-xs">{w.processDefinitionKey}</TableCell>
                  <TableCell className="text-right">
                    <RowActions
                      className="justify-end"
                      editLabel={`Editar ${w.codigo}`}
                      deleteLabel={`Eliminar ${w.codigo}`}
                      deleteDisabled={remove.isPending}
                      onEdit={() => setEditing(w)}
                      onDelete={() => setPendingDelete(w)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}

      {editing && (
        <RegistroDialog
          registro={editing === "new" ? null : editing}
          definitions={definitions}
          onClose={() => setEditing(null)}
        />
      )}
      {pendingDelete && (
        <ConfirmDeleteDialog
          open
          onOpenChange={(open) => {
            if (!open) setPendingDelete(null)
          }}
          title="Eliminar registro de workflow"
          description={`¿Eliminar el registro "${pendingDelete.codigo}"? Esta acción no se puede deshacer.`}
          isPending={remove.isPending}
          onConfirm={() => {
            remove.mutate(pendingDelete.id, { onSuccess: () => setPendingDelete(null) })
          }}
        />
      )}
    </div>
  )
}
