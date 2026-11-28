import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, GitBranch, Pencil } from "lucide-react"

import { FlowableErrorPanel } from "@/modules/workflow/components/FlowableErrorPanel"
import {
  buildCondition,
  describeCondition,
  OPERATOR_OPTIONS,
  parseCondition,
} from "@/modules/workflow/components/workflow-config-helpers"
import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { FormSection } from "@/shared/components/form-section"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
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
import { StatusBadge } from "@/shared/components/status-badge"
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useUpdateFlowCondition,
  workflowFlowQueries,
  workflowTaskConfigQueries,
  type WorkflowDefinition,
  type WorkflowFlow,
} from "../api/workflow-admin.api"

const COMMON_VARIABLES = [
  "decisionCoordinador",
  "decisionSupervisor",
  "aprobado",
  "solucionAprobada",
]

export function DefinitionFlowsDialog({
  definition,
  onClose,
}: {
  definition: WorkflowDefinition
  onClose: () => void
}) {
  const query = useQuery(workflowFlowQueries.list(definition.id))
  const tasksQuery = useQuery(workflowTaskConfigQueries.list(definition.id))
  const [editing, setEditing] = useState<WorkflowFlow | null>(null)

  const variables = useMemo(() => {
    const fromFields = (tasksQuery.data ?? []).flatMap((task) =>
      task.fields.map((field) => field.id),
    )
    const fromFlows = (query.data ?? []).flatMap((flow) => {
      const parsed = parseCondition(flow.condition)
      return parsed.variable ? [parsed.variable] : []
    })
    return Array.from(new Set([...COMMON_VARIABLES, ...fromFields, ...fromFlows]))
  }, [query.data, tasksQuery.data])

  const groups = useMemo(() => {
    const result = new Map<string, WorkflowFlow[]>()
    for (const flow of query.data ?? []) {
      const key = flow.sourceRef
      const list = result.get(key) ?? []
      list.push(flow)
      result.set(key, list)
    }
    return Array.from(result.entries())
  }, [query.data])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-heading">
            Condiciones del proceso · {definition.name || definition.key} (v
            {definition.version})
          </DialogTitle>
          <DialogDescription>
            Define cuándo avanza cada camino. Los cambios publican una nueva versión del
            proceso.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <ListSkeleton />
        ) : query.isError ? (
          <FlowableErrorPanel
            title="No se pudieron leer las transiciones"
            description="Verifica que el motor de workflows esté disponible."
            onRetry={() => void query.refetch()}
          />
        ) : groups.length === 0 ? (
          <EmptyState title="Este proceso no tiene transiciones" />
        ) : (
          <div className="max-h-[58vh] space-y-3 overflow-y-auto pr-1">
            {groups.map(([sourceRef, flows]) => (
              <section key={sourceRef} className="space-y-1.5">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <GitBranch className="size-3.5" />
                  {flows[0]?.sourceName || sourceRef}
                </h3>
                <ul className="space-y-1.5">
                  {flows.map((flow) => (
                    <li
                      key={flow.flowId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                          {flow.name || "Avanzar"}
                          <ArrowRight className="mx-1.5 inline size-3.5 text-muted-foreground" />
                          <span className="font-normal">
                            {flow.targetName || flow.targetRef}
                          </span>
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <p className="truncate text-xs text-muted-foreground">
                            {describeCondition(flow.condition)}
                          </p>
                          <StatusBadge variant={flow.condition ? "info" : "success"}>
                            {flow.condition ? "Con condición" : "Sin condición"}
                          </StatusBadge>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditing(flow)}
                        aria-label={`Editar condición ${flow.name || flow.flowId}`}
                      >
                        <Pencil /> Editar
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>

        {editing && (
          <FlowConditionDialog
            definition={definition}
            flow={editing}
            variables={variables}
            onClose={() => setEditing(null)}
            onSaved={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function FlowConditionDialog({
  definition,
  flow,
  variables,
  onClose,
  onSaved,
}: {
  definition: WorkflowDefinition
  flow: WorkflowFlow
  variables: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const update = useUpdateFlowCondition()
  const initial = parseCondition(flow.condition)
  const [mode, setMode] = useState<"guided" | "advanced">(
    initial.recognized || !flow.condition ? "guided" : "advanced",
  )
  const [name, setName] = useState(flow.name ?? "")
  const [variable, setVariable] = useState(initial.variable)
  const [operator, setOperator] = useState(initial.operator)
  const [value, setValue] = useState(initial.value)
  const [advanced, setAdvanced] = useState(flow.condition ?? "")
  const [noCondition, setNoCondition] = useState(!flow.condition)

  const condition =
    mode === "guided"
      ? noCondition
        ? null
        : buildCondition(variable, operator, value) || null
      : advanced.trim() || null
  const needsValue = !["true", "false", "empty"].includes(operator)
  const errors: string[] = []
  if (mode === "guided" && !noCondition) {
    if (!variable.trim()) errors.push("Elige la pregunta que decide el camino.")
    if (needsValue && !value.trim()) {
      errors.push("Escribe el valor que debe cumplir la pregunta.")
    }
  }

  const variableOptions: OptionsComboboxOption[] = variables.map((item) => ({
    value: item,
    label: item,
  }))

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading">Editar condición</DialogTitle>
          <DialogDescription>
            {flow.sourceName || flow.sourceRef} → {flow.targetName || flow.targetRef}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[58vh] space-y-3 overflow-y-auto pr-1">
          <FormSection
            title="La transición"
            description="Cómo se verá esta decisión en el historial del proceso."
            columns={1}
            className="border-none bg-transparent p-0 shadow-none"
          >
            <Field>
              <FieldLabel htmlFor="wf-flow-name">Nombre (opcional)</FieldLabel>
              <Input
                id="wf-flow-name"
                placeholder="Ej. Aprobar"
                maxLength={150}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          </FormSection>

          <div className="flex gap-1 rounded-lg bg-muted/60 p-1">
            <Button
              type="button"
              size="sm"
              variant={mode === "guided" ? "default" : "ghost"}
              className="flex-1"
              onClick={() => setMode("guided")}
            >
              Asistido
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "advanced" ? "default" : "ghost"}
              className="flex-1"
              onClick={() => setMode("advanced")}
            >
              Avanzado
            </Button>
          </div>

          {mode === "guided" ? (
            <FormSection
              title="Cuando se cumpla…"
              description="Elige una pregunta, una comparación y un valor."
              step={1}
              columns={1}
            >
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={noCondition}
                  onChange={(event) => setNoCondition(event.target.checked)}
                />
                Sin condición: este camino siempre avanza
              </label>
              <div
                aria-hidden={noCondition}
                className={noCondition ? "pointer-events-none space-y-3 opacity-50" : "space-y-3"}
              >
                <Field>
                  <FieldLabel htmlFor="wf-flow-variable">Pregunta</FieldLabel>
                <OptionsCombobox
                  id="wf-flow-variable"
                  ariaLabel="Pregunta o variable"
                  options={variableOptions}
                  value={variable}
                  onValueChange={setVariable}
                  placeholder="Selecciona una variable"
                  emptyMessage="Escribe el nombre de la variable"
                  aria-invalid={errors.some((e) => e.includes("pregunta"))}
                />
                  <p className="text-xs text-muted-foreground">
                    Si tu variable no aparece, usa el modo Avanzado.
                  </p>
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="wf-flow-operator">Comparación</FieldLabel>
                    <OptionsCombobox
                      id="wf-flow-operator"
                      ariaLabel="Comparación"
                      options={OPERATOR_OPTIONS}
                      value={operator}
                      onValueChange={setOperator}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="wf-flow-value">Valor</FieldLabel>
                    <Input
                      id="wf-flow-value"
                      disabled={!needsValue}
                      maxLength={500}
                      placeholder={needsValue ? "Ej. APROBAR" : "No necesario"}
                      value={needsValue ? value : ""}
                      onChange={(event) => setValue(event.target.value)}
                      aria-invalid={needsValue && !value.trim()}
                    />
                  </Field>
                </div>
              </div>
            </FormSection>
          ) : (
            <FormSection
              title="Expresión avanzada"
              description="Escribe la condición exacta que evaluará Flowable, sin ${ y }."
              step={1}
              columns={1}
            >
              <Field>
                <FieldLabel htmlFor="wf-flow-expression">Expresión</FieldLabel>
                <Textarea
                  id="wf-flow-expression"
                  className="font-mono text-xs"
                  rows={3}
                  placeholder="decisionCoordinador == 'APROBAR'"
                  maxLength={500}
                  value={advanced}
                  onChange={(event) => setAdvanced(event.target.value)}
                />
              </Field>
            </FormSection>
          )}

          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
            <p className="text-xs font-semibold text-primary">Vista previa</p>
            <p className="mt-1 text-sm">
              {condition
                ? `Si ${describeCondition(condition)}, el proceso avanza a ${flow.targetName || flow.targetRef}.`
                : `Sin condición: el proceso avanza siempre a ${flow.targetName || flow.targetRef}.`}
            </p>
            <details className="mt-1 text-xs text-muted-foreground">
              <summary className="cursor-pointer">Ver expresión BPMN (avanzado)</summary>
              <code className="mt-1 block break-all font-mono">
                {condition ? `\${${condition}}` : "(sin condición)"}
              </code>
            </details>
          </div>

          {errors.length > 0 && (
            <ul role="alert" className="space-y-1 text-xs text-destructive">
              {errors.map((error) => (
                <li key={error}>• {error}</li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={update.isPending || errors.length > 0}
            onClick={() =>
              update.mutate(
                {
                  definitionId: definition.id,
                  flowId: flow.flowId,
                  payload: { name: name.trim() || null, condition },
                },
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
