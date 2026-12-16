import { useState } from "react"
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Gauge,
  Hourglass,
  Loader2,
  PauseCircle,
  RefreshCw,
  Sparkles,
  Wrench,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { getErrorMessage } from "@/shared/api"
import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { OptionsCombobox } from "@/shared/components/options-combobox"
import { SearchField } from "@/shared/components/search-field"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

import { exportarSeguimientoExcel } from "../../programacion-mantenimiento/api/programacion-mantenimiento.service"
import type {
  FilaSeguimiento,
  FiltroAlertaSeguimiento,
  FiltroCriterioSeguimiento,
} from "../../programacion-mantenimiento/lib/seguimiento-alertas"
import type { TipoCriterioMantenimiento } from "../api/preventivo.service"
import {
  ALERTA_FILTER_OPTIONS,
  ALERTA_META,
  CRITERIO_FILTER_OPTIONS,
  CRITERIO_LABELS,
} from "../lib/preventivo-hub.utils"

type PreventivoSeguimientoTabProps = {
  todasFilasCount: number
  filasSeguimiento: FilaSeguimiento[]
  kpis: {
    total: number
    monitoreados: number
    criticos: number
    proximos: number
    alDia: number
    inactivos: number
    porcentajeSalud: number
  }
  segSearch: string
  onSegSearchChange: (val: string) => void
  segAlerta: FiltroAlertaSeguimiento
  onSegAlertaChange: (val: FiltroAlertaSeguimiento) => void
  segCriterio: FiltroCriterioSeguimiento
  onSegCriterioChange: (val: FiltroCriterioSeguimiento) => void
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  isEvaluatingAll: boolean
  onEvaluarTodas: () => void
  pendingOtProgramacionId: string | null
  onGenerarOt: (programacionId: string) => void
}

function CriterioIcon({ tipo, className }: { tipo: TipoCriterioMantenimiento; className?: string }) {
  if (tipo === "KILOMETRAJE") return <Gauge className={className} />
  if (tipo === "HORAS_USO") return <Hourglass className={className} />
  return <CalendarClock className={className} />
}

export function PreventivoSeguimientoTab({
  todasFilasCount,
  filasSeguimiento,
  kpis,
  segSearch,
  onSegSearchChange,
  segAlerta,
  onSegAlertaChange,
  segCriterio,
  onSegCriterioChange,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isEvaluatingAll,
  onEvaluarTodas,
  pendingOtProgramacionId,
  onGenerarOt,
}: PreventivoSeguimientoTabProps) {
  const [isExporting, setIsExporting] = useState(false)

  const hasActiveFilters =
    Boolean(segSearch.trim()) || segAlerta !== "TODOS" || segCriterio !== "TODOS"

  function clearFilters() {
    onSegSearchChange("")
    onSegAlertaChange("TODOS")
    onSegCriterioChange("TODOS")
  }

  async function handleExportExcel() {
    try {
      setIsExporting(true)
      await exportarSeguimientoExcel({
        q: segSearch.trim() || undefined,
        filtroAlerta: segAlerta,
        filtroCriterio: segCriterio,
      })
      toast.success("Reporte Excel de seguimiento preventivo descargado")
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setIsExporting(false)
    }
  }

  const saludBarClass =
    kpis.porcentajeSalud >= 80
      ? "bg-success"
      : kpis.porcentajeSalud >= 60
        ? "bg-warning"
        : "bg-destructive"

  return (
    <div className="space-y-4">
      {/* Tarjetas KPI interactivas de semáforo preventivo */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="col-span-2 flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-4 shadow-2xs lg:col-span-1">
          <div className="flex items-center justify-between gap-2 text-muted-foreground">
            <span className="text-xs font-medium">Salud Preventiva</span>
            <Sparkles className="size-4 text-primary" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {kpis.porcentajeSalud}%
            </span>
            <span className="text-[11px] text-muted-foreground">en norma</span>
          </div>
          <div
            role="progressbar"
            aria-label="Porcentaje de salud preventiva"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={kpis.porcentajeSalud}
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn("h-full rounded-full transition-all duration-300", saludBarClass)}
              style={{ width: `${Math.min(Math.max(kpis.porcentajeSalud, 0), 100)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          aria-pressed={segAlerta === "CRITICO"}
          onClick={() => onSegAlertaChange(segAlerta === "CRITICO" ? "TODOS" : "CRITICO")}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-4 text-left shadow-2xs transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            segAlerta === "CRITICO"
              ? "border-destructive bg-destructive/10 ring-1 ring-destructive/30"
              : "border-border/80 bg-card hover:border-destructive/40 hover:bg-destructive/5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Críticos / Vencidos</span>
            <AlertTriangle className="size-4 text-destructive" />
          </div>
          <div className="mt-1 font-heading text-2xl font-bold tracking-tight text-destructive tabular-nums">
            {kpis.criticos}
          </div>
          <span className="mt-1 text-[11px] text-muted-foreground">Umbral superado</span>
        </button>

        <button
          type="button"
          aria-pressed={segAlerta === "PROXIMO"}
          onClick={() => onSegAlertaChange(segAlerta === "PROXIMO" ? "TODOS" : "PROXIMO")}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-4 text-left shadow-2xs transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            segAlerta === "PROXIMO"
              ? "border-warning bg-warning/10 ring-1 ring-warning/30"
              : "border-border/80 bg-card hover:border-warning/40 hover:bg-warning/5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Próximos a vencer</span>
            <Clock className="size-4 text-warning" />
          </div>
          <div className="mt-1 font-heading text-2xl font-bold tracking-tight text-warning tabular-nums">
            {kpis.proximos}
          </div>
          <span className="mt-1 text-[11px] text-muted-foreground">Dentro de anticipación</span>
        </button>

        <button
          type="button"
          aria-pressed={segAlerta === "AL_DIA"}
          onClick={() => onSegAlertaChange(segAlerta === "AL_DIA" ? "TODOS" : "AL_DIA")}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-4 text-left shadow-2xs transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            segAlerta === "AL_DIA"
              ? "border-success bg-success/10 ring-1 ring-success/30"
              : "border-border/80 bg-card hover:border-success/40 hover:bg-success/5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Al día</span>
            <CheckCircle2 className="size-4 text-success" />
          </div>
          <div className="mt-1 font-heading text-2xl font-bold tracking-tight text-success tabular-nums">
            {kpis.alDia}
          </div>
          <span className="mt-1 text-[11px] text-muted-foreground">Operando en rango</span>
        </button>

        <button
          type="button"
          aria-pressed={segAlerta === "INACTIVO"}
          onClick={() => onSegAlertaChange(segAlerta === "INACTIVO" ? "TODOS" : "INACTIVO")}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-4 text-left shadow-2xs transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            segAlerta === "INACTIVO"
              ? "border-primary bg-primary/10 ring-1 ring-primary/30"
              : "border-border/80 bg-card hover:bg-muted/40",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Pausados</span>
            <PauseCircle className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {kpis.inactivos}
          </div>
          <span className="mt-1 text-[11px] text-muted-foreground">Sin criterio activo</span>
        </button>
      </div>

      {/* Barra de filtros y acciones alineada (h-9 + rounded-xl) */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-2xs xl:flex-row xl:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="w-full sm:max-w-xs">
            <SearchField
              value={segSearch}
              onChange={onSegSearchChange}
              placeholder="Filtrar por activo o plan..."
              aria-label="Filtrar seguimiento por activo o plan"
              inputClassName="h-9 rounded-xl border-border/80 bg-background text-xs"
            />
          </div>

          <div className="w-full sm:w-48">
            <OptionsCombobox
              size="sm"
              ariaLabel="Filtrar por estado de alerta"
              options={ALERTA_FILTER_OPTIONS}
              value={segAlerta}
              onValueChange={(v) => onSegAlertaChange((v || "TODOS") as FiltroAlertaSeguimiento)}
              showClear={false}
            />
          </div>

          <div className="w-full sm:w-48">
            <OptionsCombobox
              size="sm"
              ariaLabel="Filtrar por tipo de criterio"
              options={CRITERIO_FILTER_OPTIONS}
              value={segCriterio}
              onValueChange={(v) =>
                onSegCriterioChange((v || "TODOS") as FiltroCriterioSeguimiento)
              }
              showClear={false}
            />
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={clearFilters}
              className="rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
              Limpiar filtros
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={isExporting || isLoading}
            onClick={() => void handleExportExcel()}
            className="rounded-xl px-3 text-xs"
          >
            {isExporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            Exportar Excel
          </Button>

          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={isEvaluatingAll}
            onClick={onEvaluarTodas}
            className="rounded-xl px-3 text-xs"
          >
            <RefreshCw className={cn("size-3.5", isEvaluatingAll && "animate-spin")} />
            Revisar Vencimientos
          </Button>
        </div>
      </div>

      {/* Contenido de seguimiento */}
      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{errorMessage || "No se pudo cargar el seguimiento preventivo."}</span>
          </div>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      ) : todasFilasCount === 0 ? (
        <EmptyState
          bordered
          icon={<CalendarClock className="size-5.5 text-muted-foreground/80" />}
          title="No hay programaciones para mostrar"
          description="Asigna activos a un plan preventivo desde el asistente para monitorear aquí su semáforo de vencimiento."
        />
      ) : filasSeguimiento.length === 0 ? (
        <EmptyState
          bordered
          title="Sin programaciones para los filtros actuales"
          description="Prueba ajustando el estado de alerta, el criterio o el término de búsqueda."
          action={
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="rounded-xl px-3 text-xs"
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filasSeguimiento.map((fila) => {
            const meta = ALERTA_META[fila.estadoAlerta]
            const criterioMeta = CRITERIO_LABELS[fila.tipoCriterio]
            const isRowPending = pendingOtProgramacionId === fila.programacionId
            const clampedPct = Math.min(Math.max(fila.porcentaje, 0), 100)

            return (
              <article
                key={fila.id}
                className={cn(
                  "flex flex-col justify-between gap-4 rounded-2xl border border-border/80 border-l-4 bg-card p-4 shadow-2xs transition-colors hover:bg-muted/20 lg:flex-row lg:items-center",
                  meta.accentBorderClass,
                )}
              >
                {/* Identidad del activo y plan */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                      {fila.activoCodigo}
                    </code>
                    <span className="text-sm font-semibold text-foreground">
                      {fila.activoNombre}
                    </span>
                    <StatusBadge
                      variant={meta.statusVariant}
                      size="sm"
                      pulse={fila.estadoAlerta === "CRITICO"}
                    >
                      {meta.label}
                    </StatusBadge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Plan: <strong className="font-medium text-foreground">{fila.planNombre}</strong>
                    </span>
                    {fila.tipoActivo && fila.tipoActivo !== "N/D" && (
                      <span className="inline-flex items-center gap-1">
                        <Boxes className="size-3 text-muted-foreground" />
                        {fila.tipoActivo}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      <CriterioIcon tipo={fila.tipoCriterio} className="size-3 text-primary" />
                      {criterioMeta.shortLabel} · {fila.frecuenciaLabel}
                    </span>
                  </div>
                </div>

                {/* Progreso de ciclo y lectura */}
                <div className="w-full space-y-1.5 lg:w-72 xl:w-80">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground tabular-nums">
                      {fila.lecturaActualLabel} <span className="mx-0.5">→</span>{" "}
                      <strong className="font-medium text-foreground">
                        {fila.proximoUmbralLabel}
                      </strong>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                      {fila.porcentaje}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`Avance de ciclo para ${fila.activoCodigo}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={clampedPct}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className={cn("h-full rounded-full transition-all", meta.progressBarClass)}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>

                  <div
                    className={cn(
                      "text-[11px] tabular-nums",
                      fila.estadoAlerta === "CRITICO"
                        ? "font-semibold text-destructive"
                        : fila.estadoAlerta === "PROXIMO"
                          ? "font-medium text-warning"
                          : "text-muted-foreground",
                    )}
                  >
                    {fila.margenRestanteLabel || "Ciclo dentro de parámetro"}
                  </div>
                </div>

                {/* Acción operativa */}
                <div className="flex shrink-0 items-center justify-end lg:pl-2">
                  <Button
                    type="button"
                    size="lg"
                    variant={fila.estadoAlerta === "CRITICO" ? "default" : "outline"}
                    disabled={pendingOtProgramacionId !== null}
                    onClick={() => onGenerarOt(fila.programacionId)}
                    className="rounded-xl px-3 text-xs"
                  >
                    {isRowPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Wrench className="size-3.5" />
                    )}
                    Generar OT
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
