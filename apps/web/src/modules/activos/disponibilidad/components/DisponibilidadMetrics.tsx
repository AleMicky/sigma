import { useMemo } from "react"
import {
  Activity,
  AlertTriangle,
  Archive,
  CheckCircle2,
  type LucideIcon,
  Percent,
  Wrench,
} from "lucide-react"

import type { ActivoResumen } from "@/modules/activos/activo/api/activo.service"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { cn } from "@/shared/lib/utils"

import {
  buildDisponibilidadMetricCards,
  type DisponibilidadMetricId,
} from "../lib/disponibilidad-metrics.utils"

export interface DisponibilidadMetricsProps {
  /** Agregados del endpoint `/activos/resumen` con los filtros vigentes. */
  metrics: ActivoResumen
  isLoading?: boolean
}

type MetricStyle = {
  icon: LucideIcon
  hoverBorder: string
  iconWrap: string
  valueColor: string
}

const METRIC_STYLES: Record<DisponibilidadMetricId, MetricStyle> = {
  total: {
    icon: Activity,
    hoverBorder: "hover:border-primary/40",
    iconWrap: "bg-primary/10 text-primary",
    valueColor: "text-foreground",
  },
  disponibilidad: {
    icon: Percent,
    hoverBorder: "hover:border-emerald-500/40",
    iconWrap: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    valueColor: "text-emerald-600 dark:text-emerald-400",
  },
  operativos: {
    icon: CheckCircle2,
    hoverBorder: "hover:border-emerald-500/40",
    iconWrap: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    valueColor: "text-emerald-600 dark:text-emerald-400",
  },
  mantenimiento: {
    icon: Wrench,
    hoverBorder: "hover:border-amber-500/40",
    iconWrap: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    valueColor: "text-amber-600 dark:text-amber-400",
  },
  fueraServicio: {
    icon: AlertTriangle,
    hoverBorder: "hover:border-rose-500/40",
    iconWrap: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    valueColor: "text-rose-600 dark:text-rose-400",
  },
  reservaBaja: {
    icon: Archive,
    hoverBorder: "hover:border-slate-500/40",
    iconWrap: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
    valueColor: "text-foreground",
  },
}

export function DisponibilidadMetrics({
  metrics,
  isLoading = false,
}: Readonly<DisponibilidadMetricsProps>) {
  const cards = useMemo(
    () => buildDisponibilidadMetricCards(metrics),
    [metrics],
  )
  const clampedTasa = Math.max(
    0,
    Math.min(100, Number.isFinite(metrics.tasaDisponibilidad) ? metrics.tasaDisponibilidad : 0),
  )

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 print:hidden"
      aria-busy={isLoading}
    >
      {cards.map((card) => {
        const style = METRIC_STYLES[card.id]
        const Icon = style.icon

        return (
          <div
            key={card.id}
            className={cn(
              "rounded-xl border border-border/60 bg-card/80 px-2.5 py-2 shadow-2xs transition-colors",
              style.hoverBorder,
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  style.iconWrap,
                )}
              >
                <Icon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate">
                  {card.label}
                </p>
                {isLoading ? (
                  <Skeleton className="mt-0.5 h-5 w-12" />
                ) : (
                  <div
                    className={cn(
                      "text-lg font-bold leading-tight tabular-nums",
                      style.valueColor,
                    )}
                    data-testid={`metrica-${card.id}`}
                  >
                    {card.value}
                  </div>
                )}
              </div>
            </div>

            {card.id === "disponibilidad" ? (
              <div className="mt-1.5 space-y-1">
                <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${clampedTasa}%` }}
                  />
                </div>
                <p
                  className="text-[10px] text-muted-foreground truncate"
                  title={card.detail}
                >
                  {card.detail}
                </p>
              </div>
            ) : (
              <p
                className="mt-1 text-[10px] text-muted-foreground truncate"
                title={card.detail}
              >
                {card.detail}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
