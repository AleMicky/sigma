import type { OptionsComboboxOption } from "@/shared/components/options-combobox"

import type { TaskFieldConfig } from "../api/workflow-admin.api"

/** Presets para que un jefe configure tareas sin escribir expresiones BPMN. */
export const ASSIGNEE_OPTIONS: OptionsComboboxOption[] = [
  { value: "", label: "Sin asignar (resuelve el grupo)" },
  {
    value: "${solicitanteId}",
    label: "Quien inició la solicitud",
    keywords: ["solicitante", "empleado", "origen"],
  },
  {
    value: "${aprobadorId}",
    label: "Aprobador asignado",
    keywords: ["aprobador", "coordinador", "jefe"],
  },
  {
    value: "${responsableId}",
    label: "Responsable de mantenimiento",
    keywords: ["responsable", "tecnico", "mantenimiento"],
  },
  {
    value: "${supervisorId}",
    label: "Supervisor de mantenimiento",
    keywords: ["supervisor", "revision"],
  },
  {
    value: "${empleadoId}",
    label: "Empleado seleccionado en el formulario",
    keywords: ["empleado", "seleccion"],
  },
  {
    value: "${conductorAsignadoId}",
    label: "Conductor asignado",
    keywords: ["conductor", "vehiculo", "viaje"],
  },
]

export const GROUP_OPTIONS: OptionsComboboxOption[] = [
  { value: "", label: "Sin grupo" },
  { value: "responsable_activos", label: "Responsables de activos", keywords: ["activos"] },
  { value: "tecnicos", label: "Técnicos", keywords: ["tecnico", "mantenimiento"] },
  { value: "responsable_flota", label: "Responsables de flota", keywords: ["flota", "vehiculos"] },
  { value: "conductores", label: "Conductores", keywords: ["conductor", "viajes"] },
]

export const FIELD_TYPE_OPTIONS: OptionsComboboxOption[] = [
  { value: "string", label: "Texto", keywords: ["texto", "string"] },
  { value: "long", label: "Número entero", keywords: ["numero", "entero", "long"] },
  { value: "double", label: "Número decimal", keywords: ["numero", "decimal", "double"] },
  { value: "boolean", label: "Sí / No", keywords: ["si", "no", "boolean", "verdadero"] },
  { value: "date", label: "Fecha", keywords: ["fecha", "date"] },
  {
    value: "enum",
    label: "Lista de opciones",
    keywords: ["lista", "opciones", "seleccion", "enum"],
  },
]

export const PROPERTY_OPTIONS: OptionsComboboxOption[] = [
  { value: "plantillaCorreo", label: "Plantilla de correo", keywords: ["correo", "email"] },
  { value: "asuntoCorreo", label: "Asunto del correo", keywords: ["correo", "asunto"] },
  { value: "destinatarios", label: "Destinatarios", keywords: ["correo", "destinatarios"] },
]

export const OPERATOR_OPTIONS: OptionsComboboxOption[] = [
  { value: "==", label: "es igual a" },
  { value: "!=", label: "es diferente de" },
  { value: ">", label: "es mayor que" },
  { value: "<", label: "es menor que" },
  { value: ">=", label: "es mayor o igual que" },
  { value: "<=", label: "es menor o igual que" },
  { value: "true", label: "es verdadero" },
  { value: "false", label: "es falso" },
  { value: "empty", label: "no tiene valor" },
]

export function friendlyAssignee(value: string | null | undefined): string {
  if (!value) return "Sin asignar"
  return ASSIGNEE_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export function friendlyFieldType(value: string | null | undefined): string {
  if (!value) return "Texto"
  return FIELD_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export function fieldLabel(field: TaskFieldConfig): string {
  return field.name?.trim() || field.id || "(campo sin nombre)"
}

/** Convierte un título en un id válido para BPMN (`^[A-Za-z_][A-Za-z0-9_]*$`). */
export function slugifyTaskKey(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
  const safe = base ? (/^[0-9]/.test(base) ? `tarea_${base}` : base) : "nuevaTarea"
  return safe.slice(0, 60)
}

/** Arma la expresión JUEL que entiende Flowable (sin los `${}` que añade el backend). */
export function buildCondition(
  variable: string,
  operator: string,
  rawValue: string,
): string {
  const name = variable.trim()
  if (!name) return ""
  if (operator === "true" || operator === "false") return `${name} == ${operator}`
  if (operator === "empty") return `${name} == null`
  const value = rawValue.trim()
  if (!value) return ""
  const isLiteral = /^(true|false|null|-?\d+(?:\.\d+)?)$/i.test(value)
  const normalized = isLiteral ? value : `'${value.replace(/'/g, "\\'")}'`
  return `${name} ${operator} ${normalized}`
}

/** Convierte una condición existente en los 3 controles del asistente. */
export function parseCondition(condition: string | null | undefined): {
  variable: string
  operator: string
  value: string
  recognized: boolean
} {
  const raw = (condition ?? "").replace(/^\$\{/, "").replace(/\}$/, "").trim()
  const match = raw.match(/^([A-Za-z_][\w.]*)\s*(==|!=|>=|<=|>|<)\s*(.+)$/)
  if (!match) {
    return { variable: "", operator: "==", value: raw, recognized: false }
  }
  const value = match[3].trim().replace(/^['"]|['"]$/g, "")
  return { variable: match[1], operator: match[2], value, recognized: true }
}

/** Explicación en lenguaje natural de una condición BPMN. */
export function describeCondition(condition: string | null | undefined): string {
  if (!condition?.trim()) return "Siempre avanza"
  const parsed = parseCondition(condition)
  if (!parsed.recognized) return condition
  const operator = OPERATOR_OPTIONS.find((option) => option.value === parsed.operator)?.label
  return `${parsed.variable} ${operator ?? parsed.operator} ${parsed.value}`.trim()
}
