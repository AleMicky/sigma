import type { ActivoAtributo } from "@/modules/activos/activo-atributo/api/activo-atributo.service"
import type { TipoDato } from "@/modules/parametros/tipo-dato/api/tipo-dato.service"
import { RequiredFieldLabel } from "@/shared/components/form-dialog"
import {
  OptionsCombobox,
  type OptionsComboboxOption,
} from "@/shared/components/options-combobox"
import { Field, FieldError, FieldLabel } from "@/shared/components/ui/field"
import { Input } from "@/shared/components/ui/input"
import { Textarea } from "@/shared/components/ui/textarea"
import { cn } from "@/shared/lib/utils"

const BOOLEAN_OPTIONS: OptionsComboboxOption[] = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
]

type ActivoAtributoValorFieldsProps = {
  atributos: ActivoAtributo[]
  tiposDatoById: Map<string, TipoDato>
  valores: Record<string, string>
  errors: Record<string, string>
  onChange: (atributoId: string, value: string) => void
  onBlur?: (atributoId: string) => void
  disabled?: boolean
}

export function ActivoAtributoValorFields({
  atributos,
  tiposDatoById,
  valores,
  errors,
  onChange,
  onBlur,
  disabled = false,
}: Readonly<ActivoAtributoValorFieldsProps>) {
  const atributosVisibles = atributos.filter(
    (atributo) => atributo.visible === true,
  )

  if (atributosVisibles.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Este tipo de activo no tiene atributos visibles configurados.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {atributosVisibles.map((atributo) => {
        const tipoDato = tiposDatoById.get(atributo.tipoDatoId)
        const codigo = (tipoDato?.codigo ?? "TEXT").toUpperCase()
        const value = valores[atributo.id] ?? ""
        const error = errors[atributo.id]
        const fieldDisabled = disabled || !atributo.editable
        const fieldId = `atributo-${atributo.id}`
        const wide = codigo === "TEXTAREA" || codigo === "MULTISELECT"

        return (
          <Field
            key={atributo.id}
            data-invalid={error ? true : undefined}
            className={cn(wide && "md:col-span-2 xl:col-span-3")}
          >
            {atributo.requerido ? (
              <RequiredFieldLabel htmlFor={fieldId}>
                {atributo.etiqueta}
              </RequiredFieldLabel>
            ) : (
              <FieldLabel htmlFor={fieldId}>{atributo.etiqueta}</FieldLabel>
            )}

            {atributo.descripcion ? (
              <p className="text-xs text-muted-foreground">
                {atributo.descripcion}
              </p>
            ) : null}

            <AtributoInput
              atributo={atributo}
              codigo={codigo}
              fieldId={fieldId}
              value={value}
              disabled={fieldDisabled}
              invalid={Boolean(error)}
              onChange={(next) => onChange(atributo.id, next)}
              onBlur={onBlur ? () => onBlur(atributo.id) : undefined}
            />

            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
        )
      })}
    </div>
  )
}

type AtributoInputProps = {
  atributo: ActivoAtributo
  codigo: string
  fieldId: string
  value: string
  disabled: boolean
  invalid: boolean
  onChange: (value: string) => void
  onBlur?: () => void
}

function AtributoInput({
  atributo,
  codigo,
  fieldId,
  value,
  disabled,
  invalid,
  onChange,
  onBlur,
}: Readonly<AtributoInputProps>) {
  if (codigo === "TEXTAREA") {
    return (
      <Textarea
        id={fieldId}
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        rows={3}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (codigo === "NUMBER" || codigo === "DECIMAL") {
    return (
      <Input
        id={fieldId}
        type="number"
        step={codigo === "DECIMAL" ? "any" : "1"}
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (codigo === "DATE") {
    return (
      <Input
        id={fieldId}
        type="date"
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (codigo === "DATETIME") {
    return (
      <Input
        id={fieldId}
        type="datetime-local"
        value={toDatetimeLocal(value)}
        disabled={disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(e) => onChange(fromDatetimeLocal(e.target.value))}
      />
    )
  }

  if (codigo === "BOOLEAN") {
    return (
      <OptionsCombobox
        options={BOOLEAN_OPTIONS}
        value={value}
        onValueChange={onChange}
        id={fieldId}
        placeholder="Selecciona…"
        ariaLabel={atributo.etiqueta}
        disabled={disabled}
        aria-invalid={invalid}
      />
    )
  }

  if (codigo === "SELECT") {
    const opciones = atributo.opciones ?? []
    const selected = opciones.find(
      (opcion) => opcion.value.toLowerCase() === value.toLowerCase(),
    )
    const opcionesCombobox: OptionsComboboxOption[] = opciones.map((opcion) => ({
      value: opcion.value,
      label: opcion.label,
      keywords: [opcion.value],
    }))

    return (
      <OptionsCombobox
        options={opcionesCombobox}
        value={selected?.value ?? value}
        onValueChange={onChange}
        id={fieldId}
        placeholder="Selecciona…"
        ariaLabel={atributo.etiqueta}
        disabled={disabled}
        aria-invalid={invalid}
        emptyMessage="No se encontraron opciones"
      />
    )
  }

  if (codigo === "MULTISELECT") {
    const opciones = atributo.opciones ?? []
    const selected = parseMultiselect(value)

    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {opciones.map((opcion) => {
          const checked = selected.some(
            (item) => item.toLowerCase() === opcion.value.toLowerCase(),
          )

          return (
            <label
              key={opcion.value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={checked}
                disabled={disabled}
                onChange={(e) => {
                  const next = e.target.checked
                    ? [...selected, opcion.value]
                    : selected.filter(
                        (item) =>
                          item.toLowerCase() !== opcion.value.toLowerCase(),
                      )
                  onChange(JSON.stringify(next))
                }}
              />
              {opcion.label}
            </label>
          )
        })}
      </div>
    )
  }

  return (
    <Input
      id={fieldId}
      value={value}
      disabled={disabled}
      aria-invalid={invalid}
      onBlur={onBlur}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function parseMultiselect(value: string): string[] {
  if (!value.trim()) return []
  try {
    const parsed = JSON.parse(value) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === "string")
  } catch {
    return []
  }
}

function toDatetimeLocal(value: string): string {
  if (!value) return ""
  if (value.includes("T") && value.length >= 16) {
    return value.slice(0, 16)
  }
  return value
}

function fromDatetimeLocal(value: string): string {
  if (!value) return ""
  return value.length === 16 ? `${value}:00` : value
}
