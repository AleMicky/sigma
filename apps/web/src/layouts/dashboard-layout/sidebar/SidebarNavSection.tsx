import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { ChevronDown, Folder, LayoutDashboard } from "lucide-react"

import { isPathActive } from "@/app/config"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/shared/components/ui/sidebar"
import { cn } from "@/shared/lib/utils"
import type { NavSection } from "@/shared/types/nav.types"
import { isNavNodeActive } from "@/shared/utils/nav.utils"

import {
  buildSubtleActiveSurfaceStyle,
  getNavNodeKey,
} from "../sidebar.utils"
import { HighlightedLabel } from "./HighlightedLabel"
import { DropdownRecursiveNode, SidebarNavNode } from "./SidebarNavNode"

function checkIsSectionActive(
  pathname: string,
  section: NavSection,
  allCandidateRoutes: string[],
): boolean {
  if (section.to && isPathActive(pathname, section.to, allCandidateRoutes)) {
    return true
  }
  return Boolean(
    section.children?.some((child) =>
      isNavNodeActive(pathname, child, allCandidateRoutes),
    ),
  )
}

function useSectionExpanded(isSectionActive: boolean, isSearching: boolean) {
  const [isOpen, setIsOpen] = useState(true)
  const [prevActive, setPrevActive] = useState(isSectionActive)
  const [prevSearching, setPrevSearching] = useState(isSearching)

  if (prevActive !== isSectionActive) {
    setPrevActive(isSectionActive)
    if (isSectionActive) {
      setIsOpen(true)
    }
  }

  if (prevSearching !== isSearching) {
    setPrevSearching(isSearching)
    if (isSearching) {
      setIsOpen(true)
    }
  }

  return [isOpen, setIsOpen] as const
}

function NavSectionDirectLink({
  section,
  pathname,
  allCandidateRoutes,
  searchQuery = "",
  withSeparator = false,
}: Readonly<{
  section: NavSection
  pathname: string
  allCandidateRoutes: string[]
  searchQuery?: string
  withSeparator?: boolean
}>) {
  const to = section.to ?? ""
  const isSelfActive = isPathActive(pathname, to, allCandidateRoutes)
  const SectionIcon = section.icon || LayoutDashboard
  const color = section.color

  return (
    <SidebarGroup
      className={cn(
        "p-0",
        withSeparator && "border-t border-sidebar-border/45 pt-2.5",
      )}
    >
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={isSelfActive}
              tooltip={section.title}
              render={<Link to={to} />}
              title={section.title}
              className={cn(
                "group relative h-8 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors",
                isSelfActive
                  ? "border border-sidebar-border/80 bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-2xs hover:bg-sidebar-accent/90 hover:text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
              )}
              style={
                isSelfActive ? buildSubtleActiveSurfaceStyle(color) : undefined
              }
            >
              {isSelfActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-0 w-0.75 rounded-r-full bg-sidebar-primary"
                  style={color ? { backgroundColor: color } : undefined}
                />
              )}
              <SectionIcon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isSelfActive
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/65 group-hover:text-sidebar-accent-foreground",
                )}
                style={color ? { color } : undefined}
              />
              <HighlightedLabel
                text={section.title}
                query={searchQuery}
                className="truncate"
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function NavSectionCollapsed({
  section,
  pathname,
  allCandidateRoutes,
}: Readonly<{
  section: NavSection
  pathname: string
  allCandidateRoutes: string[]
}>) {
  const isSectionActive = checkIsSectionActive(
    pathname,
    section,
    allCandidateRoutes,
  )
  const SectionIcon = section.icon || Folder
  const color = section.color

  return (
    <SidebarGroup className="p-0">
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    isActive={isSectionActive}
                    tooltip={section.title}
                    className={cn(
                      "group relative h-8 rounded-lg transition-colors",
                      isSectionActive
                        ? "border border-sidebar-border/85 bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-2xs hover:bg-sidebar-accent/90 hover:text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                    )}
                    style={
                      isSectionActive
                        ? buildSubtleActiveSurfaceStyle(color)
                        : undefined
                    }
                  />
                }
              >
                <SectionIcon
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    isSectionActive
                      ? "text-sidebar-primary"
                      : "text-sidebar-foreground/65 group-hover:text-sidebar-accent-foreground",
                  )}
                  style={color ? { color } : undefined}
                />
                <span className="truncate">{section.title}</span>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                side="right"
                align="start"
                sideOffset={8}
                className="min-w-52 rounded-xl border-border/60 bg-popover/98 p-1.5 text-xs shadow-lg"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center gap-2 px-2 py-1 font-heading text-xs font-bold text-foreground">
                    <SectionIcon
                      className="size-3.5 shrink-0 text-primary"
                      style={color ? { color } : undefined}
                    />
                    <span className="truncate">{section.title}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1" />
                  <div className="flex flex-col gap-0.5">
                    {section.children?.map((child) => (
                      <DropdownRecursiveNode
                        key={getNavNodeKey(child)}
                        node={child}
                        pathname={pathname}
                        allCandidateRoutes={allCandidateRoutes}
                        parentColor={color}
                      />
                    ))}
                  </div>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function NavSectionExpanded({
  section,
  pathname,
  allCandidateRoutes,
  isSearching = false,
  searchQuery = "",
  withSeparator = false,
}: Readonly<{
  section: NavSection
  pathname: string
  allCandidateRoutes: string[]
  isSearching?: boolean
  searchQuery?: string
  withSeparator?: boolean
}>) {
  const isSectionActive = checkIsSectionActive(
    pathname,
    section,
    allCandidateRoutes,
  )
  const [isOpen, setIsOpen] = useSectionExpanded(isSectionActive, isSearching)

  return (
    <SidebarGroup
      className={cn(
        "p-0",
        withSeparator && "border-t border-sidebar-border/45 pt-2.5",
      )}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="group/section mb-1 flex h-6 w-full items-center justify-between gap-1.5 rounded-md px-2 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/45 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:hidden"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full transition-transform duration-200 group-hover/section:scale-125"
            style={{
              backgroundColor: section.color || "var(--sidebar-primary)",
            }}
          />
          <HighlightedLabel
            text={section.title}
            query={searchQuery}
            className="truncate"
          />
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {isSectionActive && !isOpen && (
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-sidebar-primary"
              style={
                section.color ? { backgroundColor: section.color } : undefined
              }
            />
          )}
          <ChevronDown
            className={cn(
              "size-3 text-sidebar-foreground/45 transition-all duration-150 group-hover/section:text-sidebar-accent-foreground",
              !isOpen && "-rotate-90 text-sidebar-foreground/70",
            )}
          />
        </span>
      </button>

      {isOpen && (
        <SidebarGroupContent>
          <SidebarMenu className="gap-0.5">
            {section.children?.map((child) => (
              <SidebarNavNode
                key={getNavNodeKey(child)}
                node={child}
                depth={0}
                pathname={pathname}
                allCandidateRoutes={allCandidateRoutes}
                isSearching={isSearching}
                searchQuery={searchQuery}
                parentColor={section.color}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      )}
    </SidebarGroup>
  )
}

export function SidebarNavSection({
  section,
  pathname,
  allCandidateRoutes,
  isSearching = false,
  searchQuery = "",
  withSeparator = false,
}: Readonly<{
  section: NavSection
  pathname: string
  allCandidateRoutes: string[]
  isSearching?: boolean
  searchQuery?: string
  withSeparator?: boolean
}>) {
  const { state } = useSidebar()
  const hasChildren = Boolean(section.children && section.children.length > 0)

  if (!hasChildren && section.to) {
    return (
      <NavSectionDirectLink
        section={section}
        pathname={pathname}
        allCandidateRoutes={allCandidateRoutes}
        searchQuery={searchQuery}
        withSeparator={state !== "collapsed" && withSeparator}
      />
    )
  }

  if (state === "collapsed") {
    return (
      <NavSectionCollapsed
        section={section}
        pathname={pathname}
        allCandidateRoutes={allCandidateRoutes}
      />
    )
  }

  return (
    <NavSectionExpanded
      section={section}
      pathname={pathname}
      allCandidateRoutes={allCandidateRoutes}
      isSearching={isSearching}
      searchQuery={searchQuery}
      withSeparator={withSeparator}
    />
  )
}
