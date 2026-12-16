import {
  AlertTriangle,
  CalendarClock,
  FileText,
  Gauge,
  History,
  Hourglass,
  X,
} from "lucide-react"

import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { OptionsCombobox } from "@/shared/components/options-combobox"
import { Pagination } from "@/shared/components/pagination"
import { SearchField } from "@/shared/components/search-field"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import type { PageResponse } from "@/shared/types/api.types"
import { formatDate, formatDateTime } from "@/shared/utils/date.utils"

import type { FiltroCriterioSeguimiento } from "../../programacion-mantenimiento/lib/seguimiento-alertas"
import type {
  PreventivoHistorialItem,
  TipoCriterioMantenimiento,
} from "../api/preventivo.service"
import {
  CRITERIO_FILTER_OPTIONS,
  CRITERIO_LABELS,
  HIST_FILTER_OPTIONS,
} from "../lib/preventivo-hub.utils"

type PreventivoHistoricoTabProps = {
  historicoPage?: PageResponse<PreventivoHistorialItem>
  histQuery: string
  onHistQueryChange: (val: string) => void
  histCompletado: "todos" | "pendientes" | "completados"
  onHistCompletadoChange: (val: "todos" | "pendientes" | "completados") => void
  histCriterio: FiltroCriterioSeguimiento
  onHistCriterioChange: (val: FiltroCriterioSeguimiento) => void
  onPageChange: (page: number) => void
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
}

function CriterioChip({ tipo }: { tipo: TipoCriterioMantenimiento }) {
  const meta = CRITERIO_LABELS[tipo] ?? {
    label: tipo,
    shortLabel: tipo,
    unit: "",
  }
  const Icon =
    tipo === "KILOMETRAJE" ? Gauge : tipo === "HORAS_USO" ? Hourglass : CalendarClock

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground whitespace-nowrap">
      <Icon className="size-3 text-primary" />
      <span>{meta.shortLabel}</span>
    </span>
  )
}

export function PreventivoHistoricoTab({
  historicoPage,
  histQuery,
  onHistQueryChange,
  histCompletado,
  onHistCompletadoChange,
  histCriterio,
  onHistCriterioChange,
  onPageChange,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: PreventivoHistoricoTabProps) {
  const historico = historicoPage?.content ?? []
  const hasActiveFilters =
    Boolean(histQuery.trim()) || histCompletado !== "todos" || histCriterio !== "TODOS"

  function clearFilters() {
    onHistQueryChange("")
    onHistCompletadoChange("todos")
    onHistCriterioChange("TODOS")
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtros alineada (h-9 + rounded-xl) */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-2xs lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="w-full sm:max-w-xs">
            <SearchField
              value={histQuery}
              onChange={onHistQueryChange}
              placeholder="Buscar por plan, activo o solicitud..."
              aria-label="Buscar en el histórico preventivo"
              inputClassName="h-9 rounded-xl border-border/80 bg-background text-xs"
            />
          </div>

          <div className="w-full sm:w-48">
            <OptionsCombobox
              size="sm"
              ariaLabel="Filtrar histórico por criterio"
              options={CRITERIO_FILTER_OPTIONS}
              value={histCriterio}
              onValueChange={(v) =>
                onHistCriterioChange((v || "TODOS") as FiltroCriterioSeguimiento)
              }
              showClear={false}
            />
          </div>

          <div className="w-full sm:w-48">
            <OptionsCombobox
              size="sm"
              ariaLabel="Filtrar histórico por estado"
              options={HIST_FILTER_OPTIONS}
              value={histCompletado}
              onValueChange={(v) =>
                onHistCompletadoChange(
                  (v || "todos") as "todos" | "pendientes" | "completados",
                )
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

        {typeof historicoPage?.totalElements === "number" && (
          <div className="text-xs text-muted-foreground tabular-nums">
            Total: <strong className="text-foreground">{historicoPage.totalElements}</strong>{" "}
            {historicoPage.totalElements === 1 ? "registro" : "registros"}
          </div>
        )}
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{errorMessage || "No se pudo consultar el histórico preventivo."}</span>
          </div>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      ) : historico.length === 0 ? (
        <EmptyState
          bordered
          icon={<History className="size-5.5 text-muted-foreground/80" />}
          title={
            hasActiveFilters
              ? "Sin ciclos que coincidan con los filtros"
              : "Sin registros en el histórico todavía"
          }
          description={
            hasActiveFilters
              ? "Prueba limpiando los criterios de búsqueda o seleccionando todos los estados."
              : "Aquí aparecerá cada ciclo preventivo disparado o completado junto con su fecha, lectura y solicitud asociada."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="rounded-xl px-3 text-xs"
                onClick={clearFilters}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">
                Histórico de ejecuciones de mantenimiento preventivo
              </caption>
              <thead className="border-b border-border/70 bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Plan Preventivo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Activo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Criterio
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Lectura / Disparo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Fechas del Ciclo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Trazabilidad
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {historico.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-muted/25"
                  >
                    <td className="px-4 py-3 align-top">
                      {item.planCodigo || item.planNombre ? (
                        <div className="space-y-0.5">
                          {item.planCodigo && (
                            <code className="inline-block rounded border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                              {item.planCodigo}
                            </code>
                          )}
                          <div className="font-medium text-foreground">
                            {item.planNombre ?? "—"}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      {item.activoCodigo || item.activoNombre ? (
                        <div className="space-y-0.5">
                          {item.activoCodigo && (
                            <code className="inline-block rounded border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                              {item.activoCodigo}
                            </code>
                          )}
                          <div className="font-medium text-foreground">
                            {item.activoNombre ?? "—"}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <CriterioChip tipo={item.tipoCriterioDisparador} />
                    </td>

                    <td className="px-4 py-3 align-top tabular-nums">
                      <div className="font-semibold text-foreground">
                        {item.valorDisparador}
                      </div>
                      {item.valorLimite && (
                        <div className="text-[11px] text-muted-foreground">
                          Umbral: {item.valorLimite}
                        </div>
                      )}
                      {item.valorUsoServicio !== null && item.valorUsoServicio !== undefined && (
                        <div className="text-[11px] text-success">
                          Cierre: {item.valorUsoServicio.toLocaleString("es-BO")}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top whitespace-nowrap tabular-nums">
                      <div className="text-foreground">
                        Disparo: {formatDateTime(item.fechaDisparo)}
                      </div>
                      {item.fechaServicio && (
                        <div className="text-[11px] text-muted-foreground">
                          Servicio: {formatDate(item.fechaServicio)}
                        </div>
                      )}
                    </td>

                    <td className="max-w-52 px-4 py-3 align-top">
                      {item.solicitudNumero ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-info/25 bg-info/10 px-2 py-0.5 font-mono text-[11px] font-medium text-info">
                          <FileText className="size-3" />
                          {item.solicitudNumero}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                      {item.observacion && (
                        <p
                          title={item.observacion}
                          className="mt-1 line-clamp-1 text-[11px] text-muted-foreground"
                        >
                          {item.observacion}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <StatusBadge
                        variant={item.completado ? "success" : "warning"}
                        size="sm"
                      >
                        {item.completado ? "Completado" : "Pendiente"}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {historicoPage && historicoPage.totalPages > 0 && (
        <Pagination page={historicoPage} onPageChange={onPageChange} />
      )}
    </div>
  )
}
