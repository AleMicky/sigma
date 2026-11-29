import { Link } from "@tanstack/react-router"

import logoEndeCoraniDark from "@/assets/logo-ende-corani-dark.png"
import { appConfig } from "@/app/config"
import { useSidebar } from "@/shared/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip"

export function SidebarBrand() {
  const { state, isMobile } = useSidebar()

  const brandLink = (
    <Link
      to="/"
      aria-label={appConfig.shortName}
      className="group flex w-full min-w-0 items-center justify-between gap-3 rounded-lg px-1 py-1 transition-colors hover:bg-sidebar-accent/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
    >
      {/* Bloque izquierdo (expandido): Acento + Nombre SIGMA + Subtítulo */}
      <div className="flex min-w-0 items-center gap-2.5 group-data-[collapsible=icon]:hidden">
        <span
          aria-hidden="true"
          className="h-7 w-1 shrink-0 rounded-full bg-sidebar-primary shadow-[0_0_10px_-1px_var(--color-sidebar-primary)] transition-transform duration-200 group-hover:scale-y-105"
        />
        <div className="flex min-w-0 flex-col leading-none">
          <span className="truncate font-heading text-[1.3rem] font-extrabold tracking-[0.06em] text-sidebar-accent-foreground">
            {appConfig.shortName}
          </span>
          <span className="mt-1 truncate text-[10px] font-medium tracking-wide text-sidebar-foreground/55">
            Gestión de Activos
          </span>
        </div>
      </div>

      {/* Extremo derecho (expandido): Logo institucional limpio */}
      <img
        src={logoEndeCoraniDark}
        alt=""
        aria-hidden="true"
        className="-mr-1.5 h-11 w-auto max-w-[6.75rem] shrink-0 object-contain transition-transform duration-200 group-hover:scale-[1.03] group-data-[collapsible=icon]:hidden"
      />

      {/* Vista colapsada (icon): Isotipo cuadrado nítido alineado con el riel de iconos */}
      <span
        aria-hidden="true"
        className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary/15 ring-1 ring-sidebar-primary/35 transition-colors group-hover:bg-sidebar-primary/25 group-data-[collapsible=icon]:flex"
      >
        <svg
          viewBox="0 0 64 64"
          className="size-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M45 16H20.5L31 31.5 19 48h27"
            stroke="currentColor"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-sidebar-accent-foreground"
          />
          <circle cx="49" cy="49" r="4.5" className="fill-emerald-400" />
        </svg>
      </span>
    </Link>
  )

  if (state !== "collapsed" || isMobile) {
    return brandLink
  }

  return (
    <Tooltip>
      <TooltipTrigger render={brandLink} />
      <TooltipContent side="right" align="center" className="font-semibold text-xs">
        {appConfig.shortName}
      </TooltipContent>
    </Tooltip>
  )
}
