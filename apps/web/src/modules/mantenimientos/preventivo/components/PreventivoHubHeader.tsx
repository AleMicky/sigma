import { type KeyboardEvent, useRef } from "react"
import {
  CalendarClock,
  ClipboardList,
  History,
  type LucideIcon,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import { cn } from "@/shared/lib/utils"

import { HUB_TAB_ORDER, type HubTab } from "../lib/preventivo-hub.utils"

type PreventivoHubHeaderProps = {
  activeTab: HubTab
  onTabChange: (tab: HubTab) => void
  planesCount?: number
  seguimientoCount?: number
  historicoCount?: number
  criticosCount: number
  porcentajeSalud: number
  autoEvalHabilitada?: boolean
  isRefreshing: boolean
  onRefreshAll: () => void
  onCreatePlan: () => void
}

type HubTabMeta = {
  id: HubTab
  label: string
  subtitle: string
  count?: number
  alertCount?: number
  icon: LucideIcon
}

export function PreventivoHubHeader({
  activeTab,
  onTabChange,
  planesCount,
  seguimientoCount,
  historicoCount,
  criticosCount,
  porcentajeSalud,
  autoEvalHabilitada,
  isRefreshing,
  onRefreshAll,
  onCreatePlan,
}: PreventivoHubHeaderProps) {
  const tabRefs = useRef<Partial<Record<HubTab, HTMLButtonElement | null>>>({})

  const tabs: HubTabMeta[] = [
    {
      id: "planes",
      label: "1. Planes",
      subtitle: "Plantillas y tareas",
      count: planesCount,
      icon: ClipboardList,
    },
    {
      id: "seguimiento",
      label: "2. Seguimiento",
      subtitle: "Semáforo y vencimientos",
      count: seguimientoCount,
      alertCount: criticosCount,
      icon: CalendarClock,
    },
    {
      id: "historico",
      label: "3. Histórico",
      subtitle: "Ciclos y trazabilidad",
      count: historicoCount,
      icon: History,
    },
    {
      id: "configurar",
      label: "4. Configurar",
      subtitle: "Umbrales y motor diario",
      icon: Settings,
    },
  ]

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % HUB_TAB_ORDER.length
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + HUB_TAB_ORDER.length) % HUB_TAB_ORDER.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = HUB_TAB_ORDER.length - 1
    }

    if (nextIndex === null) return
    event.preventDefault()

    const nextTab = HUB_TAB_ORDER[nextIndex]
    onTabChange(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  const saludVariant =
    porcentajeSalud >= 80 ? "success" : porcentajeSalud >= 60 ? "warning" : "danger"

  return (
    <div className="space-y-4">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-2xs sm:size-11">
            <ShieldCheck className="size-5" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Mantenimiento Preventivo
              </h1>
              <StatusBadge variant={saludVariant} size="sm">
                Salud {porcentajeSalud}%
              </StatusBadge>
              {criticosCount > 0 && (
                <StatusBadge variant="danger" size="sm" pulse>
                  {criticosCount} {criticosCount === 1 ? "vencido" : "vencidos"}
                </StatusBadge>
              )}
              {typeof autoEvalHabilitada === "boolean" && (
                <StatusBadge variant={autoEvalHabilitada ? "info" : "neutral"} size="sm">
                  {autoEvalHabilitada ? "Auto-evaluación activa" : "Auto-evaluación pausada"}
                </StatusBadge>
              )}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Gestiona planes maestros, vencimientos por fecha/km/horas, histórico de ciclos y umbrales de alerta en un solo centro operativo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isRefreshing}
            onClick={onRefreshAll}
            className="rounded-xl px-3 text-xs"
            aria-label="Sincronizar datos preventivos"
          >
            <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
            <span className="hidden sm:inline">Sincronizar</span>
          </Button>

          <Button
            type="button"
            size="lg"
            onClick={onCreatePlan}
            className="rounded-xl px-3.5 text-xs font-semibold shadow-2xs"
          >
            <Plus className="size-4" />
            Crear Plan Preventivo
          </Button>
        </div>
      </header>

      <nav aria-label="Secciones de mantenimiento preventivo">
        <div
          role="tablist"
          aria-orientation="horizontal"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-card p-1.5 shadow-2xs lg:grid-cols-4"
        >
          {tabs.map((item, index) => {
            const Icon = item.icon
            const active = activeTab === item.id

            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[item.id] = node
                }}
                id={`preventivo-tab-${item.id}`}
                type="button"
                role="tab"
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                aria-controls={`preventivo-panel-${item.id}`}
                onClick={() => onTabChange(item.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={cn(
                  "group flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-transparent bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      active
                        ? "border-primary-foreground/20 bg-primary-foreground/15 text-primary-foreground"
                        : "border-border/60 bg-muted/50 text-muted-foreground group-hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{item.label}</div>
                    <div
                      className={cn(
                        "hidden truncate text-[11px] sm:block",
                        active ? "text-primary-foreground/80" : "text-muted-foreground",
                      )}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {typeof item.alertCount === "number" && item.alertCount > 0 && !active && (
                    <span
                      title={`${item.alertCount} alertas críticas`}
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive/15 px-1.5 text-[10px] font-bold text-destructive tabular-nums"
                    >
                      !{item.alertCount}
                    </span>
                  )}
                  {typeof item.count === "number" && (
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
