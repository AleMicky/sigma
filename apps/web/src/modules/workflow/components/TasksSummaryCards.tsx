import { useQuery } from "@tanstack/react-query"
import { ListChecks, UserRoundX } from "lucide-react"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { countUnassignedOnPage } from "../lib/tasks.utils"
import { StatCard } from "./workflow-shared"

/** Contexto rápido: total global del servicio y sin asignar en la primera página. */
export function TasksSummaryCards({ processKey }: { processKey: string }) {
  const countQuery = useQuery(workflowAdminQueries.tasksCount(processKey))
  const pageQuery = useQuery(workflowAdminQueries.tasks(processKey, 0))
  const unassigned = pageQuery.data ? countUnassignedOnPage(pageQuery.data.items) : null

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <StatCard
        label="Tareas activas"
        value={countQuery.data ? countQuery.data.total : countQuery.isError ? "—" : "…"}
        icon={ListChecks}
      />
      <StatCard
        label="Sin asignar (primeras 20)"
        value={unassigned ?? (pageQuery.isError ? "—" : "…")}
        icon={UserRoundX}
        tone="warning"
      />
    </div>
  )
}
