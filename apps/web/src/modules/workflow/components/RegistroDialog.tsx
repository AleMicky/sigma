import { useState } from "react"

import { OptionsCombobox } from "@/shared/components/options-combobox"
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
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useSaveWorkflowRegistro,
  type WorkflowDefinition,
  type WorkflowRegistro,
} from "../api/workflow-admin.api"
import { definitionOptions } from "./workflow-utils"

export function RegistroDialog({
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading">
            {registro ? "Editar registro" : "Nuevo registro"}
          </DialogTitle>
          <DialogDescription>
            Asocia un código de negocio y módulo con un proceso BPMN desplegado.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-3">
            <Field>
              <FieldLabel htmlFor="wf-reg-codigo">Código</FieldLabel>
              <Input
                id="wf-reg-codigo"
                placeholder="Ej. SOLICITUD_MANTENIMIENTO"
                maxLength={80}
                value={form.codigo}
                onChange={(event) => set("codigo")(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="wf-reg-nombre">Nombre</FieldLabel>
              <Input
                id="wf-reg-nombre"
                maxLength={150}
                value={form.nombre}
                onChange={(event) => set("nombre")(event.target.value)}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="wf-reg-modulo">Módulo</FieldLabel>
                <Input
                  id="wf-reg-modulo"
                  placeholder="Ej. MANTENIMIENTOS"
                  maxLength={80}
                  value={form.modulo}
                  onChange={(event) => set("modulo")(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="wf-reg-proceso">Proceso BPMN</FieldLabel>
                <OptionsCombobox
                  id="wf-reg-proceso"
                  ariaLabel="Proceso BPMN"
                  options={definitionOptions(definitions)}
                  value={form.processDefinitionKey}
                  onValueChange={set("processDefinitionKey")}
                  placeholder="Selecciona un proceso…"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="wf-reg-descripcion">Descripción</FieldLabel>
              <Textarea
                id="wf-reg-descripcion"
                placeholder="Opcional"
                maxLength={500}
                value={form.descripcion}
                onChange={(event) => set("descripcion")(event.target.value)}
              />
            </Field>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={save.isPending || !valid}
            onClick={() =>
              save.mutate(
                {
                  id: registro?.id,
                  payload: { ...form, descripcion: form.descripcion.trim() || null },
                },
                { onSuccess: onClose },
              )
            }
          >
            {save.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
