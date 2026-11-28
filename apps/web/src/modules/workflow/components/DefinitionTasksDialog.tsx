import { useId, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  ClipboardList,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react"

import { FlowableErrorPanel } from "@/modules/workflow/components/FlowableErrorPanel"
import {
  ASSIGNEE_OPTIONS,
  FIELD_TYPE_OPTIONS,
  PROPERTY_OPTIONS,
  GROUP_OPTIONS,
  fieldLabel,
  friendlyAssignee,
  slugifyTaskKey,
} from "@/modules/workflow/components/workflow-config-helpers"
import { EmptyState } from "@/shared/components/empty-state"
import { FormSection } from "@/shared/components/form-section"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { Field, FieldLabel } from "@/shared/components/ui/field"
import { Input } from "@/shared/components/ui/input"
import {
  OptionsCombobox,
  type OptionsComboboxOption,
} from "@/shared/components/options-combobox"
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useCreateWorkflowTask,
  useUpdateTaskConfig,
  workflowFlowQueries,
  workflowTaskConfigQueries,
  type CreateTaskPayload,
  type TaskConfig,
  type TaskFieldConfig,
  type TaskProperty,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"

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

const hasValidId = (value: string) =>
  /^[A-Za-z_][A-Za-z0-9_]{0,59}$/.test(value)

export function DefinitionTasksDialog({
  definition,
  onClose,
}: {
  definition: WorkflowDefinition
  onClose: () => void
}) {
  const query = useQuery(workflowTaskConfigQueries.list(definition.id))
  const [editing, setEditing] = useState<TaskConfig | null>(null)
  const [creating, setCreating] = useState(false)
  const tasks = query.data ?? []

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-heading">
            Tareas del proceso · {definition.name || definition.key} (v
            {definition.version})
          </DialogTitle>
          <DialogDescription>
            Configura quién atiende cada paso y qué datos se le piden. Los cambios crean
            una nueva versión.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <ListSkeleton />
        ) : query.isError ? (
          <FlowableErrorPanel
            title="No se pudieron leer las tareas"
            onRetry={() => void query.refetch()}
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="Este proceso no tiene tareas de usuario"
            description="Puedes crear una tarea nueva e insertarla en el flujo."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus /> Crear primera tarea
              </Button>
            }
          />
        ) : (
          <ul className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
            {tasks.map((task) => (
              <li
                key={task.taskKey}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{task.name || task.taskKey}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {friendlyAssignee(task.assignee)} · {task.fields.length} campos ·{" "}
                    {task.properties.length} opciones
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge variant="info" dot={false} className="font-mono">
                    {task.taskKey}
                  </StatusBadge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(task)}
                    aria-label={`Editar tarea ${task.name || task.taskKey}`}
                  >
                    <Pencil /> Editar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          <Button onClick={() => setCreating(true)}>
            <Plus /> Nueva tarea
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
        {creating && (
          <CreateTaskDialog
            definition={definition}
            tasks={tasks}
            onClose={() => setCreating(false)}
            onSaved={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export function TaskEditorDialog({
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

  const errors: string[] = []
  if (!draft.name.trim()) errors.push("Escribe el nombre de la tarea.")
  draft.fields.forEach((field, index) => {
    if (!hasValidId(field.id)) {
      errors.push(
        `El campo ${index + 1} necesita una variable con letras, números o '_' (máx. 60).`,
      )
    }
    if (!field.name?.trim()) errors.push(`El campo ${index + 1} necesita una etiqueta.`)
  })
  draft.properties.forEach((property, index) => {
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(property.name)) {
      errors.push(`La opción ${index + 1} tiene un nombre no válido.`)
    }
  })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl lg:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="font-heading pr-10">
            Editar tarea · {task.name || task.taskKey}
          </DialogTitle>
          <DialogDescription>
            {task.taskKey} · versión actual v{definition.version}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <FormSection
            step={1}
            icon={UserRound}
            title="Datos y asignación"
            description="Quién atiende esta tarea y cómo se muestra."
            columns={2}
          >
            <Field>
              <FieldLabel htmlFor="wf-task-name">Nombre de la tarea</FieldLabel>
              <Input
                id="wf-task-name"
                placeholder="Ej. Revisar solicitud"
                maxLength={200}
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                aria-invalid={!draft.name.trim()}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="wf-task-assignee">Asignado a</FieldLabel>
              <OptionsCombobox
                id="wf-task-assignee"
                ariaLabel="Asignado a"
                options={ASSIGNEE_OPTIONS}
                maxLength={200}
                value={draft.assignee ?? ""}
                onValueChange={(value) => setDraft({ ...draft, assignee: value || null })}
                placeholder="Sin asignar"
                showClear
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="wf-task-group">Grupo que puede atenderla</FieldLabel>
              <OptionsCombobox
                id="wf-task-group"
                ariaLabel="Grupo que puede atenderla"
                options={GROUP_OPTIONS}
                maxLength={200}
                value={draft.candidateGroups ?? ""}
                onValueChange={(value) =>
                  setDraft({ ...draft, candidateGroups: value || null })
                }
                placeholder="Sin grupo"
                showClear
              />
            </Field>
            <details className="text-xs text-muted-foreground md:col-span-2">
              <summary className="cursor-pointer">Ver valores BPMN (avanzado)</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="wf-task-assignee-raw">Asignado (expresión)</FieldLabel>
                  <Input
                    id="wf-task-assignee-raw"
                    className="font-mono text-xs"
                    maxLength={200}
                    placeholder="${empleadoId}"
                    value={draft.assignee ?? ""}
                    onChange={(event) =>
                      setDraft({ ...draft, assignee: event.target.value || null })
                    }
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="wf-task-group-raw">Grupos (separados por coma)</FieldLabel>
                  <Input
                    id="wf-task-group-raw"
                    className="font-mono text-xs"
                    maxLength={200}
                    value={draft.candidateGroups ?? ""}
                    onChange={(event) =>
                      setDraft({ ...draft, candidateGroups: event.target.value || null })
                    }
                  />
                </Field>
              </div>
            </details>
          </FormSection>

          <FormSection
            step={2}
            icon={ClipboardList}
            title="Campos del formulario"
            description="Datos que se le pedirán a quien atienda la tarea."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setDraft({ ...draft, fields: [...draft.fields, emptyField()] })
                }
              >
                <Plus /> Añadir campo
              </Button>
            }
            columns={1}
          >
            <FieldsEditor
              fields={draft.fields}
              onChange={(fields) => setDraft({ ...draft, fields })}
            />
          </FormSection>

          <FormSection
            step={3}
            icon={Sparkles}
            title="Opciones adicionales"
            description="Correo, plantillas y otras opciones de la tarea."
            columns={1}
          >
            <PropertiesEditor
              properties={draft.properties}
              onChange={(properties) => setDraft({ ...draft, properties })}
            />
          </FormSection>

          <SummaryCard draft={draft} />

          {errors.length > 0 && (
            <ul role="alert" className="space-y-1 text-xs text-destructive">
              {errors.map((error) => (
                <li key={error}>• {error}</li>
              ))}
            </ul>
          )}
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={update.isPending || errors.length > 0}
            onClick={() =>
              update.mutate(
                { definitionId: definition.id, task: draft },
                { onSuccess: onSaved },
              )
            }
          >
            {update.isPending
              ? `Guardando v${definition.version + 1}…`
              : `Guardar y crear v${definition.version + 1}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FieldsEditor({
  fields,
  onChange,
}: {
  fields: TaskFieldConfig[]
  onChange: (fields: TaskFieldConfig[]) => void
}) {
  const uid = useId()
  if (fields.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Sin campos. La tarea solo pedirá una acción.
      </p>
    )
  }
  return (
    <div className="space-y-2">
      {fields.map((field, index) => {
        const set = (patch: Partial<TaskFieldConfig>) =>
          onChange(fields.map((item, i) => (i === index ? { ...item, ...patch } : item)))
        return (
          <div key={index} className="rounded-xl border border-border/80 bg-background/40 p-3">
            <div className="grid gap-2 sm:grid-cols-2 sm:items-end lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem_auto] [&>div]:min-w-0">
              <Field>
                <FieldLabel htmlFor={`${uid}-label-${index}`}>Etiqueta</FieldLabel>
                <Input
                  id={`${uid}-label-${index}`}
                  placeholder="Ej. Comentario"
                  value={field.name ?? ""}
                  onChange={(event) => set({ name: event.target.value })}
                  aria-invalid={!field.name?.trim()}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-id-${index}`}>Variable</FieldLabel>
                <Input
                  id={`${uid}-id-${index}`}
                  className="font-mono text-xs"
                  placeholder="comentario"
                  value={field.id}
                  onChange={(event) => set({ id: event.target.value })}
                  aria-invalid={!hasValidId(field.id)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-type-${index}`}>Tipo</FieldLabel>
                <OptionsCombobox
                  id={`${uid}-type-${index}`}
                  ariaLabel={`Tipo del campo ${index + 1}`}
                  options={FIELD_TYPE_OPTIONS}
                  value={field.type}
                  onValueChange={(type) => set({ type })}
                  size="sm"
                />
              </Field>
              <Button
                size="icon"
                variant="outline"
                aria-label={`Quitar campo ${index + 1}`}
                onClick={() => onChange(fields.filter((_, i) => i !== index))}
              >
                <Trash2 />
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={field.required}
                  onChange={(event) => set({ required: event.target.checked })}
                />
                Obligatorio
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={field.writable}
                  onChange={(event) => set({ writable: event.target.checked })}
                />
                Editable por el usuario
              </label>
            </div>
            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer">Datos de apoyo (avanzado)</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={`${uid}-component-${index}`}>Componente</FieldLabel>
                  <Input
                    id={`${uid}-component-${index}`}
                    placeholder="select"
                    value={field.component ?? ""}
                    onChange={(event) => set({ component: event.target.value || null })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-source-${index}`}>Origen</FieldLabel>
                  <Input
                    id={`${uid}-source-${index}`}
                    placeholder="rest"
                    value={field.source ?? ""}
                    onChange={(event) => set({ source: event.target.value || null })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-url-${index}`}>URL del servicio</FieldLabel>
                  <Input
                    id={`${uid}-url-${index}`}
                    className="font-mono text-xs"
                    value={field.url ?? ""}
                    onChange={(event) => set({ url: event.target.value || null })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-value-${index}`}>Campo valor</FieldLabel>
                  <Input
                    id={`${uid}-value-${index}`}
                    value={field.valueField ?? ""}
                    onChange={(event) => set({ valueField: event.target.value || null })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-params-${index}`}>Parámetros</FieldLabel>
                  <Input
                    id={`${uid}-params-${index}`}
                    className="sm:col-span-2"
                    placeholder="clave=valor;…"
                    value={field.params ?? ""}
                    onChange={(event) => set({ params: event.target.value || null })}
                  />
                </Field>
              </div>
            </details>
          </div>
        )
      })}
    </div>
  )
}

function PropertiesEditor({
  properties,
  onChange,
}: {
  properties: TaskProperty[]
  onChange: (properties: TaskProperty[]) => void
}) {
  const uid = useId()
  return (
    <div className="space-y-2">
      {properties.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Sin opciones adicionales.
        </p>
      )}
      {properties.map((property, index) => (
        <div
          key={index}
          className="grid gap-2 sm:items-start md:grid-cols-[minmax(10rem,13rem)_minmax(0,1fr)_auto] [&>div]:min-w-0"
        >
          <Field>
            <FieldLabel htmlFor={`${uid}-prop-${index}`}>Opción</FieldLabel>
            <OptionsCombobox
              id={`${uid}-prop-${index}`}
              ariaLabel={`Opción ${index + 1}`}
              options={PROPERTY_OPTIONS}
              value={property.name}
              onValueChange={(name) =>
                onChange(
                  properties.map((item, i) => (i === index ? { ...item, name } : item)),
                )
              }
              size="sm"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-value-${index}`}>Valor</FieldLabel>
            <Textarea
              id={`${uid}-value-${index}`}
              className="min-h-9"
              value={property.value ?? ""}
              onChange={(event) =>
                onChange(
                  properties.map((item, i) =>
                    i === index ? { ...item, value: event.target.value } : item,
                  ),
                )
              }
            />
          </Field>
          <Button
            size="icon"
            variant="outline"
            aria-label={`Quitar opción ${index + 1}`}
            onClick={() => onChange(properties.filter((_, i) => i !== index))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          onChange([...properties, { name: PROPERTY_OPTIONS[0].value, value: "" }])
        }
      >
        <Plus /> Añadir opción
      </Button>
    </div>
  )
}

function SummaryCard({ draft }: { draft: TaskConfig }) {
  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
      <p className="text-xs font-semibold text-primary">Resumen</p>
      <p className="mt-1">
        "<strong>{draft.name || "Sin nombre"}</strong>" será atendida por{" "}
        <strong>{friendlyAssignee(draft.assignee)}</strong>
        {draft.candidateGroups ? ` (grupo: ${draft.candidateGroups})` : ""}.
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Pedirá {draft.fields.length} campo(s):{" "}
        {draft.fields.length
          ? draft.fields.map(fieldLabel).join(", ")
          : "ninguno"}
        . {draft.properties.length} opción(es) adicional(es).
      </p>
    </div>
  )
}

export function CreateTaskDialog({
  definition,
  tasks,
  initialFlowId = "",
  onClose,
  onSaved,
}: {
  definition: WorkflowDefinition
  tasks: TaskConfig[]
  initialFlowId?: string
  onClose: () => void
  onSaved: () => void
}) {
  const create = useCreateWorkflowTask()
  const flowsQuery = useQuery(workflowFlowQueries.list(definition.id))
  const flows = flowsQuery.data ?? []
  const [step, setStep] = useState(1)
  const [name, setName] = useState("")
  const [taskKey, setTaskKey] = useState("")
  const [assignee, setAssignee] = useState("${solicitanteId}")
  const [candidateGroups, setCandidateGroups] = useState("")
  const [insertAfterFlowId, setInsertAfterFlowId] = useState(initialFlowId)
  const [fields, setFields] = useState<TaskFieldConfig[]>([])
  const [properties, setProperties] = useState<TaskProperty[]>([])

  const taskOptions: OptionsComboboxOption[] = tasks.map((task) => ({
    value: task.taskKey,
    label: task.name || task.taskKey,
  }))
  const flowOptions: OptionsComboboxOption[] = flows.map((flow) => ({
    value: flow.flowId,
    label: `${flow.sourceName || flow.sourceRef} → ${flow.targetName || flow.targetRef}${flow.name ? ` (${flow.name})` : ""}`,
  }))
  const selectedFlow = flows.find((flow) => flow.flowId === insertAfterFlowId)

  const errors: string[] = []
  if (step === 1 && !name.trim()) errors.push("Escribe el nombre de la tarea.")
  if (step === 1 && !hasValidId(taskKey)) {
    errors.push("El identificador técnico solo admite letras, números y '_' (máx. 60).")
  }
  if (step === 2 && !insertAfterFlowId) errors.push("Selecciona dónde insertar la tarea.")
  if (step === 3) {
    fields.forEach((field, index) => {
      if (!hasValidId(field.id)) errors.push(`El campo ${index + 1} necesita una variable válida.`)
      if (!field.name?.trim()) errors.push(`El campo ${index + 1} necesita una etiqueta.`)
    })
  }

  const payload: CreateTaskPayload = {
    taskKey,
    name: name.trim(),
    assignee: assignee || null,
    candidateGroups: candidateGroups || null,
    fields,
    properties,
    insertAfterFlowId,
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl lg:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="font-heading">Nueva tarea · paso {step} de 3</DialogTitle>
          <DialogDescription>
            {definition.name || definition.key} · se creará la versión v
            {definition.version + 1}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {step === 1 && (
            <FormSection
              step={1}
              icon={UserRound}
              title="¿Qué hace la tarea?"
              description="Un nombre claro y quién la atiende."
              columns={2}
            >
              <Field>
                <FieldLabel htmlFor="wf-new-name">Nombre</FieldLabel>
                <Input
                  id="wf-new-name"
                  placeholder="Ej. Validar solicitud"
                  maxLength={200}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setTaskKey(slugifyTaskKey(event.target.value))
                  }}
                  aria-invalid={!name.trim()}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="wf-new-assignee">Asignado a</FieldLabel>
                <OptionsCombobox
                  id="wf-new-assignee"
                  ariaLabel="Asignado a"
                  options={ASSIGNEE_OPTIONS}
                  maxLength={200}
                  value={assignee}
                  onValueChange={setAssignee}
                  showClear
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="wf-new-group">Grupo que puede atenderla</FieldLabel>
                <OptionsCombobox
                  id="wf-new-group"
                  ariaLabel="Grupo que puede atenderla"
                  options={GROUP_OPTIONS}
                  maxLength={200}
                  value={candidateGroups}
                  onValueChange={setCandidateGroups}
                  showClear
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="wf-new-copy">Copiar campos de una tarea</FieldLabel>
                <OptionsCombobox
                  id="wf-new-copy"
                  ariaLabel="Copiar campos de una tarea"
                  options={taskOptions}
                  value=""
                  onValueChange={(taskKeySource) => {
                    const source = tasks.find((task) => task.taskKey === taskKeySource)
                    if (!source) return
                    setFields(source.fields.map((field) => ({ ...field })))
                    setProperties(source.properties.map((property) => ({ ...property })))
                    if (source.assignee) setAssignee(source.assignee)
                    if (source.candidateGroups) setCandidateGroups(source.candidateGroups)
                  }}
                  placeholder="Empezar desde cero"
                />
              </Field>
              <details className="text-xs text-muted-foreground md:col-span-2">
                <summary className="cursor-pointer">Ver identificador técnico</summary>
                <Field className="mt-2">
                  <FieldLabel htmlFor="wf-new-key">Identificador BPMN</FieldLabel>
                  <Input
                    id="wf-new-key"
                    className="font-mono text-xs"
                    maxLength={60}
                    value={taskKey}
                    onChange={(event) => setTaskKey(event.target.value)}
                    aria-invalid={!hasValidId(taskKey)}
                  />
                </Field>
              </details>
            </FormSection>
          )}

          {step === 2 && (
            <FormSection
              step={2}
              icon={ArrowRight}
              title="¿Dónde se inserta?"
              description="Se creará justo después del paso que elijas."
              columns={1}
            >
              {flowsQuery.isLoading ? (
                <ListSkeleton />
              ) : flowsQuery.isError ? (
                <FlowableErrorPanel
                  title="No se pudieron leer los pasos del proceso"
                  onRetry={() => void flowsQuery.refetch()}
                />
              ) : (
                <Field>
                  <FieldLabel htmlFor="wf-new-flow">Después de este paso</FieldLabel>
                  <OptionsCombobox
                    id="wf-new-flow"
                    ariaLabel="Paso tras el que se inserta la tarea"
                    options={flowOptions}
                    value={insertAfterFlowId}
                    onValueChange={setInsertAfterFlowId}
                    placeholder="Selecciona un paso del flujo"
                    aria-invalid={!insertAfterFlowId}
                  />
                </Field>
              )}
              {selectedFlow && (
                <p className="rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">
                  Quedará entre <strong>{selectedFlow.sourceName || selectedFlow.sourceRef}</strong>{" "}
                  y <strong>{selectedFlow.targetName || selectedFlow.targetRef}</strong>.
                </p>
              )}
            </FormSection>
          )}

          {step === 3 && (
            <>
              <FormSection
                step={3}
              icon={ClipboardList}
              title="Campos que pedirá"
              description="Opcional: puedes dejar la tarea sin campos."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFields([...fields, emptyField()])}
                >
                  <Plus /> Añadir campo
                </Button>
              }
              columns={1}
            >
                <FieldsEditor fields={fields} onChange={setFields} />
              </FormSection>

              <FormSection
                icon={Sparkles}
                title="Opciones adicionales"
                description="Correo, plantillas y otras opciones de la tarea."
                columns={1}
              >
                <PropertiesEditor properties={properties} onChange={setProperties} />
              </FormSection>
            </>
          )}

          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
            <p className="text-xs font-semibold text-primary">Resumen</p>
            <p className="mt-1">
              <strong>{name || "Sin nombre"}</strong> · {friendlyAssignee(assignee)} ·{" "}
              {fields.length} campo(s) · {properties.length} opción(es)
              {selectedFlow
                ? ` · tras ${selectedFlow.sourceName || selectedFlow.sourceRef}`
                : ""}
            </p>
          </div>

          {errors.length > 0 && (
            <ul role="alert" className="space-y-1 text-xs text-destructive">
              {errors.map((error) => (
                <li key={error}>• {error}</li>
              ))}
            </ul>
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => (step === 1 ? onClose() : setStep(step - 1))}
          >
            {step === 1 ? "Cancelar" : "Atrás"}
          </Button>
          {step < 3 ? (
            <Button disabled={errors.length > 0} onClick={() => setStep(step + 1)}>
              Siguiente
            </Button>
          ) : (
            <Button
              disabled={create.isPending || errors.length > 0}
              onClick={() =>
                create.mutate(
                  { definitionId: definition.id, payload },
                  { onSuccess: onSaved },
                )
              }
            >
              {create.isPending
                ? `Creando v${definition.version + 1}…`
                : `Crear tarea y v${definition.version + 1}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
