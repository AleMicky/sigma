import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ListChecks, RefreshCw } from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"
import { Button } from "@/shared/components/ui/button"

import {
  workflowAdminKeys,
  workflowAdminQueries,
} from "../api/workflow-admin.api"
import { PageHeader } from "../components/workflow-shared"
import { TasksFilterBar } from "../components/TasksFilterBar"
import { TasksSummaryCards } from "../components/TasksSummaryCards"
import { TasksTab } from "../components/TasksTab"

/** Tareas de usuario abiertas, enfocadas en seguimiento administrativo. */
export function TareasFlowablePage() {
  const queryClient = useQueryClient()
  const [processKey, setProcessKey] = useState("")
  const [search, setSearch] = useState("")
  const definitionsQuery = useQuery(workflowAdminQueries.definitions())

  function clearFilters() {
    setProcessKey("")
    setSearch("")
  }

  return (
    <PageShell layout="scroll" className="gap-3">
      <div className="shrink-0">
        <PageHeader
          compact
          title="Tareas activas"
          description="Revisá las tareas pendientes del motor: responsable, trámite y antigüedad. Filtrá por proceso y buscá en la página cargada."
          icon={ListChecks}
          action={
            <Button
              size="sm"
              variant="outline"
              disabled={definitionsQuery.isFetching}
              onClick={() => void queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })}
            >
              <RefreshCw className={definitionsQuery.isFetching ? "animate-spin" : undefined} />
              Actualizar
            </Button>
          }
        />
      </div>

      <TasksFilterBar
        definitions={definitionsQuery.data ?? []}
        processKey={processKey}
        onProcessKeyChange={setProcessKey}
        search={search}
        onSearchChange={setSearch}
      />
      <TasksSummaryCards processKey={processKey} />
      <TasksTab
        key={`${processKey}|${search}`}
        processKey={processKey}
        search={search}
        definitions={definitionsQuery.data ?? []}
        onClearFilters={clearFilters}
        onClearSearch={() => setSearch("")}
      />
    </PageShell>
  )
}
