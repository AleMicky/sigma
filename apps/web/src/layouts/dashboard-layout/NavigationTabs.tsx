import {
  createElement,
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { Link, useNavigate, useRouterState } from "@tanstack/react-router"
import {
  Activity,
  ArrowRightToLine,
  BarChart3,
  Boxes,
  Briefcase,
  Building2,
  Car,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  FileCheck,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Home,
  Key,
  Layers,
  LayoutGrid,
  ListTodo,
  type LucideIcon,
  MapPin,
  MoreHorizontal,
  Package,
  Pin,
  PinOff,
  Ruler,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Tags,
  UserCheck,
  UserCog,
  UserRound,
  Users,
  Workflow,
  Wrench,
  X,
} from "lucide-react"

import { useAuthStore } from "@/app/store/auth.store"
import { Button } from "@/shared/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import { useAllowedNavItems } from "@/shared/hooks/use-allowed-nav-items"
import { cn } from "@/shared/lib/utils"
import type { NavSection } from "@/shared/types/nav.types"

import {
  computeOtherTabs,
  computeTabsClosingRight,
  DEFAULT_HOME_TAB,
  findNavNodeIcon,
  getNextTabPathAfterClose,
  isProtectedTab,
  loadInitialTabs,
  type NavTabItem,
  resolveActiveTabPath,
  resolveTabInfo,
  saveTabsToStorage,
  syncTabsOnPathChange,
  toggleTabPinned,
} from "./navigation-tabs.utils"

interface TabIconRule {
  readonly keywords: readonly string[]
  readonly icon: LucideIcon
}

const TAB_ICON_RULES: readonly TabIconRule[] = [
  { keywords: ["flowable/definiciones"], icon: FileCode2 },
  { keywords: ["flowable/instancias"], icon: Activity },
  { keywords: ["flowable/tareas"], icon: ListTodo },
  { keywords: ["flowable/registro"], icon: Database },
  { keywords: ["flowable", "workflow"], icon: Workflow },
  { keywords: ["gestion-vehicular", "vehicul", "conductor"], icon: Car },
  { keywords: ["aprobaciones"], icon: ShieldCheck },
  { keywords: ["encargado"], icon: UserCheck },
  { keywords: ["supervisor"], icon: UserCog },
  { keywords: ["solicitudes"], icon: FileText },
  { keywords: ["ordenes-trabajo", "ots"], icon: CheckSquare },
  { keywords: ["actividades"], icon: ListTodo },
  {
    keywords: ["planes-mantenimiento", "plan-mantenimiento", "planes"],
    icon: ClipboardList,
  },
  { keywords: ["tipos-mantenimiento", "mantenimientos"], icon: Wrench },
  { keywords: ["controles-activos"], icon: FileCheck },
  { keywords: ["prioridades"], icon: ShieldAlert },
  { keywords: ["tipos-activo", "activos"], icon: Boxes },
  { keywords: ["consulta-documentos"], icon: FileSpreadsheet },
  { keywords: ["inventarios", "insumo"], icon: Package },
  { keywords: ["estados-operativos"], icon: Activity },
  { keywords: ["accesorios", "categorias"], icon: Tags },
  { keywords: ["empleados"], icon: UserCheck },
  { keywords: ["personas"], icon: Users },
  { keywords: ["cargos"], icon: Briefcase },
  { keywords: ["areas", "organizacion"], icon: Building2 },
  { keywords: ["ubicaciones"], icon: MapPin },
  { keywords: ["unidades-medida"], icon: Ruler },
  { keywords: ["usuarios"], icon: Users },
  { keywords: ["roles"], icon: Shield },
  { keywords: ["permisos"], icon: Key },
  { keywords: ["menus"], icon: FolderTree },
  { keywords: ["parametros", "gestion"], icon: Settings2 },
  { keywords: ["mis-pendientes"], icon: CheckSquare },
  { keywords: ["resultados"], icon: BarChart3 },
  { keywords: ["cuestionarios"], icon: ClipboardList },
  { keywords: ["catalogo"], icon: LayoutGrid },
  { keywords: ["perfil"], icon: UserRound },
]

function resolveTabIcon(
  pathname: string,
  navItems?: readonly NavSection[],
): LucideIcon {
  const clean = pathname.toLowerCase()
  if (!clean || clean === "/") {
    return Home
  }

  const fromMenu = findNavNodeIcon(navItems, pathname)
  if (fromMenu) {
    return fromMenu
  }

  const match = TAB_ICON_RULES.find((rule) =>
    rule.keywords.some((keyword) => clean.includes(keyword)),
  )

  return match?.icon ?? FolderTree
}

function scrollActiveTabIntoView(container: HTMLDivElement | null): void {
  const activeEl = container?.querySelector<HTMLElement>(
    `[data-tab-active="true"]`,
  )
  activeEl?.scrollIntoView?.({
    behavior: "smooth",
    block: "nearest",
    inline: "center",
  })
}

interface NavigationTabItemProps {
  readonly tab: NavTabItem
  readonly isActive: boolean
  readonly canClose: boolean
  readonly navItems?: readonly NavSection[]
  readonly onClose: (e: React.MouseEvent, tab: NavTabItem) => void
  readonly onTogglePin: (tabId: string) => void
}

function NavigationTabItem({
  tab,
  isActive,
  canClose,
  navItems,
  onClose,
  onTogglePin,
}: NavigationTabItemProps) {
  const tabInfo = resolveTabInfo(tab.pathname, navItems)
  const tabTitle = tabInfo.title || tab.title
  const tabColor = tabInfo.color || tab.color
  const isHome = tab.pathname === "/"
  const isPinned = Boolean(tab.pinned) && !isHome

  function handleAuxClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.button === 1 && canClose) {
      onClose(e, tab)
    }
  }

  return (
    <div
      data-tab-active={isActive}
      onAuxClick={handleAuxClick}
      className={cn(
        "group relative flex shrink-0 items-center gap-1.5 overflow-hidden rounded-t-md px-3 text-xs transition-colors",
        isActive
          ? "h-[30px] border-x border-t border-border/80 bg-background font-semibold text-foreground"
          : "mb-px h-[28px] font-medium text-muted-foreground hover:bg-background/55 hover:text-foreground",
      )}
    >
      {/* Línea superior limpia de 2px solo en la pestaña activa */}
      {isActive && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary"
          style={tabColor ? { backgroundColor: tabColor } : undefined}
        />
      )}

      <Link
        to={tab.pathname}
        aria-current={isActive ? "page" : undefined}
        aria-label={tabTitle}
        className="flex min-w-0 items-center gap-1.5 rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {createElement(resolveTabIcon(tab.pathname, navItems), {
          className: cn(
            "size-3.5 shrink-0 transition-colors",
            isActive
              ? "text-primary"
              : "text-muted-foreground/75 group-hover:text-foreground",
          ),
          style: isActive && tabColor ? { color: tabColor } : undefined,
        })}

        <span className="max-w-44 truncate tracking-tight">{tabTitle}</span>
      </Link>

      {isPinned && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onTogglePin(tab.id)
          }}
          aria-label={`Desfijar pestaña ${tabTitle}`}
          title="Pestaña fijada (clic para desfijar)"
          className="ml-0.5 flex size-4 shrink-0 items-center justify-center rounded-xs text-muted-foreground/75 transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
        >
          <Pin className="size-2.5 fill-current" />
        </button>
      )}

      {canClose && !isPinned && (
        <button
          type="button"
          onClick={(e) => onClose(e, tab)}
          aria-label={`Cerrar pestaña ${tabTitle}`}
          title="Cerrar pestaña (o clic central)"
          className={cn(
            "-mr-1 ml-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-xs text-muted-foreground/60 transition-all hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-ring",
            isActive
              ? "opacity-75 hover:opacity-100"
              : "opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100",
          )}
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  )
}

export function NavigationTabs() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const navigate = useNavigate()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const user = useAuthStore((state) => state.user)
  const { navItems } = useAllowedNavItems()
  const userId = user?.id

  const [tabs, setTabs] = useState<NavTabItem[]>(() => loadInitialTabs(userId))
  const [prevPathname, setPrevPathname] = useState(pathname)
  const [prevUserId, setPrevUserId] = useState(userId)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  if (prevUserId !== userId) {
    setPrevUserId(userId)
    setTabs(loadInitialTabs(userId))
  }

  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setTabs((currentTabs) =>
      syncTabsOnPathChange(currentTabs, pathname, navItems),
    )
  }

  const activeTabPath = resolveActiveTabPath(tabs, pathname)
  const activeTab = tabs.find((t) => t.pathname === activeTabPath)

  const updateScrollShadows = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanScrollLeft(scrollLeft > 2)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2)
  }, [])

  useEffect(() => {
    saveTabsToStorage(userId, tabs)
  }, [tabs, userId])

  useEffect(() => {
    scrollActiveTabIntoView(scrollContainerRef.current)
    updateScrollShadows()
  }, [pathname, tabs.length, updateScrollShadows])

  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return

    updateScrollShadows()
    el.addEventListener("scroll", updateScrollShadows, { passive: true })

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => updateScrollShadows())
      observer.observe(el)
    }

    return () => {
      el.removeEventListener("scroll", updateScrollShadows)
      observer?.disconnect()
    }
  }, [updateScrollShadows])

  function closeTab(e: React.MouseEvent, tabToClose: NavTabItem) {
    e.preventDefault()
    e.stopPropagation()

    if (isProtectedTab(tabToClose) || tabs.length <= 1) return

    const newTabs = tabs.filter((t) => t.id !== tabToClose.id)
    setTabs(newTabs)

    if (activeTabPath === tabToClose.pathname) {
      const nextPath = getNextTabPathAfterClose(tabs, newTabs, tabToClose.id)
      if (nextPath) {
        void navigate({ to: nextPath })
      }
    }
  }

  function handleTogglePin(tabId: string) {
    setTabs((prev) => toggleTabPinned(prev, tabId))
  }

  function closeOtherTabs() {
    const nextTabs = computeOtherTabs(tabs, pathname, navItems)
    setTabs(nextTabs)
    if (!nextTabs.some((t) => t.pathname === activeTabPath)) {
      const fallback = nextTabs.at(-1)?.pathname ?? "/"
      void navigate({ to: fallback })
    }
  }

  function closeRightTabs() {
    if (!activeTabPath) return
    setTabs((prev) => computeTabsClosingRight(prev, activeTabPath))
  }

  function closeAllTabs() {
    const pinnedOnly = tabs.filter((t) => isProtectedTab(t))
    const nextTabs = pinnedOnly.length > 0 ? pinnedOnly : [DEFAULT_HOME_TAB]
    setTabs(nextTabs)
    if (!nextTabs.some((t) => t.pathname === activeTabPath)) {
      void navigate({ to: nextTabs[0]?.pathname ?? "/" })
    }
  }

  function scroll(direction: "left" | "right") {
    const offset = direction === "left" ? -180 : 180
    scrollContainerRef.current?.scrollBy({ left: offset, behavior: "smooth" })
  }

  function handleWheelScroll(e: React.WheelEvent<HTMLDivElement>) {
    const el = scrollContainerRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY
    }
  }

  const activeIndex = tabs.findIndex((t) => t.pathname === activeTabPath)
  const hasClosableRight =
    activeIndex !== -1 &&
    tabs.slice(activeIndex + 1).some((t) => !isProtectedTab(t))
  const hasClosableOthers = tabs.some(
    (t) => !isProtectedTab(t) && t.pathname !== activeTabPath,
  )
  const hasAnyClosable = tabs.some((t) => !isProtectedTab(t))

  return (
    <nav
      aria-label="Pestañas recientes"
      className="relative flex h-9 shrink-0 items-end justify-between gap-1 bg-muted/55 px-2.5 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:h-px before:bg-border/80 dark:bg-muted/30"
    >
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scroll("left")}
          aria-label="Desplazar pestañas a la izquierda"
          className="relative z-10 mb-1 flex size-6.5 shrink-0 items-center justify-center rounded-md border border-border/60 bg-card text-muted-foreground shadow-2xs transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronLeft className="size-3.5" />
        </button>
      )}

      {/* Tira de pestañas ancladas a la base, fusionando la activa con el lienzo de trabajo */}
      <div
        ref={scrollContainerRef}
        onWheel={handleWheelScroll}
        className="relative z-10 flex min-w-0 flex-1 items-end overflow-x-auto pt-1.5 scrollbar-none"
      >
        {tabs.map((tab, idx) => {
          const isCurrentActive = activeTabPath === tab.pathname
          const prevTab = idx > 0 ? tabs[idx - 1] : null
          const isPrevActive = prevTab
            ? activeTabPath === prevTab.pathname
            : false
          const showDivider = idx > 0 && !isCurrentActive && !isPrevActive

          return (
            <Fragment key={tab.id}>
              {showDivider && (
                <span
                  aria-hidden="true"
                  className="mx-0.5 mb-2 h-3.5 w-px shrink-0 bg-border/65"
                />
              )}
              <NavigationTabItem
                tab={tab}
                isActive={isCurrentActive}
                canClose={!isProtectedTab(tab) && tabs.length > 1}
                navItems={navItems}
                onClose={closeTab}
                onTogglePin={handleTogglePin}
              />
            </Fragment>
          )
        })}
      </div>

      {/* Acciones derechas limpias */}
      <div className="relative z-10 mb-1 ml-1 flex shrink-0 items-center gap-1">
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label="Desplazar pestañas a la derecha"
            className="flex size-6.5 shrink-0 items-center justify-center rounded-md border border-border/60 bg-card text-muted-foreground shadow-2xs transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronRight className="size-3.5" />
          </button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Opciones de pestañas"
                className="size-6.5 rounded-md text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground"
              />
            }
          >
            <MoreHorizontal className="size-3.5" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="min-w-52 rounded-xl border-border/70 bg-popover/98 p-1.5 text-xs shadow-lg"
          >
            {tabs.length > 1 && (
              <>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                    Pestañas abiertas ({tabs.length})
                  </DropdownMenuLabel>
                  <div className="max-h-48 overflow-y-auto">
                    {tabs.map((tab) => {
                      const info = resolveTabInfo(tab.pathname, navItems)
                      const label = info.title || tab.title
                      const color = info.color || tab.color
                      const isCurrent = tab.pathname === activeTabPath

                      return (
                        <DropdownMenuItem
                          key={`menu-${tab.id}`}
                          onClick={() => void navigate({ to: tab.pathname })}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs",
                            isCurrent &&
                              "bg-primary/10 font-semibold text-primary",
                          )}
                        >
                          {createElement(resolveTabIcon(tab.pathname, navItems), {
                            className:
                              "size-3.5 shrink-0 text-muted-foreground",
                            style: isCurrent && color ? { color } : undefined,
                          })}
                          <span className="flex-1 truncate">{label}</span>
                          {tab.pinned && (
                            <Pin className="size-3 shrink-0 text-primary/70" />
                          )}
                          {isCurrent && (
                            <Check className="size-3.5 shrink-0 text-primary" />
                          )}
                        </DropdownMenuItem>
                      )
                    })}
                  </div>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="my-1" />
              </>
            )}

            <DropdownMenuGroup>
              {activeTab && activeTab.pathname !== "/" && (
                <DropdownMenuItem
                  onClick={() => handleTogglePin(activeTab.id)}
                  className="cursor-pointer rounded-lg px-2 py-1.5 text-xs"
                >
                  {activeTab.pinned ? (
                    <>
                      <PinOff className="mr-1.5 size-3.5 text-muted-foreground" />
                      <span>Desfijar pestaña actual</span>
                    </>
                  ) : (
                    <>
                      <Pin className="mr-1.5 size-3.5 text-muted-foreground" />
                      <span>Fijar pestaña actual</span>
                    </>
                  )}
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={closeRightTabs}
                disabled={!hasClosableRight}
                className="cursor-pointer rounded-lg px-2 py-1.5 text-xs"
              >
                <ArrowRightToLine className="mr-1.5 size-3.5 text-muted-foreground" />
                <span>Cerrar pestañas a la derecha</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={closeOtherTabs}
                disabled={!hasClosableOthers}
                className="cursor-pointer rounded-lg px-2 py-1.5 text-xs"
              >
                <Layers className="mr-1.5 size-3.5 text-muted-foreground" />
                <span>Cerrar las demás</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="my-1" />

              <DropdownMenuItem
                onClick={closeAllTabs}
                disabled={!hasAnyClosable}
                variant="destructive"
                className="cursor-pointer rounded-lg px-2 py-1.5 text-xs text-destructive focus:text-destructive"
              >
                <X className="mr-1.5 size-3.5" />
                <span>Cerrar no fijadas</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  )
}
