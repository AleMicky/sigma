import { useQuery } from "@tanstack/react-query"
import { ClipboardList, GitBranch } from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"

import { workflowAdminQueries } from "../api/workflow-admin.api"
import { RegistroTab } from "../components/RegistroTab"
import { PageHeader } from "../components/workflow-shared"

/** Catálogo de códigos de negocio asociados a procesos BPMN. */
export function RegistroFlowablePage() {
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Registro de workflows"
        description="Asocia códigos de negocio y módulos con procesos BPMN desplegados."
        icon={ClipboardList}
      />
      <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
        <GitBranch className="size-3.5 shrink-0 text-primary" />
        Los procesos listados arriba son los disponibles para asociar en cada registro.
      </div>
      <RegistroTab definitions={query.data ?? []} />
    </PageShell>
  )
}
