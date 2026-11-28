import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Activity,
  ClipboardList,
  GitBranch,
  Layers3,
  ListChecks,
  Upload,
} from "lucide-react"

import { PageShell } from "@/shared/components/page-shell"
import { Button } from "@/shared/components/ui/button"

import {
  workflowAdminQueries,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import { BpmnEditorDialog } from "../components/BpmnEditorDialog"
import { DefinitionFlowsDialog } from "../components/DefinitionFlowsDialog"
import { DefinitionTasksDialog } from "../components/DefinitionTasksDialog"
import { DefinitionsTab } from "../components/DefinitionsTab"
import { InstancesTab } from "../components/InstancesTab"
import { RegistroTab } from "../components/RegistroTab"
import { TasksTab } from "../components/TasksTab"
import { KeyFilter, PageHeader } from "../components/workflow-shared"

type EditorState = { definition: WorkflowDefinition | null } | null

/** Definiciones BPMN: asistente de tareas/condiciones y editor XML. */
export function DefinicionesFlowablePage() {
  const [editor, setEditor] = useState<EditorState>(null)
  const [tasksOf, setTasksOf] = useState<WorkflowDefinition | null>(null)
  const [flowsOf, setFlowsOf] = useState<WorkflowDefinition | null>(null)
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Definiciones de proceso"
        description="Configura tareas y condiciones con el asistente, o edita el BPMN directamente. Cada cambio publica una nueva versión."
        icon={Layers3}
        action={
          <Button onClick={() => setEditor({ definition: null })}>
            <Upload /> Desplegar BPMN
          </Button>
        }
      />
      <DefinitionsTab
        loading={query.isLoading}
        error={query.isError}
        definitions={query.data ?? []}
        onRetry={() => void query.refetch()}
        onEdit={(definition) => setEditor({ definition })}
        onTasks={setTasksOf}
        onFlows={setFlowsOf}
      />
      {tasksOf && (
        <DefinitionTasksDialog definition={tasksOf} onClose={() => setTasksOf(null)} />
      )}
      {flowsOf && (
        <DefinitionFlowsDialog definition={flowsOf} onClose={() => setFlowsOf(null)} />
      )}
      {editor && (
        <BpmnEditorDialog definition={editor.definition} onClose={() => setEditor(null)} />
      )}
    </PageShell>
  )
}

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
