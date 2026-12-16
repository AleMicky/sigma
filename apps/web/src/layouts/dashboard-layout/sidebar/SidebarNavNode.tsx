import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { ChevronRight, FileText, Folder, FolderOpen } from "lucide-react"

import { isPathActive } from "@/app/config"
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/shared/components/ui/dropdown-menu"
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/shared/components/ui/sidebar"
import { cn } from "@/shared/lib/utils"
import type { NavNode } from "@/shared/types/nav.types"
import { isNavNodeActive } from "@/shared/utils/nav.utils"

import {
  buildSubtleActiveSurfaceStyle,
  getNavNodeKey,
  isNumericBadge,
} from "../sidebar.utils"
import { HighlightedLabel } from "./HighlightedLabel"

function NavNodeBadge({
  badge,
  effectiveColor,
  size = "sm",
}: Readonly<{
  badge: string | number
  effectiveColor?: string | null
  size?: "sm" | "xs"
}>) {
  const isNumeric = isNumericBadge(badge)
  const isCustomColor =
    !isNumeric && typeof badge === "string" && Boolean(effectiveColor)

  return (
    <span
      className={cn(
        "ml-auto shrink-0 px-1.5 py-0.2 font-bold uppercase tracking-tight",
        size === "sm" ? "rounded-md text-[9.5px]" : "rounded text-[9px]",
        isNumeric
          ? "border border-amber-500/40 bg-amber-500/20 text-amber-300 tabular-nums"
          : "border border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground",
      )}
      style={
        isCustomColor
          ? {
              backgroundColor: `color-mix(in oklab, ${effectiveColor} 22%, var(--sidebar-accent))`,
              borderColor: `color-mix(in oklab, ${effectiveColor} 40%, var(--sidebar-border))`,
            }
          : undefined
      }
    >
      {badge}
    </span>
  )
}

function useNavNodeExpanded(isActive: boolean, isSearching: boolean) {
  const [isOpen, setIsOpen] = useState(isActive || isSearching)
  const [prevIsActive, setPrevIsActive] = useState(isActive)
  const [prevSearching, setPrevSearching] = useState(isSearching)

  if (prevIsActive !== isActive) {
    setPrevIsActive(isActive)
    if (isActive) {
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

function NavNodeFolderItem({
  node,
  depth = 0,
  pathname,
  allCandidateRoutes,
  isSearching = false,
  searchQuery = "",
  effectiveColor,
}: Readonly<{
  node: NavNode
  depth?: number
  pathname: string
  allCandidateRoutes: string[]
  isSearching?: boolean
  searchQuery?: string
  effectiveColor?: string | null
}>) {
  const isChildActive = Boolean(
    node.children?.some((child) =>
      isNavNodeActive(pathname, child, allCandidateRoutes),
    ),
  )
  const isSelfActive = node.to
    ? isPathActive(pathname, node.to, allCandidateRoutes)
    : false
  const isActive = isSelfActive || isChildActive
  const [isOpen, setIsOpen] = useNavNodeExpanded(isActive, isSearching)

  const NodeIcon = node.icon || (isOpen ? FolderOpen : Folder)

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive && !isOpen}
        tooltip={node.title}
        onClick={() => setIsOpen(!isOpen)}
        title={node.title}
        className={cn(
          "group relative flex items-center justify-between rounded-lg px-2.5 font-medium transition-colors",
          depth === 0 ? "h-8 text-[12.5px]" : "h-7.5 text-[12px]",
          isActive && !isOpen
            ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground ring-1 ring-sidebar-border/80"
            : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
        )}
        style={
          isActive && !isOpen
            ? buildSubtleActiveSurfaceStyle(effectiveColor)
            : undefined
        }
      >
        <div className="flex min-w-0 items-center gap-2">
          <NodeIcon
            className={cn(
              "shrink-0 transition-colors",
              depth === 0 ? "size-3.5" : "size-3",
              isActive
                ? "text-sidebar-primary"
                : "text-sidebar-foreground/60 group-hover:text-sidebar-accent-foreground",
            )}
            style={effectiveColor ? { color: effectiveColor } : undefined}
          />
          <HighlightedLabel
            text={node.title}
            query={searchQuery}
            className="truncate"
          />
        </div>

        <div className="ml-1 flex shrink-0 items-center gap-1">
          {isChildActive && !isOpen && (
            <span
              className="size-1.5 rounded-full bg-sidebar-primary"
              style={
                effectiveColor ? { backgroundColor: effectiveColor } : undefined
              }
            />
          )}
          <ChevronRight
            className={cn(
              "size-3 shrink-0 text-sidebar-foreground/55 transition-transform duration-150 group-hover:text-sidebar-accent-foreground",
              isOpen && "rotate-90 text-sidebar-accent-foreground",
            )}
          />
        </div>
      </SidebarMenuButton>

      {isOpen && node.children && (
        <SidebarMenuSub className="relative mt-0.5 ml-3.5 gap-0.5 border-l border-sidebar-border/80 pl-2.5 transition-all">
          {node.children.map((child) => (
            <SidebarNavNode
              key={getNavNodeKey(child)}
              node={child}
              depth={depth + 1}
              pathname={pathname}
              allCandidateRoutes={allCandidateRoutes}
              isSearching={isSearching}
              searchQuery={searchQuery}
              parentColor={effectiveColor}
            />
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  )
}

function NavNodeRootLeafItem({
  node,
  pathname,
  allCandidateRoutes,
  searchQuery = "",
  effectiveColor,
}: Readonly<{
  node: NavNode
  pathname: string
  allCandidateRoutes: string[]
  searchQuery?: string
  effectiveColor?: string | null
}>) {
  const isSelfActive = node.to
    ? isPathActive(pathname, node.to, allCandidateRoutes)
    : false
  const NodeIcon = node.icon || FileText

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isSelfActive}
        tooltip={node.title}
        render={node.to ? <Link to={node.to} /> : undefined}
        title={node.title}
        className={cn(
          "group relative h-8 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors",
          isSelfActive
            ? "border border-sidebar-border/80 bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-2xs hover:bg-sidebar-accent/90 hover:text-sidebar-accent-foreground"
            : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
        )}
        style={
          isSelfActive
            ? buildSubtleActiveSurfaceStyle(effectiveColor)
            : undefined
        }
      >
        {isSelfActive && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 left-0 w-0.75 rounded-r-full bg-sidebar-primary"
            style={
              effectiveColor ? { backgroundColor: effectiveColor } : undefined
            }
          />
        )}
        <NodeIcon
          className={cn(
            "size-3.5 shrink-0 transition-colors",
            isSelfActive
              ? "text-sidebar-primary"
              : "text-sidebar-foreground/60 group-hover:text-sidebar-accent-foreground",
          )}
          style={effectiveColor ? { color: effectiveColor } : undefined}
        />
        <HighlightedLabel
          text={node.title}
          query={searchQuery}
          className="flex-1 truncate text-left"
        />

        {node.badge && (
          <NavNodeBadge
            badge={node.badge}
            effectiveColor={effectiveColor}
            size="sm"
          />
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function NavNodeSubLeafItem({
  node,
  pathname,
  allCandidateRoutes,
  searchQuery = "",
  effectiveColor,
}: Readonly<{
  node: NavNode
  pathname: string
  allCandidateRoutes: string[]
  searchQuery?: string
  effectiveColor?: string | null
}>) {
  const isSelfActive = node.to
    ? isPathActive(pathname, node.to, allCandidateRoutes)
    : false
  const NodeIcon = node.icon || FileText

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        isActive={isSelfActive}
        render={node.to ? <Link to={node.to} /> : undefined}
        title={node.title}
        className={cn(
          "group relative h-7 rounded-lg px-2 text-[11.5px] font-medium transition-colors",
          isSelfActive
            ? "border border-sidebar-border/70 bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
        )}
        style={
          isSelfActive
            ? buildSubtleActiveSurfaceStyle(effectiveColor)
            : undefined
        }
      >
        {isSelfActive && (
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-0 w-0.75 rounded-r-full bg-sidebar-primary"
            style={
              effectiveColor ? { backgroundColor: effectiveColor } : undefined
            }
          />
        )}
        <NodeIcon
          className={cn(
            "size-3 shrink-0 transition-colors",
            isSelfActive
              ? "text-sidebar-primary"
              : "text-sidebar-foreground/60 group-hover:text-sidebar-accent-foreground",
          )}
          style={effectiveColor ? { color: effectiveColor } : undefined}
        />
        <HighlightedLabel
          text={node.title}
          query={searchQuery}
          className="flex-1 truncate text-left"
        />

        {node.badge && (
          <NavNodeBadge
            badge={node.badge}
            effectiveColor={effectiveColor}
            size="xs"
          />
        )}
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}

export function SidebarNavNode({
  node,
  depth = 0,
  pathname,
  allCandidateRoutes,
  isSearching = false,
  searchQuery = "",
  parentColor,
}: Readonly<{
  node: NavNode
  depth?: number
  pathname: string
  allCandidateRoutes: string[]
  isSearching?: boolean
  searchQuery?: string
  parentColor?: string | null
}>) {
  const effectiveColor = node.color || parentColor
  const hasChildren = Boolean(node.children && node.children.length > 0)

  if (hasChildren && node.children) {
    return (
      <NavNodeFolderItem
        node={node}
        depth={depth}
        pathname={pathname}
        allCandidateRoutes={allCandidateRoutes}
        isSearching={isSearching}
        searchQuery={searchQuery}
        effectiveColor={effectiveColor}
      />
    )
  }

  if (depth === 0) {
    return (
      <NavNodeRootLeafItem
        node={node}
        pathname={pathname}
        allCandidateRoutes={allCandidateRoutes}
        searchQuery={searchQuery}
        effectiveColor={effectiveColor}
      />
    )
  }

  return (
    <NavNodeSubLeafItem
      node={node}
      pathname={pathname}
      allCandidateRoutes={allCandidateRoutes}
      searchQuery={searchQuery}
      effectiveColor={effectiveColor}
    />
  )
}

/* ───────────────── Nodo recursivo (dropdown colapsado) ───────────────── */

function DropdownSubmenuNode({
  node,
  pathname,
  allCandidateRoutes,
  effectiveColor,
}: Readonly<{
  node: NavNode
  pathname: string
  allCandidateRoutes: string[]
  effectiveColor?: string | null
}>) {
  const isAnyDescendantActive = isNavNodeActive(
    pathname,
    node,
    allCandidateRoutes,
  )
  const NodeIcon = node.icon || Folder

  return (
    <DropdownMenuSub key={getNavNodeKey(node)}>
      <DropdownMenuSubTrigger
        className={cn(
          "flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors",
          isAnyDescendantActive
            ? "bg-primary/10 font-semibold text-primary"
            : "text-foreground/80 hover:bg-accent",
        )}
        style={
          isAnyDescendantActive && effectiveColor
            ? { backgroundColor: `${effectiveColor}18`, color: effectiveColor }
            : undefined
        }
      >
        <NodeIcon
          className={cn(
            "size-3.5 shrink-0",
            isAnyDescendantActive ? "text-primary" : "text-muted-foreground",
          )}
          style={effectiveColor ? { color: effectiveColor } : undefined}
        />
        <span className="flex-1 truncate text-left">{node.title}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-44 rounded-2xl border-border/60 bg-popover/95 p-1.5 shadow-xl backdrop-blur-md">
        {node.children?.map((child) => (
          <DropdownRecursiveNode
            key={getNavNodeKey(child)}
            node={child}
            pathname={pathname}
            allCandidateRoutes={allCandidateRoutes}
            parentColor={effectiveColor}
          />
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function DropdownLeafNode({
  node,
  pathname,
  allCandidateRoutes,
  effectiveColor,
}: Readonly<{
  node: NavNode
  pathname: string
  allCandidateRoutes: string[]
  effectiveColor?: string | null
}>) {
  const isSelfActive = node.to
    ? isPathActive(pathname, node.to, allCandidateRoutes)
    : false
  const NodeIcon = node.icon || FileText

  return (
    <DropdownMenuItem
      key={getNavNodeKey(node)}
      render={node.to ? <Link to={node.to} /> : undefined}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors",
        isSelfActive
          ? "bg-primary/10 font-semibold text-primary"
          : "text-foreground/80 hover:bg-accent",
      )}
      style={
        isSelfActive && effectiveColor
          ? { backgroundColor: `${effectiveColor}18`, color: effectiveColor }
          : undefined
      }
    >
      <NodeIcon
        className={cn(
          "size-3.5 shrink-0",
          isSelfActive ? "text-primary" : "text-muted-foreground",
        )}
        style={effectiveColor ? { color: effectiveColor } : undefined}
      />
      <span className="truncate">{node.title}</span>
    </DropdownMenuItem>
  )
}

export function DropdownRecursiveNode({
  node,
  pathname,
  allCandidateRoutes,
  parentColor,
}: Readonly<{
  node: NavNode
  pathname: string
  allCandidateRoutes: string[]
  parentColor?: string | null
}>) {
  const effectiveColor = node.color || parentColor
  const hasChildren = Boolean(node.children && node.children.length > 0)

  if (hasChildren && node.children) {
    return (
      <DropdownSubmenuNode
        node={node}
        pathname={pathname}
        allCandidateRoutes={allCandidateRoutes}
        effectiveColor={effectiveColor}
      />
    )
  }

  return (
    <DropdownLeafNode
      node={node}
      pathname={pathname}
      allCandidateRoutes={allCandidateRoutes}
      effectiveColor={effectiveColor}
    />
  )
}
