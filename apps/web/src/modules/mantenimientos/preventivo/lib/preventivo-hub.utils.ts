import type { StatusBadgeVariant } from "@/shared/components/status-badge"
import type { OptionsComboboxOption } from "@/shared/components/options-combobox"

import type { NivelAlertaSeguimiento } from "../../programacion-mantenimiento/lib/seguimiento-alertas"
import type { TipoCriterioMantenimiento } from "../api/preventivo.service"

export type HubTab = "planes" | "seguimiento" | "historico" | "configurar"

export type PlanesViewMode = "grid" | "list"

export const HUB_TAB_ORDER: readonly HubTab[] = [
  "planes",
  "seguimiento",
  "historico",
  "configurar",
]

export const ALERTA_FILTER_OPTIONS: OptionsComboboxOption[] = [
  { value: "TODOS", label: "Todas las alertas" },
  { value: "CRITICO", label: "Crítico / Vencido", keywords: ["vencido", "rojo", "urgente"] },
  { value: "PROXIMO", label: "Próximo a vencer", keywords: ["alerta", "amarillo", "atencion"] },
  { value: "AL_DIA", label: "Al día", keywords: ["verde", "normal", "ok"] },
  { value: "INACTIVO", label: "Pausado / Inactivo", keywords: ["pausa", "desactivado"] },
]

export const CRITERIO_FILTER_OPTIONS: OptionsComboboxOption[] = [
  { value: "TODOS", label: "Todos los criterios" },
  { value: "TIEMPO", label: "Por fecha (días)", keywords: ["calendario", "tiempo", "dias"] },
  { value: "KILOMETRAJE", label: "Por kilometraje (km)", keywords: ["odometro", "vehiculo", "km"] },
  { value: "HORAS_USO", label: "Por horas de uso (hrs)", keywords: ["horometro", "equipo", "horas"] },
]

export const HIST_FILTER_OPTIONS: OptionsComboboxOption[] = [
  { value: "todos", label: "Todos los ciclos" },
  { value: "pendientes", label: "Pendientes", keywords: ["abierto", "en curso"] },
  { value: "completados", label: "Completados", keywords: ["cerrado", "ejecutado"] },
]

export const ALERTA_META: Record<
  NivelAlertaSeguimiento,
  {
    label: string
    statusVariant: StatusBadgeVariant
    accentBorderClass: string
    progressBarClass: string
  }
> = {
  CRITICO: {
    label: "Crítico / Vencido",
    statusVariant: "danger",
    accentBorderClass: "border-l-destructive",
    progressBarClass: "bg-destructive",
  },
  PROXIMO: {
    label: "Próximo",
    statusVariant: "warning",
    accentBorderClass: "border-l-warning",
    progressBarClass: "bg-warning",
  },
  AL_DIA: {
    label: "Al día",
    statusVariant: "success",
    accentBorderClass: "border-l-success",
    progressBarClass: "bg-success",
  },
  INACTIVO: {
    label: "Inactivo",
    statusVariant: "neutral",
    accentBorderClass: "border-l-border",
    progressBarClass: "bg-muted-foreground/50",
  },
}

export const CRITERIO_LABELS: Record<
  TipoCriterioMantenimiento,
  { label: string; shortLabel: string; unit: string }
> = {
  TIEMPO: { label: "Por fecha", shortLabel: "Fecha", unit: "días" },
  KILOMETRAJE: { label: "Por kilometraje", shortLabel: "Kilometraje", unit: "km" },
  HORAS_USO: { label: "Por horas de uso", shortLabel: "Horas de uso", unit: "hrs" },
}

export const CRON_PRESETS: ReadonlyArray<{ label: string; value: string; description: string }> = [
  {
    label: "Diario 06:00",
    value: "0 0 6 * * *",
    description: "Todos los días a las 06:00 AM",
  },
  {
    label: "Diario 00:00",
    value: "0 0 0 * * *",
    description: "Todos los días a medianoche (00:00)",
  },
  {
    label: "Cada 12 horas",
    value: "0 0 */12 * * *",
    description: "Dos veces al día (00:00 y 12:00)",
  },
  {
    label: "Lunes 07:00",
    value: "0 0 7 * * MON",
    description: "Cada lunes a las 07:00 AM",
  },
]

export const DIAS_PRESETS = ["7", "15", "30", "45"] as const
export const KM_PRESETS = ["250", "500", "1000", "2500"] as const
export const HORAS_PRESETS = ["25", "50", "100", "200"] as const

export function describeCronExpression(cron: string): string {
  const normalized = cron.trim().replace(/\s+/g, " ")
  const preset = CRON_PRESETS.find((item) => item.value === normalized)
  if (preset) return preset.description

  const parts = normalized.split(" ")
  if (parts.length === 6) {
    const [sec, min, hour, dom, month, dow] = parts
    if (
      sec === "0" &&
      /^\d+$/.test(min) &&
      /^\d+$/.test(hour) &&
      dom === "*" &&
      month === "*" &&
      (dow === "*" || dow === "?")
    ) {
      return `Todos los días a las ${hour.padStart(2, "0")}:${min.padStart(2, "0")}`
    }
  }

  return normalized ? `Expresión personalizada (${normalized})` : "Sin horario definido"
}

export function computePreventivoKpis(
  filas: ReadonlyArray<{ estadoAlerta: NivelAlertaSeguimiento }>,
) {
  let criticos = 0
  let proximos = 0
  let alDia = 0
  let inactivos = 0

  for (const fila of filas) {
    if (fila.estadoAlerta === "CRITICO") criticos += 1
    else if (fila.estadoAlerta === "PROXIMO") proximos += 1
    else if (fila.estadoAlerta === "AL_DIA") alDia += 1
    else inactivos += 1
  }

  const monitoreados = criticos + proximos + alDia
  const porcentajeSalud = monitoreados > 0 ? Math.round((alDia / monitoreados) * 100) : 100

  return {
    total: filas.length,
    monitoreados,
    criticos,
    proximos,
    alDia,
    inactivos,
    porcentajeSalud,
  }
}
