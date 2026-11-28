import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Plus, Trash2 } from "lucide-react"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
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
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useUpdateTaskConfig,
  workflowTaskConfigQueries,
  type TaskConfig,
  type TaskFieldConfig,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"

const FIELD_TYPES = ["string", "long", "double", "boolean", "date", "enum"]
const SUGGESTED_PROPERTIES = ["plantillaCorreo", "asuntoCorreo", "destinatarios"]

const emptyField = (): TaskFieldConfig => ({
  id: "",
  name: "",
  type: "string",
  required: false,
  writable: true,
  component: null,
  source: null,
  url: null,
  valueField: null,
  params: null,
})

export function DefinitionTasksDialog({
  definition,
  onClose,
}: {
  definition: WorkflowDefinition
  onClose: () => void
}) {
  const query = useQuery(workflowTaskConfigQueries.list(definition.id))
  const [editing, setEditing] = useState<TaskConfig | null>(null)
  const tasks = query.data ?? []

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            Tareas · {definition.name || definition.key} (v{definition.version})
          </DialogTitle>
          <DialogDescription>
            Edita nombre, asignación, campos y propiedades de cada tarea. Al guardar se
            despliega una nueva versión del proceso.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <ListSkeleton />
        ) : tasks.length === 0 ? (
          <EmptyState title="Este proceso no tiene tareas de usuario" />
        ) : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
            {tasks.map((task) => (
              <li
                key={task.taskKey}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{task.name || task.taskKey}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-mono">{task.taskKey}</span> ·{" "}
                    {task.fields.length} campos · {task.properties.length} propiedades ·
                    Asignado: {task.assignee ?? "—"}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(task)}>
                  Editar
                </Button>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>

        {editing && (
          <TaskEditorDialog
            definition={definition}
            task={editing}
            onClose={() => setEditing(null)}
            onSaved={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function TaskEditorDialog({
  definition,
  task,
  onClose,
  onSaved,
}: {
  definition: WorkflowDefinition
  task: TaskConfig
  onClose: () => void
  onSaved: () => void
}) {
  const update = useUpdateTaskConfig()
  const [draft, setDraft] = useState<TaskConfig>(task)

  const setField = (index: number, patch: Partial<TaskFieldConfig>) =>
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }))

  const valid =
    draft.name.trim() &&
    draft.fields.every((f) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(f.id)) &&
    draft.properties.every((p) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(p.name))

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Editar tarea · {task.taskKey}</DialogTitle>
          <DialogDescription>
            Los campos aparecen en el formulario de la tarea; las propiedades
            (p. ej. plantilla de correo) quedan guardadas en el BPMN.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-2 sm:grid-cols-3">
            <Input aria-label="Nombre de la tarea" placeholder="Nombre" value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Input aria-label="Asignado" placeholder="Asignado (ej. ${empleadoId})"
              value={draft.assignee ?? ""}
              onChange={(e) => setDraft({ ...draft, assignee: e.target.value || null })} />
            <Input aria-label="Grupos candidatos" placeholder="Grupos (separados por coma)"
              value={draft.candidateGroups ?? ""}
              onChange={(e) => setDraft({ ...draft, candidateGroups: e.target.value || null })} />
          </div>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Campos / variables</h3>
              <Button size="sm" variant="outline"
                onClick={() => setDraft({ ...draft, fields: [...draft.fields, emptyField()] })}>
                <Plus /> Campo
              </Button>
            </div>
            {draft.fields.length === 0 && (
              <p className="text-xs text-muted-foreground">Sin campos.</p>
            )}
            {draft.fields.map((f, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-2">
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_8rem_auto]">
                  <Input aria-label="Id del campo" placeholder="id (variable)" value={f.id}
                    onChange={(e) => setField(i, { id: e.target.value })} />
                  <Input aria-label="Etiqueta" placeholder="Etiqueta" value={f.name ?? ""}
                    onChange={(e) => setField(i, { name: e.target.value })} />
                  <select aria-label="Tipo" className="h-8 rounded-lg border bg-background px-2 text-sm"
                    value={f.type} onChange={(e) => setField(i, { type: e.target.value })}>
                    {FIELD_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <Button size="icon" variant="outline" aria-label="Quitar campo"
                    onClick={() => setDraft({ ...draft, fields: draft.fields.filter((_, k) => k !== i) })}>
                    <Trash2 />
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={f.required}
                      onChange={(e) => setField(i, { required: e.target.checked })} />
                    Obligatorio
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={f.writable}
                      onChange={(e) => setField(i, { writable: e.target.checked })} />
                    Editable
                  </label>
                </div>
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">
                    Avanzado (selector con datos de API)
                  </summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <Input aria-label="Componente" placeholder="component" value={f.component ?? ""}
                      onChange={(e) => setField(i, { component: e.target.value || null })} />
                    <Input aria-label="Fuente" placeholder="source" value={f.source ?? ""}
                      onChange={(e) => setField(i, { source: e.target.value || null })} />
                    <Input aria-label="URL" placeholder="url" value={f.url ?? ""}
                      onChange={(e) => setField(i, { url: e.target.value || null })} />
                    <Input aria-label="Campo valor" placeholder="valueField" value={f.valueField ?? ""}
                      onChange={(e) => setField(i, { valueField: e.target.value || null })} />
                    <Input aria-label="Parámetros" placeholder="params (clave=valor;…)" value={f.params ?? ""}
                      onChange={(e) => setField(i, { params: e.target.value || null })} />
                  </div>
                </details>
              </div>
            ))}
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Propiedades (plantilla de correo, etc.)</h3>
              <Button size="sm" variant="outline"
                onClick={() => setDraft({
                  ...draft,
                  properties: [...draft.properties, { name: SUGGESTED_PROPERTIES[0], value: "" }],
                })}>
                <Plus /> Propiedad
              </Button>
            </div>
            {draft.properties.map((p, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[12rem_1fr_auto]">
                <Input aria-label="Nombre de propiedad" list="wf-prop-names" value={p.name}
                  onChange={(e) => setDraft({
                    ...draft,
                    properties: draft.properties.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)),
                  })} />
                <Textarea aria-label="Valor de propiedad" className="min-h-9" value={p.value ?? ""}
                  onChange={(e) => setDraft({
                    ...draft,
                    properties: draft.properties.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)),
                  })} />
                <Button size="icon" variant="outline" aria-label="Quitar propiedad"
                  onClick={() => setDraft({ ...draft, properties: draft.properties.filter((_, k) => k !== i) })}>
                  <Trash2 />
                </Button>
              </div>
            ))}
            <datalist id="wf-prop-names">
              {SUGGESTED_PROPERTIES.map((n) => <option key={n} value={n} />)}
            </datalist>
          </section>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            disabled={update.isPending || !valid}
            onClick={() =>
              update.mutate(
                { definitionId: definition.id, task: draft },
                { onSuccess: onSaved },
              )
            }
          >
            {update.isPending ? "Guardando…" : "Guardar y desplegar versión"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
