import { ChevronsUpDown, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react"
import { useNavigate } from "@tanstack/react-router"
import { useTheme } from "@/app/providers/theme-context"

import { routes } from "@/app/config"
import { useAuthStore } from "@/app/store/auth.store"
import { useLogout } from "@/modules/auth/api/auth.mutations"
import {
  Avatar,
  AvatarFallback,
} from "@/shared/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/shared/components/ui/sidebar"
import { cn } from "@/shared/lib/utils"

import { formatUserRoleLabel } from "./sidebar.utils"

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function UserMenu() {
  const navigate = useNavigate()
  const { isMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const user = useAuthStore((state) => state.user)
  const logoutMutation = useLogout()

  const displayName = user?.name || user?.username || "Usuario"
  const subtitle = formatUserRoleLabel(user?.roles?.[0])
  const formattedRoles = (user?.roles ?? [])
    .map((role) => formatUserRoleLabel(role))
    .filter(Boolean)
  const initials = getInitials(displayName)

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync()
    } catch {
      // useLogout ya mostró un aviso no bloqueante y limpió la sesión local.
    } finally {
      await navigate({ to: "/login" })
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={displayName}
                aria-label={`Menú de usuario: ${displayName}`}
                className="group h-10 rounded-lg px-2 transition-colors hover:bg-sidebar-accent/75 data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
              />
            }
          >
            <div className="relative shrink-0">
              <Avatar className="size-7.5 rounded-lg border border-sidebar-border shadow-2xs group-data-[collapsible=icon]:size-7.5">
                <AvatarFallback className="rounded-lg bg-sidebar-primary/20 font-heading text-[11px] font-bold text-sidebar-accent-foreground ring-1 ring-inset ring-sidebar-primary/35">
                  {initials || "U"}
                </AvatarFallback>
              </Avatar>
              <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
            </div>
            <div className="grid flex-1 gap-0.5 text-left leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate text-xs font-semibold text-sidebar-accent-foreground">
                {displayName}
              </span>
              {subtitle && (
                <span className="truncate text-[10.5px] font-medium text-sidebar-foreground/60">
                  {subtitle}
                </span>
              )}
            </div>
            <ChevronsUpDown className="ml-auto size-3.5 text-sidebar-foreground/50 transition-colors group-hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-xl border-border/60 bg-popover/98 p-1.5 text-xs shadow-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={8}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-2.5 font-normal">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 rounded-xl border border-primary/25 shadow-xs">
                    <AvatarFallback className="rounded-xl bg-primary/15 font-heading text-xs font-bold text-primary">
                      {initials || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {displayName}
                    </span>
                    {user?.email && (
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    )}
                    <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-medium text-success">
                      <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                      <span className="truncate">
                        {formattedRoles.length > 0
                          ? formattedRoles.join(" · ")
                          : "Sesión activa"}
                      </span>
                    </div>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-1.5" />
            
            {/* Quick Theme Switcher Inside Dropdown */}
            <div className="px-2 py-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5 px-0.5">
                Tema de Apariencia
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted/50 p-1 border border-border/40">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  aria-label="Tema claro"
                  aria-pressed={theme === "light"}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-medium transition-all",
                    theme === "light"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sun className="size-3.5 text-amber-500" />
                  <span>Claro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  aria-label="Tema oscuro"
                  aria-pressed={theme === "dark"}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-medium transition-all",
                    theme === "dark"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Moon className="size-3.5 text-sky-400" />
                  <span>Oscuro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("system")}
                  aria-label="Tema automático (según el sistema)"
                  aria-pressed={theme === "system"}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-medium transition-all",
                    theme === "system"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Monitor className="size-3.5 text-muted-foreground" />
                  <span>Auto</span>
                </button>
              </div>
            </div>

            <DropdownMenuSeparator className="my-1.5" />
            <DropdownMenuGroup className="gap-1">
              <DropdownMenuItem
                className="rounded-xl cursor-pointer text-xs font-medium py-2 px-2.5 hover:bg-sidebar-accent transition-colors"
                onClick={() => void navigate({ to: routes.perfil })}
              >
                <UserRound className="size-4 text-primary shrink-0" />
                <span>Mi perfil</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                className="rounded-xl cursor-pointer text-xs font-medium py-2 px-2.5 text-destructive hover:bg-destructive/10 transition-colors"
                onClick={() => void handleLogout()}
              >
                <LogOut className="size-4 shrink-0" />
                <span>Cerrar sesión</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

