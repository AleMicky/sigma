import { useEffect, useState } from "react"
import { useIsFetching, useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangle,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  WifiOff,
} from "lucide-react"

import { parseApiError } from "@/shared/api/errors"
import { RefreshButton } from "@/shared/components/refresh-button"
import { ThemeToggle } from "@/shared/components/theme-toggle"
import { Button } from "@/shared/components/ui/button"
import { SidebarTrigger } from "@/shared/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip"

import { AppBreadcrumb } from "./AppBreadcrumb"
import { CommandPalette } from "./CommandPalette"

function isAppleDevice(): boolean {
  if (typeof navigator === "undefined") return false
  const platform =
    (
      navigator as Navigator & {
        userAgentData?: { platform?: string }
      }
    ).userAgentData?.platform ??
    navigator.platform ??
    ""

  return /mac|iphone|ipad|ipod/i.test(platform)
}

export function AppHeader() {
  const queryClient = useQueryClient()
  const isFetching = useIsFetching() > 0
  const [commandOpen, setCommandOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isBrowserOnline, setIsBrowserOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  )
  const [hasServerError, setHasServerError] = useState(false)
  const [isManualRefreshing, setIsManualRefreshing] = useState(false)
  const [isMac] = useState(isAppleDevice)

  const commandShortcut = isMac ? "⌘K" : "Ctrl+K"
  const sidebarShortcut = isMac ? "⌘B" : "Ctrl+B"

  // Escuchar atajo global ⌘K o Ctrl+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Escuchar estado online/offline del navegador
  useEffect(() => {
    function handleOnline() {
      setIsBrowserOnline(true)
    }
    function handleOffline() {
      setIsBrowserOnline(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  // Derivar estado de disponibilidad del servidor desde errores 5xx / de red en React Query
  useEffect(() => {
    const queryCache = queryClient.getQueryCache()
    let active = true
    let scheduled = false

    function syncConnectionState() {
      if (!active) return
      const unavailable = queryCache
        .findAll()
        .filter((query) => query.state.status === "error")
        .some((query) => {
          const error = query.state.error
          if (!error) return false
          const apiError = parseApiError(error)
          return apiError.status === undefined || apiError.status >= 500
        })

      setHasServerError(unavailable)
    }

    function scheduleSync() {
      if (scheduled || !active) return
      scheduled = true
      queueMicrotask(() => {
        scheduled = false
        syncConnectionState()
      })
    }

    syncConnectionState()
    const unsubscribe = queryCache.subscribe((event) => {
      if (
        event.type === "updated" ||
        event.type === "removed" ||
        event.type === "added"
      ) {
        scheduleSync()
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [queryClient])

  // Sincronizar estado de pantalla completa
  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen()
    } else {
      void document.exitFullscreen()
    }
  }

  async function handleRefresh() {
    setIsManualRefreshing(true)
    try {
      await queryClient.invalidateQueries()
    } finally {
      setIsManualRefreshing(false)
    }
  }

  const serverUnavailable = isBrowserOnline && hasServerError

  return (
    <>
      <header className="relative z-10 flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border/75 bg-card px-3 sm:px-4">
        {/* Bloque izquierdo: Trigger del sidebar + Migas de pan */}
        <div className="flex min-w-0 items-center gap-2 overflow-hidden">
          <SidebarTrigger
            title={`Alternar menú lateral (${sidebarShortcut})`}
            className="-ml-1 size-7.5 shrink-0 rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          />
          <div className="h-3.5 w-px shrink-0 bg-border/80" />
          <AppBreadcrumb />
        </div>

        {/* Bloque derecho: Alertas por excepción + Buscador limpio + Utilidades */}
        <div className="flex shrink-0 items-center gap-1">
          {isManualRefreshing && (
            <div
              role="status"
              aria-live="polite"
              className="mr-1 hidden h-7.5 items-center gap-1.5 rounded-md bg-primary/10 px-2.5 text-xs font-semibold text-primary ring-1 ring-primary/20 md:inline-flex"
            >
              <Loader2 className="size-3.5 animate-spin text-primary" />
              <span>Sincronizando…</span>
            </div>
          )}

          {!isBrowserOnline && (
            <div
              role="status"
              aria-live="polite"
              className="mr-1 inline-flex h-7.5 items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-semibold text-destructive"
            >
              <WifiOff className="size-3.5" />
              <span>Sin conexión</span>
            </div>
          )}

          {serverUnavailable && (
            <div
              role="status"
              aria-live="polite"
              className="mr-1 inline-flex h-7.5 items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-semibold text-destructive"
            >
              <AlertTriangle className="size-3.5" />
              <span>Servidor no disponible</span>
            </div>
          )}

          {/* Buscador global: botón en móvil/tablet + disparador compacto sin truncado en escritorio */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Abrir paleta de comandos"
                  className="size-7.5 rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
                />
              }
            >
              <Search className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="bottom">
              Buscar ({commandShortcut})
            </TooltipContent>
          </Tooltip>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen(true)}
            aria-label="Abrir paleta de comandos"
            className="hidden h-7.5 w-40 items-center justify-between gap-2 rounded-md border-border/80 bg-muted/40 px-2.5 text-xs font-normal text-muted-foreground shadow-none transition-colors hover:border-border hover:bg-muted/75 hover:text-foreground lg:inline-flex"
          >
            <span className="flex items-center gap-1.5">
              <Search className="size-3.5 shrink-0 text-muted-foreground/80" />
              <span>Buscar…</span>
            </span>
            <kbd className="rounded border border-border/80 bg-card px-1.5 py-0.5 font-sans text-[10px] leading-none font-medium text-muted-foreground">
              {commandShortcut}
            </kbd>
          </Button>

          <div className="mx-1 hidden h-3.5 w-px shrink-0 bg-border/80 sm:block" />

          <RefreshButton
            variant="ghost"
            size="icon-sm"
            tooltip="Sincronizar datos"
            isRefreshing={isFetching}
            onRefresh={handleRefresh}
            iconClassName="size-3.5"
            className="size-7.5 rounded-md p-0 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          />

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen
                      ? "Salir de pantalla completa"
                      : "Pantalla completa"
                  }
                  className="hidden size-7.5 rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
                />
              }
            >
              {isFullscreen ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            </TooltipContent>
          </Tooltip>

          <ThemeToggle className="size-7.5 rounded-md [&_svg]:size-3.5" />
        </div>
      </header>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  )
}
