import { useMemo, useState, type ComponentProps } from "react"
import { useRouterState } from "@tanstack/react-router"
import { FileSearch } from "lucide-react"

import { Button } from "@/shared/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/shared/components/ui/sidebar"
import { Skeleton } from "@/shared/components/ui/skeleton"
import { useAllowedNavItems } from "@/shared/hooks/use-allowed-nav-items"
import type { NavSection } from "@/shared/types/nav.types"
import { collectAllNavRoutes } from "@/shared/utils/nav.utils"

import { countMatchingItems, filterNavSections } from "./sidebar.utils"
import { SidebarBrand } from "./sidebar/SidebarBrand"
import { SidebarNavSection } from "./sidebar/SidebarNavSection"
import { SidebarSearch } from "./sidebar/SidebarSearch"
import { UserMenu } from "./UserMenu"

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  const [searchQuery, setSearchQuery] = useState("")
  const { navItems: sections, isLoading } = useAllowedNavItems()

  const trimmedQuery = searchQuery.trim()
  const isSearching = trimmedQuery.length > 0

  const filteredSections = useMemo(
    () => filterNavSections(sections, searchQuery),
    [sections, searchQuery],
  )

  const matchCount = useMemo(
    () => (isSearching ? countMatchingItems(filteredSections) : 0),
    [filteredSections, isSearching],
  )

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-sidebar-border bg-sidebar transition-all duration-200"
      {...props}
    >
      {/* ── Header: Marca + Búsqueda ── */}
      <SidebarHeader className="gap-2.5 border-b border-sidebar-border/70 px-3 pt-3 pb-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-2.5">
        <SidebarBrand />
        <SidebarSearch
          query={searchQuery}
          matchCount={matchCount}
          onQueryChange={setSearchQuery}
        />
      </SidebarHeader>

      {/* ── Contenido: Navegación ── */}
      <SidebarContent className="overflow-x-hidden px-2.5 py-2.5 scrollbar-thin group-data-[collapsible=icon]:px-2">
        <NavigationMenu
          sections={sections}
          filteredSections={filteredSections}
          isLoading={isLoading}
          searchQuery={searchQuery}
          isSearching={isSearching}
          onClearSearch={() => setSearchQuery("")}
        />
      </SidebarContent>

      {/* ── Footer: Usuario ── */}
      <SidebarFooter className="border-t border-sidebar-border/70 bg-sidebar p-2 group-data-[collapsible=icon]:p-1.5">
        <UserMenu />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}

function NavigationMenu({
  sections,
  filteredSections,
  isLoading,
  searchQuery,
  isSearching,
  onClearSearch,
}: Readonly<{
  sections: NavSection[]
  filteredSections: NavSection[]
  isLoading: boolean
  searchQuery: string
  isSearching: boolean
  onClearSearch: () => void
}>) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const allCandidateRoutes = useMemo(
    () => collectAllNavRoutes(sections),
    [sections],
  )

  if (isLoading && (!sections || sections.length === 0)) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4 p-2">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-16 rounded bg-sidebar-accent/70" />
          <Skeleton className="h-8 w-full rounded-lg bg-sidebar-accent/70" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-24 rounded bg-sidebar-accent/70" />
          <Skeleton className="h-8 w-full rounded-lg bg-sidebar-accent/70" />
          <Skeleton className="ml-3 h-7 w-5/6 rounded-lg bg-sidebar-accent/60" />
          <Skeleton className="ml-3 h-7 w-4/6 rounded-lg bg-sidebar-accent/60" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-20 rounded bg-sidebar-accent/70" />
          <Skeleton className="h-8 w-full rounded-lg bg-sidebar-accent/70" />
          <Skeleton className="ml-3 h-7 w-3/4 rounded-lg bg-sidebar-accent/60" />
        </div>
      </div>
    )
  }

  if (filteredSections.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-sidebar-accent text-sidebar-foreground/75 ring-1 ring-sidebar-border">
          <FileSearch className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-sidebar-accent-foreground">
            Sin resultados
          </p>
          <p className="max-w-[180px] text-[11.5px] leading-snug text-sidebar-foreground/65">
            No encontramos ningún menú para &ldquo;{searchQuery}&rdquo;
          </p>
        </div>
        <Button
          variant="outline"
          size="xs"
          onClick={onClearSearch}
          className="mt-1 rounded-lg border-sidebar-border bg-sidebar-accent/60 text-xs text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          Limpiar búsqueda
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2.5 pb-2 group-data-[collapsible=icon]:gap-1.5">
      {filteredSections.map((section, idx) => (
        <SidebarNavSection
          key={
            section.id
              ? `${section.id}-${section.title}`
              : section.code || section.title
          }
          section={section}
          pathname={pathname}
          allCandidateRoutes={allCandidateRoutes}
          isSearching={isSearching}
          searchQuery={searchQuery}
          withSeparator={idx > 0}
        />
      ))}
    </div>
  )
}
