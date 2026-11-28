import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Activity } from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { InstancesTab } from "../components/InstancesTab"
import { KeyFilter, PageHeader } from "../components/workflow-shared"

/** Seguimiento de instancias del motor Flowable. */
export function InstanciasFlowablePage() {
  const [processKey, setProcessKey] = useState("")
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Instancias de proceso"
        description="Seguimiento de instancias en curso, finalizadas y canceladas."
        icon={Activity}
      />
      <KeyFilter value={processKey} onChange={setProcessKey} definitions={query.data ?? []} />
      <InstancesTab processKey={processKey} />
    </PageShell>
  )
}
