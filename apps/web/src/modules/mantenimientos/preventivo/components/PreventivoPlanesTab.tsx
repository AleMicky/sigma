import { useMemo, useState } from "react"
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  Check,
  ClipboardList,
  Copy,
  Eye,
  LayoutGrid,
  List,
  ListChecks,
  Pencil,
  Plus,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { AuditInfo } from "@/shared/components/audit-info"
import { EmptyState } from "@/shared/components/empty-state"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { OptionsCombobox, type OptionsComboboxOption } from "@/shared/components/options-combobox"
import { SearchField } from "@/shared/components/search-field"
import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import { useCopyToClipboard } from "@/shared/hooks/use-copy-to-clipboard"
import { cn } from "@/shared/lib/utils"

import type { PlanMantenimiento } from "../../plan-mantenimiento/api/plan-mantenimiento.service"
import type { PlanesViewMode } from "../lib/preventivo-hub.utils"

type PreventivoPlanesTabProps = {
  planes: PlanMantenimiento[]
  equiposPorPlan: ReadonlyMap<string, number>
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  onCreatePlan: () => void
  onEditPlan: (planId: string) => void
  onInspectPlan: (plan: PlanMantenimiento, initialTab?: "actividades" | "activos") => void
}

export function PreventivoPlanesTab({
  planes,
  equiposPorPlan,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onCreatePlan,
  onEditPlan,
  onInspectPlan,
}: PreventivoPlanesTabProps) {
  const [search, setSearch] = useState("")
  const [tipoFilter, setTipoFilter] = useState("TODOS")
  const [viewMode, setViewMode] = useState<PlanesViewMode>("grid")
  const { copy, isCopied } = useCopyToClipboard()

  const tipoOptions = useMemo<OptionsComboboxOption[]>(() => {
    const nombres = Array.from(
      new Set(
        planes
          .map((p) => p.tipoActivoNombre?.trim())
          .filter((val): val is string => Boolean(val)),
      ),
    ).sort((a, b) => a.localeCompare(b, "es"))

    return [
      { value: "TODOS", label: "Todos los tipos de activo" },
      ...nombres.map((nombre) => ({ value: nombre, label: nombre })),
    ]
  }, [planes])

  const filteredPlanes = useMemo(() => {
    const term = search.trim().toLowerCase()
    return planes.filter((plan) => {
      if (tipoFilter !== "TODOS" && (plan.tipoActivoNombre ?? "") !== tipoFilter) {
        return false
      }
      if (!term) return true
      return [plan.codigo, plan.nombre, plan.descripcion ?? "", plan.tipoActivoNombre ?? ""].some(
        (field) => field.toLowerCase().includes(term),
      )
    })
  }, [planes, search, tipoFilter])

  const hasActiveFilters = Boolean(search.trim()) || tipoFilter !== "TODOS"

  async function handleCopyCode(plan: PlanMantenimiento) {
    if (await copy(plan.codigo, plan.id)) {
      toast.success(`Código "${plan.codigo}" copiado al portapapeles`)
    }
  }

  function clearFilters() {
    setSearch("")
    setTipoFilter("TODOS")
  }

  if (isLoading) {
    return <ListSkeleton rows={4} />
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{errorMessage || "No se pudieron cargar los planes preventivos."}</span>
        </div>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    )
  }

  if (planes.length === 0) {
    return (
      <EmptyState
        bordered
        icon={<ClipboardList className="size-5.5 text-muted-foreground/80" />}
        title="Aún no hay planes preventivos creados"
        description="Crea tu primer plan eligiendo tipo de activo, frecuencia (días, km u horas), actividades técnicas y equipos asignados."
        action={
          <Button size="lg" className="rounded-xl px-3.5 text-xs font-semibold" onClick={onCreatePlan}>
            <Plus className="size-4" />
            Crear Primer Plan
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtros y selector de vista alineados (h-9 + rounded-xl) */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-2xs md:flex-row md:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="w-full sm:max-w-xs">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Buscar por código, nombre o tipo..."
              aria-label="Buscar planes preventivos"
              inputClassName="h-9 rounded-xl border-border/80 bg-background text-xs"
            />
          </div>

          <div className="w-full sm:w-56">
            <OptionsCombobox
              size="sm"
              ariaLabel="Filtrar planes por tipo de activo"
              options={tipoOptions}
              value={tipoFilter}
              onValueChange={(val) => setTipoFilter(val || "TODOS")}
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

        <div className="flex items-center justify-between gap-2.5 md:justify-end">
          <span className="text-xs text-muted-foreground tabular-nums">
            Mostrando <strong className="text-foreground">{filteredPlanes.length}</strong> de{" "}
            {planes.length}
          </span>

          <div
            role="group"
            aria-label="Modo de visualización de planes"
            className="inline-flex h-9 items-center rounded-xl border border-border/80 bg-muted/40 p-1"
          >
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              aria-label="Vista en tarjetas"
              onClick={() => setViewMode("grid")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">Tarjetas</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "list"}
              aria-label="Vista en lista"
              onClick={() => setViewMode("list")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors",
                viewMode === "list"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">Lista</span>
            </button>
          </div>
        </div>
      </div>

      {filteredPlanes.length === 0 ? (
        <EmptyState
          bordered
          title="Sin resultados para la búsqueda"
          description="No encontramos planes preventivos que coincidan con el texto o tipo de activo seleccionado."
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
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPlanes.map((plan) => {
            const totalActividades = plan.totalActividades ?? 0
            const equiposCount = equiposPorPlan.get(plan.codigo) ?? 0

            return (
              <article
                key={plan.id}
                className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary transition-transform group-hover:scale-105">
                        <ClipboardList className="size-4" />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1">
                          <code className="truncate rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                            {plan.codigo}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopyCode(plan)}
                            aria-label={`Copiar código ${plan.codigo}`}
                            title="Copiar código"
                            className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            {isCopied(plan.id) ? (
                              <Check className="size-3 text-success" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                        <h2 className="font-heading text-sm font-semibold leading-snug text-foreground">
                          {plan.nombre}
                        </h2>
                      </div>
                    </div>

                    <StatusBadge
                      variant={totalActividades > 0 ? "info" : "warning"}
                      size="sm"
                      dot={false}
                      icon={<ListChecks className="size-3" />}
                    >
                      {totalActividades} act.
                    </StatusBadge>
                  </div>

                  <p className="line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
                    {plan.descripcion || "Sin descripción operativa registrada."}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/60 px-2 py-1 text-[11px] font-medium text-secondary-foreground">
                      <Boxes className="size-3 text-muted-foreground" />
                      <span>{plan.tipoActivoNombre ?? "Sin tipo"}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => onInspectPlan(plan, "activos")}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors",
                        equiposCount > 0
                          ? "border-success/25 bg-success/10 text-success hover:bg-success/15"
                          : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <CalendarClock className="size-3" />
                      <span>
                        {equiposCount > 0
                          ? `${equiposCount} ${equiposCount === 1 ? "equipo" : "equipos"}`
                          : "Asignar equipos"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-border/60 pt-3">
                  <AuditInfo data={plan} compact />

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onInspectPlan(plan, "actividades")}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Eye className="size-3.5" />
                      Ver detalle
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onEditPlan(plan.id)}
                    >
                      <Pencil className="size-3.5" />
                      Editar Plan
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
          {filteredPlanes.map((plan) => {
            const totalActividades = plan.totalActividades ?? 0
            const equiposCount = equiposPorPlan.get(plan.codigo) ?? 0

            return (
              <div
                key={plan.id}
                className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <ClipboardList className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-sm font-semibold text-foreground">
                        {plan.nombre}
                      </h2>
                      <code className="rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {plan.codigo}
                      </code>
                      {plan.tipoActivoNombre && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-secondary/60 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          <Boxes className="size-3 text-muted-foreground" />
                          {plan.tipoActivoNombre}
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {plan.descripcion || "Sin descripción operativa registrada."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <div className="flex items-center gap-1.5">
                    <StatusBadge variant={totalActividades > 0 ? "info" : "warning"} size="sm">
                      {totalActividades} act.
                    </StatusBadge>
                    <StatusBadge variant={equiposCount > 0 ? "success" : "neutral"} size="sm">
                      {equiposCount} eq.
                    </StatusBadge>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onInspectPlan(plan, "actividades")}
                    >
                      <Eye className="size-3.5" />
                      Ver detalle
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onEditPlan(plan.id)}
                    >
                      <Pencil className="size-3.5" />
                      Editar Plan
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
