import type { ReactNode } from "react"
import { ChevronLeft, ChevronRight, Filter, type LucideIcon } from "lucide-react"

import { OptionsCombobox } from "@/shared/components/options-combobox"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import { definitionOptions } from "./workflow-utils"

/** Cabecera de página con icono, jerarquía clara y espacio para acciones. */
export function PageHeader({
  title,
  description,
  icon: Icon,
  action,
  compact = false,
}: {
  title: string
  description: string
  icon?: LucideIcon
  action?: ReactNode
  /** Densidad reducida para pantallas de configuración con grafos o tablas extensas. */
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        compact && "gap-2",
      )}
    >
      <div className={cn("flex items-start gap-3", compact && "gap-2")}>
        {Icon && (
          <span
            className={cn(
              "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary",
              compact && "size-8 rounded-lg",
            )}
          >
            <Icon className={cn("size-5", compact && "size-4")} />
          </span>
        )}
        <div className="min-w-0">
          <h1 className={cn("font-heading text-xl font-semibold tracking-tight", compact && "text-lg")}>
            {title}
          </h1>
          <p
            className={cn(
              "mt-0.5 max-w-2xl text-sm leading-relaxed text-muted-foreground",
              compact && "text-xs leading-snug",
            )}
          >
            {description}
          </p>
        </div>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

/** Barra de filtros con aspecto de panel, consistente entre pestañas. */
export function FilterBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-card px-3 py-2.5 shadow-xs">
      <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <Filter className="size-3.5" />
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

export function KeyFilter({
  value,
  onChange,
  definitions,
}: {
  value: string
  onChange: (value: string) => void
  definitions: WorkflowDefinition[]
}) {
  return (
    <FilterBar label="Filtros">
      <label htmlFor="wf-process-key" className="sr-only">
        Proceso
      </label>
      <OptionsCombobox
        id="wf-process-key"
        ariaLabel="Proceso"
        className="w-64"
        options={definitionOptions(definitions)}
        value={value}
        onValueChange={onChange}
        placeholder="Todos los procesos"
        showClear
        size="sm"
      />
    </FilterBar>
  )
}

export function Pager({
  page,
  total,
  size,
  onChange,
}: {
  page: number
  total: number
  size: number
  onChange: (page: number) => void
}) {
  const pages = Math.max(Math.ceil(total / size), 1)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-3 py-2.5 text-xs text-muted-foreground">
      <span>
        <strong className="font-semibold text-foreground">{total}</strong> registros · Página{" "}
        {page + 1} de {pages}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="ghost"
          disabled={page === 0}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft /> Anterior
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={page + 1 >= pages}
          onClick={() => onChange(page + 1)}
        >
          Siguiente <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

/** Contenedor de tabla con borde, cabecera y pie coherentes. */
export function TableCard({
  children,
  footer,
}: {
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="overflow-x-auto">{children}</div>
      {footer}
    </div>
  )
}

/** Tarjeta resumen compacta para las cabeceras de lista. */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string
  value: number | string
  icon: LucideIcon
  tone?: "default" | "success" | "warning"
}) {
  const toneClass =
    tone === "success"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "warning"
        ? "text-amber-600 dark:text-amber-400"
        : "text-primary"
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3.5 py-3 shadow-xs">
      <span className={`flex size-9 items-center justify-center rounded-lg bg-muted/70 ${toneClass}`}>
        <Icon className="size-4" />
      </span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-heading text-lg font-semibold leading-tight">{value}</p>
      </div>
    </div>
  )
}
