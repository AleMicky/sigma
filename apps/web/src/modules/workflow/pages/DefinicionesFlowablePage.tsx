import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Layers3, RefreshCw, Upload } from "lucide-react"

import { routes } from "@/app/config/routes"
import { PageShell } from "@/shared/components/page-shell"
import { Button } from "@/shared/components/ui/button"

import {
  workflowAdminQueries,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import { BpmnEditorDialog } from "../components/BpmnEditorDialog"
import { DefinitionsGuideCard } from "../components/DefinitionsGuideCard"
import { DefinitionsTab } from "../components/DefinitionsTab"
import { PageHeader } from "../components/workflow-shared"

type EditorState = { definition: WorkflowDefinition | null } | null

/** Definiciones BPMN: configuración asistida y publicación de nuevas versiones. */
export function DefinicionesFlowablePage() {
  const navigate = useNavigate()
  const [editor, setEditor] = useState<EditorState>(null)
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Definiciones de proceso"
        description="Configura tareas y condiciones por proceso o publica una nueva versión del BPMN cuando lo modifiques."
        icon={Layers3}
        action={
          <>
            <Button
              variant="outline"
              aria-label="Actualizar definiciones"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              <RefreshCw className={query.isFetching ? "animate-spin" : undefined} />
              Actualizar
            </Button>
            <Button onClick={() => setEditor({ definition: null })}>
              <Upload /> Desplegar BPMN
            </Button>
          </>
        }
      />
      <DefinitionsGuideCard />
      <DefinitionsTab
        loading={query.isLoading}
        error={query.isError}
        definitions={query.data ?? []}
        onRetry={() => void query.refetch()}
        onEdit={(definition) => setEditor({ definition })}
        onConfigure={(definition) =>
          void navigate({ to: routes.flowable.configurar(definition.id), replace: true })
        }
      />
      {editor && (
        <BpmnEditorDialog definition={editor.definition} onClose={() => setEditor(null)} />
      )}
    </PageShell>
  )
}
