import { useRef } from "react"
import { Search, X } from "lucide-react"

import { Button } from "@/shared/components/ui/button"
import { SidebarInput, useSidebar } from "@/shared/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip"
import { cn } from "@/shared/lib/utils"

export function SidebarSearch({
  query,
  matchCount,
  onQueryChange,
}: Readonly<{
  query: string
  matchCount: number
  onQueryChange: (q: string) => void
}>) {
  const { state, setOpen } = useSidebar()
  const inputRef = useRef<HTMLInputElement>(null)
  const hasQuery = query.trim().length > 0

  if (state === "collapsed") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Buscar menú"
              className="mx-auto size-8 rounded-lg text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              onClick={() => {
                setOpen(true)
                setTimeout(() => inputRef.current?.focus(), 150)
              }}
            />
          }
        >
          <Search className="size-4" />
        </TooltipTrigger>
        <TooltipContent side="right" align="center" className="text-xs font-medium">
          Buscar menú
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div className="relative group-data-[collapsible=icon]:hidden">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-sidebar-foreground/55" />
      <SidebarInput
        ref={inputRef}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault()
            onQueryChange("")
            inputRef.current?.blur()
          }
        }}
        placeholder="Buscar menú…"
        aria-label="Buscar menú"
        className={cn(
          "h-8 rounded-lg border-sidebar-border bg-sidebar-accent/55 pl-8 text-xs text-sidebar-accent-foreground shadow-none transition-all placeholder:text-sidebar-foreground/50 focus-visible:border-sidebar-ring focus-visible:bg-sidebar-accent focus-visible:ring-1 focus-visible:ring-sidebar-ring",
          hasQuery ? "pr-15" : "pr-3",
        )}
      />

      {hasQuery && (
        <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
          <span
            aria-live="polite"
            title={`${matchCount} ${matchCount === 1 ? "coincidencia" : "coincidencias"}`}
            className="rounded bg-sidebar-primary/20 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-sidebar-accent-foreground tabular-nums ring-1 ring-sidebar-primary/30"
          >
            {matchCount}
          </span>
          <button
            type="button"
            onClick={() => {
              onQueryChange("")
              inputRef.current?.focus()
            }}
            aria-label="Limpiar búsqueda del menú"
            title="Limpiar búsqueda"
            className="rounded-md p-0.5 text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
