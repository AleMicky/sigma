import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { FileCode2, ListChecks, PauseCircle, PlayCircle, Upload } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { PageShell } from "@/shared/components/page-shell"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { Input } from "@/shared/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table"
import { Textarea } from "@/shared/components/ui/textarea"

import { DefinitionTasksDialog } from "../components/DefinitionTasksDialog"
import {
  useDeployBpmn,
  useDeleteWorkflowRegistro,
  useSaveWorkflowRegistro,
  useToggleDefinition,
  workflowAdminQueries,
  workflowRegistroQueries,
  type WorkflowDefinition,
  type WorkflowRegistro,
} from "../api/workflow-admin.api"

const MAX_FILE_BYTES = 1_000_000

function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("es-BO", { timeZone: "America/La_Paz" })
}

function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function DefinicionesFlowablePage() {
  const [editor, setEditor] = useState<{
    definition: WorkflowDefinition | null
  } | null>(null)
  const [tasksOf, setTasksOf] = useState<WorkflowDefinition | null>(null)
  const query = useQuery(workflowAdminQueries.definitions())

  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Definiciones de proceso"
        description="Versiones BPMN desplegadas. Edita el XML (aprobadores, acciones, campos) y despliega una nueva versión."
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
        onEdit={(definition) => setEditor({ definition })}
        onTasks={setTasksOf}
      />
      {tasksOf && (
        <DefinitionTasksDialog definition={tasksOf} onClose={() => setTasksOf(null)} />
      )}
      {editor && (
        <BpmnEditorDialog definition={editor.definition} onClose={() => setEditor(null)} />
      )}
    </PageShell>
  )
}

export function InstanciasFlowablePage() {
  const [processKey, setProcessKey] = useState("")
  const query = useQuery(workflowAdminQueries.definitions())
  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Instancias de proceso"
        description="Seguimiento de instancias en curso, finalizadas y canceladas."
      />
      <KeyFilter value={processKey} onChange={setProcessKey} definitions={query.data ?? []} />
      <InstancesTab processKey={processKey} />
    </PageShell>
  )
}

export function TareasFlowablePage() {
  const [processKey, setProcessKey] = useState("")
  const query = useQuery(workflowAdminQueries.definitions())
  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Tareas activas"
        description="Tareas de usuario abiertas actualmente en el motor."
      />
      <KeyFilter value={processKey} onChange={setProcessKey} definitions={query.data ?? []} />
      <TasksTab processKey={processKey} />
    </PageShell>
  )
}

export function RegistroFlowablePage() {
  const query = useQuery(workflowAdminQueries.definitions())
  return (
    <PageShell layout="scroll" className="gap-4">
      <PageHeader
        title="Registro de workflows"
        description="Asocia códigos de negocio y módulos con procesos BPMN desplegados."
      />
      <RegistroTab definitions={query.data ?? []} />
    </PageShell>
  )
}

function KeyFilter({
  value,
  onChange,
  definitions,
}: {
  value: string
  onChange: (value: string) => void
  definitions: WorkflowDefinition[]
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <label htmlFor="wf-process-key" className="text-sm text-muted-foreground">
        Proceso
      </label>
      <select
        id="wf-process-key"
        className="h-8 rounded-lg border bg-background px-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Todos</option>
        {definitions.map((d) => (
          <option key={d.key} value={d.key}>
            {d.name || d.key}
          </option>
        ))}
      </select>
    </div>
  )
}

function DefinitionsTab({
  loading,
  error,
  definitions,
  onEdit,
  onTasks,
}: {
  loading: boolean
  error: boolean
  definitions: WorkflowDefinition[]
  onEdit: (definition: WorkflowDefinition) => void
  onTasks: (definition: WorkflowDefinition) => void
}) {
  const toggle = useToggleDefinition()

  if (loading) return <ListSkeleton />
  if (error) {
    return (
      <EmptyState
        title="No se pudo consultar Flowable"
        description="Verifica que el motor de workflows esté disponible."
      />
    )
  }
  if (definitions.length === 0) {
    return <EmptyState title="Sin definiciones de proceso" />
  }

  return (
    <Table>
      <TableHeader>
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
        {definitions.map((d) => (
          <TableRow key={d.id}>
            <TableCell className="font-medium">{d.name || d.key}</TableCell>
            <TableCell className="font-mono text-xs">{d.key}</TableCell>
            <TableCell>v{d.version}</TableCell>
            <TableCell className="text-xs">{d.resource ?? "—"}</TableCell>
            <TableCell>
              <StatusBadge variant={d.suspended ? "warning" : "success"}>
                {d.suspended ? "Suspendido" : "Activo"}
              </StatusBadge>
            </TableCell>
            <TableCell className="space-x-1 text-right">
              <Button size="sm" variant="outline" onClick={() => onTasks(d)}>
                <ListChecks /> Tareas
              </Button>
              <Button size="sm" variant="outline" onClick={() => onEdit(d)}>
                <FileCode2 /> BPMN
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate({ id: d.id, suspend: !d.suspended })}
              >
                {d.suspended ? <PlayCircle /> : <PauseCircle />}
                {d.suspended ? "Activar" : "Suspender"}
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Pager({
  page,
  total,
  size,
  onChange,
}: {
  page: number
  total: number
  size: number
  onChange: (page: number) => void
}) {
  const pages = Math.max(Math.ceil(total / size), 1)
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-sm">
      <span className="text-muted-foreground">
        {total} registros · Página {page + 1} de {pages}
      </span>
      <Button size="sm" variant="outline" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>
        Siguiente
      </Button>
    </div>
  )
}

function InstancesTab({ processKey }: { processKey: string }) {
  const [status, setStatus] = useState<"" | "true" | "false">("")
  const [page, setPage] = useState(0)
  const query = useQuery(workflowAdminQueries.instances(processKey, status, page))

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <label htmlFor="wf-instance-status" className="text-sm text-muted-foreground">
          Estado
        </label>
        <select
          id="wf-instance-status"
          className="h-8 rounded-lg border bg-background px-2 text-sm"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as "" | "true" | "false")
            setPage(0)
          }}
        >
          <option value="">Todas</option>
          <option value="false">En curso</option>
          <option value="true">Finalizadas</option>
        </select>
      </div>

      {query.isLoading ? (
        <ListSkeleton />
      ) : !query.data || query.data.items.length === 0 ? (
        <EmptyState title="Sin instancias" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proceso</TableHead>
                <TableHead>Clave de negocio</TableHead>
                <TableHead>Inicio</TableHead>
                <TableHead>Fin</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-mono text-xs">
                    {i.processDefinitionKey ?? "—"}
                  </TableCell>
                  <TableCell>{i.businessKey ?? "—"}</TableCell>
                  <TableCell>{formatDate(i.startTime)}</TableCell>
                  <TableCell>{formatDate(i.endTime)}</TableCell>
                  <TableCell>
                    <StatusBadge
                      variant={
                        i.status === "ACTIVA"
                          ? "info"
                          : i.status === "FINALIZADA"
                            ? "success"
                            : "danger"
                      }
                    >
                      {i.status}
                    </StatusBadge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={page} total={query.data.total} size={query.data.size} onChange={setPage} />
        </>
      )}
    </div>
  )
}

function TasksTab({ processKey }: { processKey: string }) {
  const [page, setPage] = useState(0)
  const query = useQuery(workflowAdminQueries.tasks(processKey, page))

  if (query.isLoading) return <ListSkeleton />
  if (!query.data || query.data.items.length === 0) {
    return <EmptyState title="Sin tareas activas" />
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tarea</TableHead>
            <TableHead>Paso</TableHead>
            <TableHead>Asignado</TableHead>
            <TableHead>Instancia</TableHead>
            <TableHead>Creada</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.data.items.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="font-medium">{t.name ?? "—"}</TableCell>
              <TableCell className="font-mono text-xs">{t.taskDefinitionKey ?? "—"}</TableCell>
              <TableCell className="text-xs">{t.assignee ?? "Sin asignar"}</TableCell>
              <TableCell className="font-mono text-xs">{t.processInstanceId ?? "—"}</TableCell>
              <TableCell>{formatDate(t.createTime)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} total={query.data.total} size={query.data.size} onChange={setPage} />
    </>
  )
}

function BpmnEditorDialog({
  definition,
  onClose,
}: {
  definition: WorkflowDefinition | null
  onClose: () => void
}) {
  const bpmnQuery = useQuery(workflowAdminQueries.bpmn(definition?.id))
  const deploy = useDeployBpmn()
  const fileRef = useRef<HTMLInputElement>(null)
  const [draftXml, setDraftXml] = useState<string | null>(null)
  const [draftName, setDraftName] = useState<string | null>(null)

  const xml = draftXml ?? bpmnQuery.data?.xml ?? ""
  const resourceName =
    draftName ??
    bpmnQuery.data?.resourceName ??
    (definition ? `${definition.key}.bpmn20.xml` : "")

  async function handleFile(file?: File) {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      toast.error("El archivo supera 1 MB")
      return
    }
    setDraftXml(await file.text())
    setDraftName(file.name)
  }

  function handleDeploy() {
    deploy.mutate({ resourceName, xml }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {definition
              ? `BPMN · ${definition.name || definition.key} (v${definition.version})`
              : "Desplegar nuevo BPMN"}
          </DialogTitle>
          <DialogDescription>
            Al desplegar se crea una nueva versión; las instancias en curso
            conservan la versión con la que iniciaron.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Nombre del recurso"
            className="max-w-xs"
            placeholder="miProceso.bpmn20.xml"
            value={resourceName}
            onChange={(event) => setDraftName(event.target.value)}
          />
          <input
            ref={fileRef}
            type="file"
            accept=".bpmn,.xml"
            className="hidden"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload /> Cargar archivo
          </Button>
        </div>

        {definition && bpmnQuery.isLoading ? (
          <ListSkeleton />
        ) : (
          <Textarea
            aria-label="XML BPMN"
            className="h-[50vh] font-mono text-xs"
            spellCheck={false}
            value={xml}
            onChange={(event) => setDraftXml(event.target.value)}
          />
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={deploy.isPending || !xml.trim() || !resourceName.trim()}
            onClick={handleDeploy}
          >
            {deploy.isPending ? "Desplegando…" : "Desplegar nueva versión"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RegistroTab({ definitions }: { definitions: WorkflowDefinition[] }) {
  const query = useQuery(workflowRegistroQueries.list())
  const remove = useDeleteWorkflowRegistro()
  const [editing, setEditing] = useState<WorkflowRegistro | "new" | null>(null)
  const items = query.data?.content ?? []

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>Nuevo registro</Button>
      </div>
      {query.isLoading ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="Sin workflows registrados" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Módulo</TableHead>
              <TableHead>Proceso (key)</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="font-mono text-xs">{w.codigo}</TableCell>
                <TableCell className="font-medium">{w.nombre}</TableCell>
                <TableCell>{w.modulo}</TableCell>
                <TableCell className="font-mono text-xs">{w.processDefinitionKey}</TableCell>
                <TableCell className="space-x-1 text-right">
                  <Button size="sm" variant="outline" onClick={() => setEditing(w)}>
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`¿Eliminar el registro ${w.codigo}?`)) {
                        remove.mutate(w.id)
                      }
                    }}
                  >
                    Eliminar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editing && (
        <RegistroDialog
          registro={editing === "new" ? null : editing}
          definitions={definitions}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function RegistroDialog({
  registro,
  definitions,
  onClose,
}: {
  registro: WorkflowRegistro | null
  definitions: WorkflowDefinition[]
  onClose: () => void
}) {
  const save = useSaveWorkflowRegistro()
  const [form, setForm] = useState({
    codigo: registro?.codigo ?? "",
    nombre: registro?.nombre ?? "",
    descripcion: registro?.descripcion ?? "",
    modulo: registro?.modulo ?? "",
    processDefinitionKey: registro?.processDefinitionKey ?? "",
  })
  const set = (field: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))
  const valid =
    form.codigo.trim() && form.nombre.trim() && form.modulo.trim() && form.processDefinitionKey.trim()

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{registro ? "Editar registro" : "Nuevo registro"}</DialogTitle>
          <DialogDescription>
            Asocia un código de negocio y módulo con un proceso BPMN desplegado.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Input aria-label="Código" placeholder="Código (ej. SOLICITUD_MANTENIMIENTO)" maxLength={80}
            value={form.codigo} onChange={(e) => set("codigo")(e.target.value)} />
          <Input aria-label="Nombre" placeholder="Nombre" maxLength={150}
            value={form.nombre} onChange={(e) => set("nombre")(e.target.value)} />
          <Input aria-label="Módulo" placeholder="Módulo (ej. MANTENIMIENTOS)" maxLength={80}
            value={form.modulo} onChange={(e) => set("modulo")(e.target.value)} />
          <select
            aria-label="Proceso"
            className="h-9 rounded-lg border bg-background px-2 text-sm"
            value={form.processDefinitionKey}
            onChange={(e) => set("processDefinitionKey")(e.target.value)}
          >
            <option value="">Selecciona un proceso…</option>
            {definitions.map((d) => (
              <option key={d.key} value={d.key}>
                {d.name || d.key} ({d.key})
              </option>
            ))}
            {form.processDefinitionKey &&
              !definitions.some((d) => d.key === form.processDefinitionKey) && (
                <option value={form.processDefinitionKey}>{form.processDefinitionKey}</option>
              )}
          </select>
          <Textarea aria-label="Descripción" placeholder="Descripción (opcional)" maxLength={500}
            value={form.descripcion} onChange={(e) => set("descripcion")(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            disabled={save.isPending || !valid}
            onClick={() =>
              save.mutate(
                { id: registro?.id, payload: { ...form, descripcion: form.descripcion.trim() || null } },
                { onSuccess: onClose },
              )
            }
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
