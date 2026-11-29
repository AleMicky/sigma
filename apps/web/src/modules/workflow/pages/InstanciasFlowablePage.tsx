import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Activity, RefreshCw } from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"
import { Button } from "@/shared/components/ui/button"

import {
  workflowAdminKeys,
  workflowAdminQueries,
} from "../api/workflow-admin.api"
import { InstancesFilterBar } from "../components/InstancesFilterBar"
import { InstancesSummaryCards } from "../components/InstancesSummaryCards"
import { InstancesTab } from "../components/InstancesTab"
import { PageHeader } from "../components/workflow-shared"
import type { InstanceStatusFilter } from "../lib/instances.utils"

/** Seguimiento de instancias del motor Flowable, orientado a revisión administrativa. */
export function InstanciasFlowablePage() {
  const queryClient = useQueryClient()
  const [processKey, setProcessKey] = useState("")
  const [status, setStatus] = useState<InstanceStatusFilter>("")
  const definitionsQuery = useQuery(workflowAdminQueries.definitions())

  function clearFilters() {
    setProcessKey("")
    setStatus("")
  }

  return (
    <PageShell layout="scroll" className="gap-3">
      <div className="shrink-0">
        <PageHeader
          compact
          title="Instancias de proceso"
          description="Consultá el avance de cada trámite, quién lo inició y cuándo finalizó. Filtrá por proceso y estado para enfocar la revisión."
          icon={Activity}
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

      <InstancesFilterBar
        definitions={definitionsQuery.data ?? []}
        processKey={processKey}
        onProcessKeyChange={setProcessKey}
        status={status}
        onStatusChange={setStatus}
      />
      <InstancesSummaryCards processKey={processKey} />
      <InstancesTab
        key={`${processKey}|${status}`}
        processKey={processKey}
        status={status}
        onClearFilters={clearFilters}
      />
    </PageShell>
  )
}
