import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ListChecks } from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { TasksTab } from "../components/TasksTab"
import { KeyFilter, PageHeader } from "../components/workflow-shared"

/** Tareas de usuario abiertas en el motor. */
export function TareasFlowablePage() {
  const [processKey, setProcessKey] = useState("")
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Tareas activas"
        description="Tareas de usuario abiertas actualmente en el motor."
        icon={ListChecks}
      />
      <KeyFilter value={processKey} onChange={setProcessKey} definitions={query.data ?? []} />
      <TasksTab processKey={processKey} />
    </PageShell>
  )
}
