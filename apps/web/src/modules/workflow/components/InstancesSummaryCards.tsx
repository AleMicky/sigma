import { useQueries } from "@tanstack/react-query"
import { Activity, CheckCircle2, Clock3 } from "lucide-react"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { StatCard } from "./workflow-shared"

/** Totales por estado para dar contexto al listado sin depender de la página actual. */
export function InstancesSummaryCards({ processKey }: { processKey: string }) {
  const queries = useQueries({
    queries: [
      workflowAdminQueries.instancesCount(processKey, ""),
      workflowAdminQueries.instancesCount(processKey, "false"),
      workflowAdminQueries.instancesCount(processKey, "true"),
    ],
  })

  const cards = [
    { label: "Instancias", icon: Activity, tone: "default" as const },
    { label: "En curso", icon: Clock3, tone: "warning" as const },
    { label: "Cerradas", icon: CheckCircle2, tone: "success" as const },
  ]

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {cards.map((card, index) => {
        const query = queries[index]
        return (
          <StatCard
            key={card.label}
            label={card.label}
            value={query.data ? query.data.total : query.isError ? "—" : "…"}
            icon={card.icon}
            tone={card.tone}
          />
        )
      })}
    </div>
  )
}
