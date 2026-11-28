import { useMemo, useState } from "react"
import {
  Activity,
  FileCode2,
  PauseCircle,
  PlayCircle,
  Layers3,
  RotateCcw,
  SlidersHorizontal,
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
import {
  filterDefinitions,
  type DefinitionStatusFilter,
} from "../lib/definition-version.utils"
import { DefinitionsToolbar } from "./DefinitionsToolbar"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { StatCard, TableCard } from "./workflow-shared"

export function DefinitionsTab({
  loading,
  error,
  definitions,
  onRetry,
  onEdit,
  onConfigure,
}: {
  loading: boolean
  error: boolean
  definitions: WorkflowDefinition[]
  onRetry: () => void
  onEdit: (definition: WorkflowDefinition) => void
  onConfigure: (definition: WorkflowDefinition) => void
}) {
  const toggle = useToggleDefinition()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<DefinitionStatusFilter>("all")

  const visible = useMemo(
    () => filterDefinitions(definitions, search, status),
    [definitions, search, status],
  )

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

  const activas = definitions.filter((definition) => !definition.suspended).length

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

      <DefinitionsToolbar
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        visible={visible.length}
        total={definitions.length}
      />

      {visible.length === 0 ? (
        <TableCard>
          <EmptyState
            title="Sin resultados con estos filtros"
            description="Prueba con otro texto o cambia el estado seleccionado."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch("")
                  setStatus("all")
                }}
              >
                <RotateCcw /> Limpiar filtros
              </Button>
            }
          />
        </TableCard>
      ) : (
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
              {visible.map((definition) => (
                <TableRow key={definition.id} className="transition-colors hover:bg-muted/30">
                  <TableCell>
                    <p className="font-medium">{definition.name || definition.key}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Proceso desplegado</p>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{definition.key}</TableCell>
                  <TableCell>
                    <StatusBadge variant="indigo" dot={false}>
                      v{definition.version}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-xs text-muted-foreground">
                    {definition.resource ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge variant={definition.suspended ? "warning" : "success"}>
                      {definition.suspended ? "Suspendido" : "Activo"}
                    </StatusBadge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Button size="sm" onClick={() => onConfigure(definition)}>
                        <SlidersHorizontal /> Configurar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Publicar nueva versión de ${definition.name || definition.key}`}
                        title="Editar BPMN y publicar una nueva versión"
                        onClick={() => onEdit(definition)}
                      >
                        <FileCode2 /> Nueva versión
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={
                          definition.suspended
                            ? `Activar ${definition.name || definition.key}`
                            : `Suspender ${definition.name || definition.key}`
                        }
                        disabled={toggle.isPending}
                        onClick={() =>
                          toggle.mutate({ id: definition.id, suspend: !definition.suspended })
                        }
                      >
                        {definition.suspended ? <PlayCircle /> : <PauseCircle />}
                        {definition.suspended ? "Activar" : "Suspender"}
                      </Button>
                    </div>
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
