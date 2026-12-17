import { useMemo } from "react"
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  FileSpreadsheet,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  RotateCcw,
} from "lucide-react"
import { toast } from "sonner"

import {
  OptionsCombobox,
  type OptionsComboboxOption,
} from "@/shared/components/options-combobox"
import { SearchField } from "@/shared/components/search-field"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"
import type { TipoActivo } from "@/modules/activos/tipo-activo/api/tipo-activo.service"
import { DEFAULT_TIPO_ACTIVO_COLOR } from "@/modules/activos/tipo-activo/lib/tipo-activo-colors"
import { TipoActivoIcon } from "@/modules/activos/tipo-activo/lib/tipo-activo-icons"

const ALL_TIPOS = "__all__"

export type StatusFilter = "all" | "active" | "inactive"
export type SortDirection = "ASC" | "DESC"

type ActivoFilterToolbarProps = {
  searchValue: string
  onSearchChange: (value: string) => void
  tipoActivoId: string
  onTipoActivoChange: (value: string) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (status: StatusFilter) => void
  statusCounts?: {
    all: number
    active: number
    inactive: number
  }
  tipos: TipoActivo[]
  tiposById: Map<string, TipoActivo>
  hasActiveFilters: boolean
  onResetFilters: () => void
  sortDirection?: SortDirection
  onToggleSortDirection?: () => void
  viewMode?: "list" | "grid"
  onViewModeChange?: (mode: "list" | "grid") => void
  onExportarExcel?: () => Promise<void>
  isExportingExcel?: boolean
}

export function ActivoFilterToolbar({
  searchValue,
  onSearchChange,
  tipoActivoId,
  onTipoActivoChange,
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  tipos,
  tiposById,
  hasActiveFilters,
  onResetFilters,
  sortDirection = "DESC",
  onToggleSortDirection,
  viewMode = "list",
  onViewModeChange,
  onExportarExcel,
  isExportingExcel = false,
}: Readonly<ActivoFilterToolbarProps>) {
  const tipoOptions = useMemo<OptionsComboboxOption[]>(
    () => [
      { value: ALL_TIPOS, label: "Todos los tipos" },
      ...tipos.map((tipo) => ({ value: tipo.id, label: tipo.nombre })),
    ],
    [tipos],
  )

  const renderTipoValor = (option: OptionsComboboxOption) => {
    const tipo = tiposById.get(option.value)
    if (!tipo) {
      return (
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Filter className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{option.label}</span>
        </span>
      )
    }
    return (
      <span className="flex min-w-0 items-center gap-1.5 truncate">
        <TipoActivoIcon
          name={tipo.icono}
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        <span
          className="size-2 shrink-0 rounded-full"
          style={{
            backgroundColor: tipo.color || DEFAULT_TIPO_ACTIVO_COLOR,
          }}
        />
        <span className="truncate">{option.label}</span>
      </span>
    )
  }

  const renderTipoOption = (option: OptionsComboboxOption) => {
    const tipo = tiposById.get(option.value)
    if (!tipo) return <span className="truncate">{option.label}</span>
    return (
      <span className="flex min-w-0 items-center gap-2 truncate">
        <TipoActivoIcon
          name={tipo.icono}
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        <span
          className="size-2 shrink-0 rounded-full"
          style={{
            backgroundColor: tipo.color || DEFAULT_TIPO_ACTIVO_COLOR,
          }}
        />
        <span className="truncate">{option.label}</span>
      </span>
    )
  }

  const handleExportExcel = async () => {
    if (isExportingExcel) return

    if (!onExportarExcel) {
      // Compatibilidad con usos que todavía no cablean el reporte real.
      toast.info("Exportación a Excel", {
        description:
          "La generación de reportes y exportación en formato Excel (.xlsx) estará disponible próximamente.",
      })
      return
    }

    await onExportarExcel()
  }

  return (
    <div className="flex shrink-0 flex-col gap-3 py-3 sm:py-4 border-b border-border/60">
      {/* Fila 1: Pestañas de Estado (Izquierda) + View Switcher & Exportar a Excel (Derecha) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="inline-flex items-center rounded-lg border border-border/80 bg-muted/40 p-1 self-start">
          <button
            type="button"
            onClick={() => onStatusFilterChange("all")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all cursor-pointer",
              statusFilter === "all"
                ? "bg-background text-foreground shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
            )}
          >
            <span>Todos</span>
            {statusCounts !== undefined && (
              <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {statusCounts.all}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onStatusFilterChange("active")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all cursor-pointer",
              statusFilter === "active"
                ? "bg-background text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
            )}
          >
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>De alta</span>
            {statusCounts !== undefined && (
              <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                {statusCounts.active}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onStatusFilterChange("inactive")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all cursor-pointer",
              statusFilter === "inactive"
                ? "bg-background text-amber-700 dark:text-amber-400 shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
            )}
          >
            <span className="size-1.5 rounded-full bg-amber-500" />
            <span>De baja</span>
            {statusCounts !== undefined && (
              <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                {statusCounts.inactive}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {/* Botón de Ordenamiento (DESC = más recientes primero por defecto / ASC = más antiguos) */}
          {onToggleSortDirection ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onToggleSortDirection}
              className="h-8 px-2.5 text-xs font-medium gap-1.5 shrink-0 cursor-pointer"
              title={
                sortDirection === "DESC"
                  ? "Orden: más recientes primero (DESC). Clic para cambiar a más antiguos (ASC)"
                  : "Orden: más antiguos primero (ASC). Clic para cambiar a más recientes (DESC)"
              }
              aria-label={
                sortDirection === "DESC"
                  ? "Ordenar activos: más recientes primero (DESC)"
                  : "Ordenar activos: más antiguos primero (ASC)"
              }
            >
              {sortDirection === "DESC" ? (
                <ArrowDownWideNarrow className="size-3.5 text-primary" />
              ) : (
                <ArrowUpNarrowWide className="size-3.5 text-primary" />
              )}
              <span className="hidden sm:inline">
                {sortDirection === "DESC" ? "Más recientes" : "Más antiguos"}
              </span>
            </Button>
          ) : null}

          {/* Switch de Modo de Vista */}
          {onViewModeChange ? (
            <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
              <Button
                size="sm"
                variant={viewMode === "list" ? "secondary" : "ghost"}
                type="button"
                onClick={() => onViewModeChange("list")}
                className="h-7 px-2.5 text-xs gap-1.5 rounded-md font-medium cursor-pointer"
                title="Vista en lista"
              >
                <List className="size-3.5" />
                <span className="hidden sm:inline">Lista</span>
              </Button>
              <Button
                size="sm"
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                type="button"
                onClick={() => onViewModeChange("grid")}
                className="h-7 px-2.5 text-xs gap-1.5 rounded-md font-medium cursor-pointer"
                title="Vista en tarjetas"
              >
                <LayoutGrid className="size-3.5" />
                <span className="hidden sm:inline">Tarjetas</span>
              </Button>
            </div>
          ) : null}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleExportExcel()}
            disabled={isExportingExcel}
            className="h-8 px-2.5 text-xs font-medium gap-1.5 shrink-0 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-500/30 transition-colors"
            title="Exportar a Excel"
          >
            {isExportingExcel ? (
              <Loader2 className="size-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
            ) : (
              <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <span className="hidden sm:inline">Exportar Excel</span>
          </Button>
        </div>
      </div>

      {/* Fila 2: Buscador completo + Selector de tipo + Limpiar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <SearchField
          value={searchValue}
          onChange={onSearchChange}
          placeholder="Buscar por código, código alternativo o nombre del activo…"
          aria-label="Buscar activos"
          className="w-full flex-1 min-w-0"
        />

        <div className="flex items-center gap-2 shrink-0">
          <OptionsCombobox
            options={tipoOptions}
            value={tipoActivoId}
            onValueChange={(val) => onTipoActivoChange(val || ALL_TIPOS)}
            placeholder="Todos los tipos"
            ariaLabel="Filtrar por tipo"
            size="sm"
            className="w-full sm:w-[220px]"
            renderOption={renderTipoOption}
            renderValue={renderTipoValor}
            emptyMessage="No se encontraron tipos de activo"
          />

          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="text-xs text-muted-foreground hover:text-foreground shrink-0 h-9 px-2.5 gap-1.5 transition-colors cursor-pointer"
              title="Limpiar filtros"
            >
              <RotateCcw className="size-3.5 text-muted-foreground" />
              <span>Limpiar</span>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
