import { useState } from "react"
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Clock,
  Gauge,
  Hourglass,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { AuditInfo } from "@/shared/components/audit-info"
import { FormSection } from "@/shared/components/form-section"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/shared/components/ui/field"
import { Input } from "@/shared/components/ui/input"
import { cn } from "@/shared/lib/utils"

import type {
  ConfiguracionPreventiva,
  ConfiguracionPreventivaPayload,
} from "../api/preventivo.service"
import {
  CRON_PRESETS,
  DIAS_PRESETS,
  HORAS_PRESETS,
  KM_PRESETS,
  describeCronExpression,
} from "../lib/preventivo-hub.utils"
import { configuracionPreventivaSchema } from "../schemas/preventivo.schema"

type ConfigDraft = {
  dias: string
  km: string
  horas: string
  autoEval: boolean
  cron: string
}

type PreventivoConfiguracionTabProps = {
  config?: ConfiguracionPreventiva
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  isSaving: boolean
  onSave: (payload: ConfiguracionPreventivaPayload) => Promise<void> | void
}

export function PreventivoConfiguracionTab({
  config,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isSaving,
  onSave,
}: PreventivoConfiguracionTabProps) {
  const [draft, setDraft] = useState<ConfigDraft | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const baseDias = String(config?.diasAnticipacionAlerta ?? 15)
  const baseKm = String(config?.kmAnticipacionAlerta ?? 500)
  const baseHoras = String(config?.horasAnticipacionAlerta ?? 50)
  const baseAutoEval = config?.evaluacionAutomaticaHabilitada ?? true
  const baseCron = config?.cronEvaluacion ?? "0 0 6 * * *"

  const dias = draft?.dias ?? baseDias
  const km = draft?.km ?? baseKm
  const horas = draft?.horas ?? baseHoras
  const autoEval = draft?.autoEval ?? baseAutoEval
  const cron = draft?.cron ?? baseCron

  const isDirty =
    draft !== null &&
    (dias !== baseDias ||
      km !== baseKm ||
      horas !== baseHoras ||
      autoEval !== baseAutoEval ||
      cron !== baseCron)

  function updateDraft(patch: Partial<ConfigDraft>, clearErrorKey?: string) {
    setDraft({ dias, km, horas, autoEval, cron, ...patch })
    if (clearErrorKey && fieldErrors[clearErrorKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[clearErrorKey]
        return next
      })
    }
  }

  function handleReset() {
    setDraft(null)
    setFieldErrors({})
  }

  async function handleSubmit() {
    const parsed = configuracionPreventivaSchema.safeParse({
      diasAnticipacionAlerta: dias.trim() === "" ? Number.NaN : Number(dias),
      kmAnticipacionAlerta: km.trim() === "" ? Number.NaN : Number(km),
      horasAnticipacionAlerta: horas.trim() === "" ? Number.NaN : Number(horas),
      evaluacionAutomaticaHabilitada: autoEval,
      cronEvaluacion: cron,
    })

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form")
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los valores de configuración")
      return
    }

    setFieldErrors({})
    await onSave(parsed.data)
    setDraft(null)
  }

  if (isLoading) {
    return <ListSkeleton rows={3} />
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{errorMessage || "No se pudo cargar la configuración preventiva."}</span>
        </div>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl space-y-5">
      {/* Guía visual de cómo impactan los umbrales en el semáforo */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-foreground">
            Regla global del semáforo preventivo
          </div>
          <p className="text-xs text-muted-foreground">
            Cuando la lectura o fecha entra en la ventana de anticipación configurada abajo, el equipo pasa a estado de atención preventiva.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <StatusBadge variant="success" size="sm">
            Al día
          </StatusBadge>
          <span className="text-xs text-muted-foreground">→</span>
          <StatusBadge variant="warning" size="sm">
            Próximo
          </StatusBadge>
          <span className="text-xs text-muted-foreground">→</span>
          <StatusBadge variant="danger" size="sm">
            Crítico / Vencido
          </StatusBadge>
        </div>
      </div>

      {/* Sección 1: Umbrales de anticipación */}
      <FormSection
        step={1}
        icon={BellRing}
        title="Umbrales de Alerta Preventiva"
        description="Define con cuánta anticipación el sistema marca un activo como Próximo antes de alcanzar su fecha, kilometraje u horómetro límite."
        columns={3}
        badge={
          isDirty ? (
            <StatusBadge variant="warning" size="sm">
              Cambios sin guardar
            </StatusBadge>
          ) : undefined
        }
      >
        <Field data-invalid={Boolean(fieldErrors.diasAnticipacionAlerta)}>
          <FieldLabel htmlFor="cfg-dias" className="text-xs font-medium">
            <CalendarClock className="size-3.5 text-primary" />
            Días antes de vencer
          </FieldLabel>
          <div className="relative">
            <Input
              id="cfg-dias"
              type="number"
              min={1}
              step={1}
              value={dias}
              aria-invalid={Boolean(fieldErrors.diasAnticipacionAlerta)}
              aria-describedby={
                fieldErrors.diasAnticipacionAlerta ? "cfg-dias-error" : undefined
              }
              onChange={(e) =>
                updateDraft({ dias: e.target.value }, "diasAnticipacionAlerta")
              }
              className="h-9 rounded-xl pr-12 tabular-nums"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
              días
            </span>
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {DIAS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateDraft({ dias: preset }, "diasAnticipacionAlerta")}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors",
                  dias === preset
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {preset} d
              </button>
            ))}
          </div>
          {fieldErrors.diasAnticipacionAlerta && (
            <FieldError id="cfg-dias-error">
              {fieldErrors.diasAnticipacionAlerta}
            </FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(fieldErrors.kmAnticipacionAlerta)}>
          <FieldLabel htmlFor="cfg-km" className="text-xs font-medium">
            <Gauge className="size-3.5 text-primary" />
            Km antes de vencer
          </FieldLabel>
          <div className="relative">
            <Input
              id="cfg-km"
              type="number"
              min={1}
              value={km}
              aria-invalid={Boolean(fieldErrors.kmAnticipacionAlerta)}
              aria-describedby={
                fieldErrors.kmAnticipacionAlerta ? "cfg-km-error" : undefined
              }
              onChange={(e) =>
                updateDraft({ km: e.target.value }, "kmAnticipacionAlerta")
              }
              className="h-9 rounded-xl pr-12 tabular-nums"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
              km
            </span>
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {KM_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateDraft({ km: preset }, "kmAnticipacionAlerta")}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors",
                  km === preset
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {Number(preset).toLocaleString("es-BO")} km
              </button>
            ))}
          </div>
          {fieldErrors.kmAnticipacionAlerta && (
            <FieldError id="cfg-km-error">
              {fieldErrors.kmAnticipacionAlerta}
            </FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(fieldErrors.horasAnticipacionAlerta)}>
          <FieldLabel htmlFor="cfg-horas" className="text-xs font-medium">
            <Hourglass className="size-3.5 text-primary" />
            Horas antes de vencer
          </FieldLabel>
          <div className="relative">
            <Input
              id="cfg-horas"
              type="number"
              min={1}
              value={horas}
              aria-invalid={Boolean(fieldErrors.horasAnticipacionAlerta)}
              aria-describedby={
                fieldErrors.horasAnticipacionAlerta ? "cfg-horas-error" : undefined
              }
              onChange={(e) =>
                updateDraft({ horas: e.target.value }, "horasAnticipacionAlerta")
              }
              className="h-9 rounded-xl pr-12 tabular-nums"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
              hrs
            </span>
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {HORAS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateDraft({ horas: preset }, "horasAnticipacionAlerta")}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors",
                  horas === preset
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {preset} hrs
              </button>
            ))}
          </div>
          {fieldErrors.horasAnticipacionAlerta && (
            <FieldError id="cfg-horas-error">
              {fieldErrors.horasAnticipacionAlerta}
            </FieldError>
          )}
        </Field>
      </FormSection>

      {/* Sección 2: Evaluación automática y horario Cron */}
      <FormSection
        step={2}
        icon={Sparkles}
        title="Motor de Evaluación Automática"
        description="Configura la revisión periódica en segundo plano de todas las programaciones activas para disparar alertas y ciclos oportunos."
        columns={1}
        badge={
          <StatusBadge variant={autoEval ? "info" : "neutral"} size="sm">
            {autoEval ? "Habilitado" : "Deshabilitado"}
          </StatusBadge>
        }
      >
        <label
          htmlFor="cfg-auto-eval"
          className={cn(
            "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors",
            autoEval
              ? "border-primary/30 bg-primary/5"
              : "border-border/70 bg-muted/20 hover:bg-muted/40",
          )}
        >
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-foreground">
              Evaluar vencimientos automáticamente cada día
            </div>
            <p className="text-xs text-muted-foreground">
              Verifica lecturas de odómetro, horómetro y fechas programadas según el horario definido.
            </p>
          </div>
          <input
            id="cfg-auto-eval"
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-input accent-primary"
            checked={autoEval}
            onChange={(e) => updateDraft({ autoEval: e.target.checked })}
          />
        </label>

        <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", !autoEval && "opacity-65")}>
          <Field data-invalid={Boolean(fieldErrors.cronEvaluacion)}>
            <FieldLabel htmlFor="cfg-cron" className="text-xs font-medium">
              <Clock className="size-3.5 text-primary" />
              Horario automático (Cron)
            </FieldLabel>
            <Input
              id="cfg-cron"
              value={cron}
              disabled={!autoEval}
              aria-invalid={Boolean(fieldErrors.cronEvaluacion)}
              aria-describedby={
                fieldErrors.cronEvaluacion ? "cfg-cron-error" : "cfg-cron-help"
              }
              onChange={(e) => updateDraft({ cron: e.target.value }, "cronEvaluacion")}
              className="h-9 rounded-xl font-mono text-xs"
              placeholder="0 0 6 * * *"
            />
            <p id="cfg-cron-help" className="text-[11px] text-muted-foreground">
              Interpretación:{" "}
              <strong className="font-medium text-foreground">
                {describeCronExpression(cron)}
              </strong>
            </p>
            {fieldErrors.cronEvaluacion && (
              <FieldError id="cfg-cron-error">{fieldErrors.cronEvaluacion}</FieldError>
            )}
          </Field>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-foreground">
              Frecuencias recomendadas
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {CRON_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={!autoEval}
                  onClick={() => updateDraft({ cron: preset.value }, "cronEvaluacion")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors disabled:pointer-events-none disabled:opacity-50",
                    cron.trim() === preset.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/70 bg-background text-foreground hover:bg-muted/40",
                  )}
                >
                  <span className="text-xs font-semibold">{preset.label}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {preset.value}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </FormSection>

      {/* Pie de acciones y auditoría */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs sm:flex-row sm:items-center">
        <div>
          {config ? (
            <AuditInfo data={config} compact />
          ) : (
            <span className="text-xs text-muted-foreground">
              Parámetros globales del módulo preventivo
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {isDirty && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={isSaving}
              onClick={handleReset}
              className="rounded-xl px-3 text-xs"
            >
              <RotateCcw className="size-3.5" />
              Restablecer
            </Button>
          )}

          <Button
            type="button"
            size="lg"
            disabled={isSaving}
            onClick={() => void handleSubmit()}
            className="rounded-xl px-4 text-xs font-semibold"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {isSaving ? "Guardando..." : "Guardar Configuración"}
          </Button>
        </div>
      </div>
    </div>
  )
}
