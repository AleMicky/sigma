import { z } from "zod"

import type { ActivoAtributo } from "@/modules/activos/activo-atributo/api/activo-atributo.service"
import type { TipoDato } from "@/modules/parametros/tipo-dato/api/tipo-dato.service"

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/
const INTEGER_REGEX = /^-?\d+$/
const DECIMAL_REGEX = /^-?\d+(?:\.\d+)?$/

export const MIN_FECHA_ADQUISICION_YEAR = 1900
export const MIN_FECHA_ADQUISICION_ISO = `${MIN_FECHA_ADQUISICION_YEAR}-01-01`
export const MIN_FECHA_ADQUISICION_DATE = new Date(
  MIN_FECHA_ADQUISICION_YEAR,
  0,
  1,
)

export function getTodayIsoDate(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear()
  const month = String(referenceDate.getMonth() + 1).padStart(2, "0")
  const day = String(referenceDate.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function isValidIsoDateTime(value: string): boolean {
  const match = ISO_DATETIME_REGEX.exec(value)
  if (!match) return false
  if (!isValidIsoDate(`${match[1]}-${match[2]}-${match[3]}`)) return false
  const hours = Number(match[4])
  const minutes = Number(match[5])
  const seconds = match[6] ? Number(match[6]) : 0
  return hours <= 23 && minutes <= 59 && seconds <= 59
}

export const activoSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "El código debe tener al menos 2 caracteres")
    .max(50, "El código no puede superar 50 caracteres"),
  codigoAlternativo: z
    .string()
    .trim()
    .max(50, "El código alternativo no puede superar 50 caracteres"),
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede superar 100 caracteres"),
  descripcion: z
    .string()
    .trim()
    .max(255, "La descripción no puede superar 255 caracteres"),
  tipoActivoId: z.string().trim().min(1, "Selecciona un tipo de activo"),
  ubicacionId: z
    .string()
    .max(255, "La ubicación no puede superar 255 caracteres")
    .optional()
    .nullable(),
  estadoOperativoId: z.string().optional().nullable(),
  fechaAdquisicion: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value === "") return

      if (!isValidIsoDate(value)) {
        ctx.addIssue({
          code: "custom",
          message: "Ingresa una fecha válida (AAAA-MM-DD)",
        })
        return
      }

      if (value < MIN_FECHA_ADQUISICION_ISO) {
        ctx.addIssue({
          code: "custom",
          message: `La fecha de adquisición no puede ser anterior al año ${MIN_FECHA_ADQUISICION_YEAR}`,
        })
        return
      }

      if (value > getTodayIsoDate()) {
        ctx.addIssue({
          code: "custom",
          message: "La fecha de adquisición no puede ser posterior a hoy",
        })
      }
    }),
})

export type ActivoDto = z.infer<typeof activoSchema>

export const defaultActivoValues: ActivoDto = {
  codigo: "",
  codigoAlternativo: "",
  nombre: "",
  descripcion: "",
  tipoActivoId: "",
  ubicacionId: "",
  estadoOperativoId: "",
  fechaAdquisicion: "",
}

const emailSchema = z.email()
const urlSchema = z.url()

/** Construye el esquema Zod de un atributo dinámico según su tipo de dato y reglas. */
export function buildAtributoFieldSchema(
  atributo: ActivoAtributo,
  tipoDatoCodigo?: string,
) {
  const codigo = (tipoDatoCodigo ?? "TEXT").toUpperCase()
  const opciones = atributo.opciones ?? []
  const opcionesNormalizadas = new Set(
    opciones.map((opcion) => opcion.value.toLowerCase()),
  )
  const requiredMessage = `El atributo "${atributo.etiqueta}" es obligatorio`

  return z.string().optional().superRefine((value, ctx) => {
    const raw = (value ?? "").trim()

    if (!raw || raw === "[]") {
      if (atributo.requerido) {
        ctx.addIssue({ code: "custom", message: requiredMessage })
      }
      return
    }

    if (codigo === "NUMBER") {
      if (!INTEGER_REGEX.test(raw) || !Number.isSafeInteger(Number(raw))) {
        ctx.addIssue({
          code: "custom",
          message: "Debe ser un número entero válido",
        })
      }
      return
    }

    if (codigo === "DECIMAL") {
      if (!DECIMAL_REGEX.test(raw) || !Number.isFinite(Number(raw))) {
        ctx.addIssue({
          code: "custom",
          message: "Debe ser un número válido",
        })
      }
      return
    }

    if (codigo === "DATE") {
      if (!isValidIsoDate(raw)) {
        ctx.addIssue({
          code: "custom",
          message: "Ingresa una fecha válida (AAAA-MM-DD)",
        })
      }
      return
    }

    if (codigo === "DATETIME") {
      if (!isValidIsoDateTime(raw)) {
        ctx.addIssue({
          code: "custom",
          message: "Ingresa una fecha y hora válidas",
        })
      }
      return
    }

    if (codigo === "BOOLEAN") {
      const normalized = raw.toLowerCase()
      if (normalized !== "true" && normalized !== "false") {
        ctx.addIssue({
          code: "custom",
          message: "Selecciona Sí o No",
        })
      }
      return
    }

    if (codigo === "SELECT") {
      if (
        opcionesNormalizadas.size > 0 &&
        !opcionesNormalizadas.has(raw.toLowerCase())
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Selecciona una opción válida",
        })
      }
      return
    }

    if (codigo === "MULTISELECT") {
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Selecciona opciones válidas",
        })
        return
      }

      if (
        !Array.isArray(parsed) ||
        !parsed.every((item): item is string => typeof item === "string")
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Selecciona opciones válidas",
        })
        return
      }

      const items = parsed
        .map((item) => item.trim())
        .filter((item) => item.length > 0)

      if (items.length === 0) {
        if (atributo.requerido) {
          ctx.addIssue({ code: "custom", message: requiredMessage })
        }
        return
      }

      if (
        opcionesNormalizadas.size > 0 &&
        items.some((item) => !opcionesNormalizadas.has(item.toLowerCase()))
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Selecciona opciones válidas",
        })
      }
      return
    }

    if (codigo === "EMAIL") {
      if (!emailSchema.safeParse(raw).success) {
        ctx.addIssue({
          code: "custom",
          message: "Ingresa un correo electrónico válido",
        })
      }
      return
    }

    if (codigo === "URL") {
      if (!urlSchema.safeParse(raw).success) {
        ctx.addIssue({
          code: "custom",
          message: "Ingresa una URL válida",
        })
      }
    }
  })
}

/** Construye un esquema Zod dinámico para todos los atributos visibles del tipo de activo. */
export function buildAtributosSchema(
  atributos: ActivoAtributo[],
  tiposDatoById?: Map<string, TipoDato>,
) {
  const shape: Record<string, ReturnType<typeof buildAtributoFieldSchema>> = {}

  for (const atributo of atributos) {
    const tipoDatoCodigo = tiposDatoById?.get(atributo.tipoDatoId)?.codigo
    shape[atributo.id] = buildAtributoFieldSchema(atributo, tipoDatoCodigo)
  }

  return z.object(shape)
}
