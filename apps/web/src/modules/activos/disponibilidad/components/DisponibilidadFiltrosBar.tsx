import { useQuery } from "@tanstack/react-query"
import { Filter, Search, X } from "lucide-react"

import { categoriaQueries } from "@/modules/activos/categoria/api/categoria.queries"
import { estadoOperativoQueries } from "@/modules/activos/estado-operativo/api/estado-operativo.queries"
import { tipoActivoQueries } from "@/modules/activos/tipo-activo/api/tipo-activo.queries"
import { ubicacionQueries } from "@/modules/parametros/ubicacion/api/ubicacion.queries"
import {
  OptionsCombobox,
  type OptionsComboboxOption,
} from "@/shared/components/options-combobox"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Input } from "@/shared/components/ui/input"
import { cn } from "@/shared/lib/utils"

const REGISTRO_OPTIONS: OptionsComboboxOption[] = [
  { value: "TODOS", label: "Registro: Todos" },
  { value: "ACTIVO", label: "Solo Activos" },
  { value: "INACTIVO", label: "Solo Inactivos" },
]

export interface DisponibilidadFiltrosBarProps {
  search: string
  onSearchChange: (search: string) => void
  estadoOperativoId?: string | null
  onEstadoOperativoChange: (id: string | null) => void
  categoriaId?: string | null
  onCategoriaChange: (id: string | null) => void
  tipoActivoId?: string | null
  onTipoActivoChange: (id: string | null) => void
  ubicacionId?: string | null
  onUbicacionChange: (id: string | null) => void
  activoFilter?: boolean | null
  onActivoFilterChange: (active: boolean | null) => void
  onLimpiarFiltros: () => void
}

type ActiveFilterChip = {
  key: string
  label: string
  onRemove: () => void
}

export function DisponibilidadFiltrosBar({
  search,
  onSearchChange,
  estadoOperativoId,
  onEstadoOperativoChange,
  categoriaId,
  onCategoriaChange,
  tipoActivoId,
  onTipoActivoChange,
  ubicacionId,
  onUbicacionChange,
  activoFilter,
  onActivoFilterChange,
  onLimpiarFiltros,
}: Readonly<DisponibilidadFiltrosBarProps>) {
  const estadosQuery = useQuery(
    estadoOperativoQueries.list({
      page: 0,
      size: 100,
      sortBy: "nombre",
      direction: "ASC",
    }),
  )
  const estados = estadosQuery.data?.content ?? []

  const categoriasQuery = useQuery(
    categoriaQueries.list({
      page: 0,
      size: 100,
      sortBy: "nombre",
      direction: "ASC",
    }),
  )
  const categorias = categoriasQuery.data?.content ?? []

  const tiposQuery = useQuery(
    tipoActivoQueries.list({
      page: 0,
      size: 100,
      sortBy: "nombre",
      direction: "ASC",
    }),
  )
  const allTipos = tiposQuery.data?.content ?? []
  const tipos = categoriaId
    ? allTipos.filter((t) => t.categoriaId === categoriaId)
    : allTipos

  const ubicacionesQuery = useQuery(
    ubicacionQueries.list({
      page: 0,
      size: 100,
      sortBy: "nombre",
      direction: "ASC",
    }),
  )
  const ubicaciones = ubicacionesQuery.data?.content ?? []

  const estadoOptions: OptionsComboboxOption[] = [
    { value: "TODOS", label: "Estado: Todos" },
    ...estados.map((estado) => ({
      value: estado.id,
      label: estado.nombre,
      keywords: [estado.codigo],
    })),
  ]
  const categoriaOptions: OptionsComboboxOption[] = [
    { value: "TODAS", label: "Categoría: Todas" },
    ...categorias.map((categoria) => ({
      value: categoria.id,
      label: categoria.nombre,
    })),
  ]
  const tipoOptions: OptionsComboboxOption[] = [
    { value: "TODOS", label: "Tipo: Todos" },
    ...tipos.map((tipo) => ({ value: tipo.id, label: tipo.nombre })),
  ]
  const ubicacionOptions: OptionsComboboxOption[] = [
    { value: "TODAS", label: "Ubicación: Todas" },
    ...ubicaciones.map((ubicacion) => ({
      value: ubicacion.id,
      label: ubicacion.nombre,
    })),
  ]

  const renderEstadoOption = (option: OptionsComboboxOption) => {
    const estado = estados.find((item) => item.id === option.value)
    if (!estado) return <span className="truncate">{option.label}</span>
    return (
      <span className="flex min-w-0 items-center gap-1.5 truncate">
        <span
          className="inline-block size-2 shrink-0 rounded-full"
          style={{ backgroundColor: estado.color || "#6B7280" }}
        />
        <span className="truncate">{option.label}</span>
      </span>
    )
  }

  const activeChips: ActiveFilterChip[] = []
  if (search.trim()) {
    activeChips.push({
      key: "search",
      label: `Búsqueda: "${search.trim()}"`,
      onRemove: () => onSearchChange(""),
    })
  }
  if (estadoOperativoId) {
    const label =
      estados.find((e) => e.id === estadoOperativoId)?.nombre ?? "Estado"
    activeChips.push({
      key: "estado",
      label: `Estado: ${label}`,
      onRemove: () => onEstadoOperativoChange(null),
    })
  }
  if (categoriaId) {
    const label =
      categorias.find((c) => c.id === categoriaId)?.nombre ?? "Categoría"
    activeChips.push({
      key: "categoria",
      label: `Categoría: ${label}`,
      onRemove: () => {
        onCategoriaChange(null)
        onTipoActivoChange(null)
      },
    })
  }
  if (tipoActivoId) {
    const label = allTipos.find((t) => t.id === tipoActivoId)?.nombre ?? "Tipo"
    activeChips.push({
      key: "tipo",
      label: `Tipo: ${label}`,
      onRemove: () => onTipoActivoChange(null),
    })
  }
  if (ubicacionId) {
    const label =
      ubicaciones.find((u) => u.id === ubicacionId)?.nombre ?? "Ubicación"
    activeChips.push({
      key: "ubicacion",
      label: `Ubicación: ${label}`,
      onRemove: () => onUbicacionChange(null),
    })
  }
  if (activoFilter !== null && activoFilter !== undefined) {
    activeChips.push({
      key: "registro",
      label: activoFilter ? "Registro: Activos" : "Registro: Inactivos",
      onRemove: () => onActivoFilterChange(null),
    })
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card/70 p-2.5 shadow-2xs space-y-2 print:hidden">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-12 gap-2 items-center">
        {/* Búsqueda rápida */}
        <div className="relative sm:col-span-2 md:col-span-3 lg:col-span-2 xl:col-span-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            id="search-activo-disp"
            aria-label="Búsqueda rápida de activos"
            placeholder="Buscar código, nombre o descripción..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 pl-8 pr-7 text-xs bg-background"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Estado Operativo */}
        <div className="xl:col-span-2">
          <OptionsCombobox
            id="filtro-estado-operativo"
            options={estadoOptions}
            value={estadoOperativoId ?? "TODOS"}
            onValueChange={(val) =>
              onEstadoOperativoChange(!val || val === "TODOS" ? null : val)
            }
            placeholder="Estado Operativo"
            ariaLabel="Estado Operativo"
            size="sm"
            className={cn(
              "w-full",
              estadoOperativoId && "border-primary/50 bg-primary/5",
            )}
            renderOption={renderEstadoOption}
            emptyMessage="Sin estados operativos"
          />
        </div>

        {/* Categoría */}
        <div className="xl:col-span-2">
          <OptionsCombobox
            id="filtro-categoria"
            options={categoriaOptions}
            value={categoriaId ?? "TODAS"}
            onValueChange={(val) => {
              onCategoriaChange(!val || val === "TODAS" ? null : val)
              onTipoActivoChange(null)
            }}
            placeholder="Categoría"
            ariaLabel="Categoría"
            size="sm"
            className={cn(
              "w-full",
              categoriaId && "border-primary/50 bg-primary/5",
            )}
            emptyMessage="Sin categorías"
          />
        </div>

        {/* Tipo de Activo */}
        <div className="xl:col-span-2">
          <OptionsCombobox
            id="filtro-tipo-activo"
            options={tipoOptions}
            value={tipoActivoId ?? "TODOS"}
            onValueChange={(val) =>
              onTipoActivoChange(!val || val === "TODOS" ? null : val)
            }
            placeholder="Tipo de Activo"
            ariaLabel="Tipo de Activo"
            size="sm"
            className={cn(
              "w-full",
              tipoActivoId && "border-primary/50 bg-primary/5",
            )}
            emptyMessage="Sin tipos de activo"
          />
        </div>

        {/* Ubicación */}
        <div className="xl:col-span-2">
          <OptionsCombobox
            id="filtro-ubicacion"
            options={ubicacionOptions}
            value={ubicacionId ?? "TODAS"}
            onValueChange={(val) =>
              onUbicacionChange(!val || val === "TODAS" ? null : val)
            }
            placeholder="Ubicación"
            ariaLabel="Ubicación"
            size="sm"
            className={cn(
              "w-full",
              ubicacionId && "border-primary/50 bg-primary/5",
            )}
            emptyMessage="Sin ubicaciones"
          />
        </div>

        {/* Registro */}
        <div className="xl:col-span-1">
          <OptionsCombobox
            id="filtro-registro"
            options={REGISTRO_OPTIONS}
            value={
              activoFilter === null || activoFilter === undefined
                ? "TODOS"
                : activoFilter
                  ? "ACTIVO"
                  : "INACTIVO"
            }
            onValueChange={(val) => {
              if (!val || val === "TODOS") onActivoFilterChange(null)
              else if (val === "ACTIVO") onActivoFilterChange(true)
              else onActivoFilterChange(false)
            }}
            placeholder="Registro"
            ariaLabel="Registro"
            size="sm"
            className={cn(
              "w-full",
              activoFilter != null && "border-primary/50 bg-primary/5",
            )}
          />
        </div>
      </div>

      {/* Chips de filtros activos */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted-foreground mr-0.5">
            <Filter className="h-3 w-3" />
            Filtros ({activeChips.length}):
          </span>
          {activeChips.map((chip) => (
            <Badge
              key={chip.key}
              variant="secondary"
              className="h-5 gap-1 rounded-md px-1.5 text-[10.5px] font-normal"
            >
              <span className="max-w-[180px] truncate">{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Quitar filtro ${chip.label}`}
                className="rounded-xs text-muted-foreground hover:text-foreground"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={onLimpiarFiltros}
            className="h-5 px-1.5 text-[10.5px] text-muted-foreground hover:text-foreground ml-auto"
          >
            Limpiar todo
          </Button>
        </div>
      )}
    </div>
  )
}
