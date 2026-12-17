import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Activity, FileSpreadsheet, Loader2, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { activoQueries } from "@/modules/activos/activo/api/activo.queries"
import {
  EMPTY_ACTIVO_RESUMEN,
  exportarActivosDisponibilidadExcel,
  type ActivoDisponibilidadParams,
} from "@/modules/activos/activo/api/activo.service"
import { PageShell } from "@/shared/components/page-shell"
import { Button } from "@/shared/components/ui/button"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"

import { DisponibilidadFiltrosBar } from "../components/DisponibilidadFiltrosBar"
import { DisponibilidadMetrics } from "../components/DisponibilidadMetrics"
import { DisponibilidadTable } from "../components/DisponibilidadTable"

export function DisponibilidadActivosPage() {
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search, 400)

  const [estadoOperativoId, setEstadoOperativoId] = useState<string | null>(null)
  const [categoriaId, setCategoriaId] = useState<string | null>(null)
  const [tipoActivoId, setTipoActivoId] = useState<string | null>(null)
  const [ubicacionId, setUbicacionId] = useState<string | null>(null)
  const [activoFilter, setActivoFilter] = useState<boolean | null>(null)

  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [isExportingExcel, setIsExportingExcel] = useState(false)

  // Filtros armados para query
  const queryFilters: ActivoDisponibilidadParams = {
    q: debouncedSearch.trim() || undefined,
    estadoOperativoId: estadoOperativoId || undefined,
    categoriaId: categoriaId || undefined,
    tipoActivoId: tipoActivoId || undefined,
    ubicacionId: ubicacionId || undefined,
    activo: activoFilter ?? undefined,
    page,
    size,
    sortBy: "nombre",
    direction: "ASC",
  }

  const {
    data: pageData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery(activoQueries.disponibilidad(queryFilters))

  // Los agregados se calculan en el servidor con los mismos filtros vigentes.
  const resumenFilters = {
    q: queryFilters.q,
    tipoActivoId: queryFilters.tipoActivoId,
    categoriaId: queryFilters.categoriaId,
    ubicacionId: queryFilters.ubicacionId,
    activo: queryFilters.activo,
    estadoOperativoId: queryFilters.estadoOperativoId,
  }
  const {
    data: resumenData,
    isLoading: isLoadingResumen,
    refetch: refetchResumen,
  } = useQuery(activoQueries.resumen(resumenFilters))
  const metrics = resumenData ?? EMPTY_ACTIVO_RESUMEN

  const activos = pageData?.content ?? []
  const totalElements = pageData?.totalElements ?? 0
  const totalPages = pageData?.totalPages ?? 0

  const handleLimpiarFiltros = () => {
    setSearch("")
    setEstadoOperativoId(null)
    setCategoriaId(null)
    setTipoActivoId(null)
    setUbicacionId(null)
    setActivoFilter(null)
    setPage(0)
  }

  const handleExportarExcel = async () => {
    try {
      setIsExportingExcel(true)
      await exportarActivosDisponibilidadExcel({
        q: debouncedSearch.trim() || undefined,
        estadoOperativoId: estadoOperativoId || undefined,
        categoriaId: categoriaId || undefined,
        tipoActivoId: tipoActivoId || undefined,
        ubicacionId: ubicacionId || undefined,
        activo: activoFilter ?? undefined,
      })
      toast.success("Reporte de disponibilidad exportado a Excel correctamente.")
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Error al exportar el archivo Excel.",
      )
    } finally {
      setIsExportingExcel(false)
    }
  }

  return (
    <PageShell
      size="full"
      padding="compact"
      layout="auto"
      className="space-y-2.5 pb-6"
    >
      {/* Encabezado compacto */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2.5 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <Activity className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
                Disponibilidad y Estados Operativos
              </h1>
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                {totalElements.toLocaleString()}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              Disponibilidad técnica, condiciones de servicio y estado operativo de activos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportarExcel}
            disabled={isExportingExcel}
            className="h-8 px-2.5 text-xs font-medium border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1.5"
          >
            {isExportingExcel ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <span className="hidden sm:inline">
              {isExportingExcel ? "Exportando..." : "Exportar Excel"}
            </span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetch()
              void refetchResumen()
            }}
            disabled={isFetching}
            className="h-8 px-2.5 text-xs gap-1.5"
            title="Actualizar datos"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
        </div>
      </header>

      {/* Tarjetas de Métricas Resumen */}
      <DisponibilidadMetrics metrics={metrics} isLoading={isLoadingResumen} />

      {/* Barra de Filtros y Búsqueda */}
      <DisponibilidadFiltrosBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(0)
        }}
        estadoOperativoId={estadoOperativoId}
        onEstadoOperativoChange={(val) => {
          setEstadoOperativoId(val)
          setPage(0)
        }}
        categoriaId={categoriaId}
        onCategoriaChange={(val) => {
          setCategoriaId(val)
          setPage(0)
        }}
        tipoActivoId={tipoActivoId}
        onTipoActivoChange={(val) => {
          setTipoActivoId(val)
          setPage(0)
        }}
        ubicacionId={ubicacionId}
        onUbicacionChange={(val) => {
          setUbicacionId(val)
          setPage(0)
        }}
        activoFilter={activoFilter}
        onActivoFilterChange={(val) => {
          setActivoFilter(val)
          setPage(0)
        }}
        onLimpiarFiltros={handleLimpiarFiltros}
      />

      {/* Tabla de Resultados con Paginación */}
      <DisponibilidadTable
        activos={activos}
        isLoading={isLoading}
        currentPage={page}
        pageSize={size}
        totalElements={totalElements}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setSize(newSize)
          setPage(0)
        }}
      />
    </PageShell>
  )
}
export default DisponibilidadActivosPage
