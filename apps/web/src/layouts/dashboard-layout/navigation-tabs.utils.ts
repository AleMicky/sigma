import type { LucideIcon } from "lucide-react"

import type { NavNode, NavSection } from "@/shared/types/nav.types"

import { formatSegment } from "./breadcrumb.utils"

export interface NavTabItem {
  id: string
  pathname: string
  title: string
  color?: string | null
  pinned?: boolean
}

export const STORAGE_KEY = "sigma_recent_nav_tabs"
export const MAX_TABS = 10

export function getStorageKey(userId?: string | null): string {
  return userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY
}

export const PATH_TITLES: Record<string, string> = {
  "/": "Inicio",
  "/activos": "Activos",
  "/activos/registro-activo": "Registro de Activos",
  "/activos/catalogo": "Catálogo de Activos",
  "/activos/consulta-documentos": "Consulta de Documentos",
  "/activos/disponibilidad": "Disponibilidad y Estados",
  "/activos/configuraciones": "Configuraciones de Activos",
  "/activos/configuraciones/tipos-activo": "Tipos de Activo",
  "/activos/configuraciones/categorias-activos": "Categorías de Activo",
  "/activos/configuraciones/accesorios": "Accesorios",
  "/activos/configuraciones/tipos-documento": "Tipos de Documento",
  "/activos/configuraciones/estados-operativos": "Estados Operativos",
  "/tipos-activo": "Tipos de Activo",
  "/categorias": "Categorías",
  "/accesorios": "Accesorios",
  "/tipos-documento": "Tipos de Documento",
  "/estados-operativos": "Estados Operativos",
  "/inventarios": "Inventarios",
  "/inventarios/tipos-insumo": "Tipos de Insumo",
  "/inventarios/categorias": "Categorías de Insumo",
  "/mantenimientos": "Mantenimientos",
  "/mantenimientos/solicitudes": "Solicitudes de Mantenimiento",
  "/mantenimientos/aprobaciones": "Aprobaciones",
  "/mantenimientos/encargado": "Encargado de Mantenimiento",
  "/mantenimientos/supervisor": "Supervisor de Mantenimiento",
  "/mantenimientos/ordenes-trabajo": "Órdenes de Trabajo",
  "/mantenimientos/actividades": "Actividades",
  "/mantenimientos/planes-mantenimiento": "Planes de Mantenimiento",
  "/mantenimientos/planes-mantenimiento/nuevo": "Nuevo Plan Preventivo",
  "/mantenimientos/preventivo": "Mantenimiento Preventivo",
  "/mantenimientos/tipos-mantenimiento": "Tipos de Mantenimiento",
  "/mantenimientos/prioridades": "Prioridades",
  "/mantenimientos/controles-activos": "Controles de Activos",
  "/mantenimientos/programaciones-mantenimiento":
    "Programaciones de Mantenimiento",
  "/gestion-vehicular": "Gestión Vehicular",
  "/gestion-vehicular/dashboard-gestion-vehicular": "Dashboard Vehicular",
  "/gestion-vehicular/vehiculos": "Vehículos",
  "/gestion-vehicular/solicitudes": "Solicitudes de Vehículos",
  "/gestion-vehicular/asignaciones": "Asignación Vehicular",
  "/gestion-vehicular/salidas": "Salidas Vehiculares",
  "/gestion-vehicular/mis-viajes": "Mis Viajes",
  "/gestion-vehicular/calendario-reservas": "Calendario de Reservas",
  "/gestion-vehicular/porteria": "Control de Portería",
  "/gestion-vehicular/configuraciones/conductores": "Conductores",
  "/gestion-vehicular/configuraciones/flotas": "Flotas Vehiculares",
  "/gestion-vehicular/configuraciones/tipos-solicitud": "Tipos de Solicitud",
  "/gestion-vehicular/reportes/bitacora": "Bitácora Vehicular",
  "/gestion-vehicular/reportes/porteria": "Reporte de Portería",
  "/gestion-vehicular/reportes/consumo-combustible": "Consumo de Combustible",
  "/gestion-vehicular/reportes/historial-viajes": "Historial de Viajes",
  "/gestion-vehicular/reportes/salidas-vehiculares":
    "Reporte de Salidas Vehiculares",
  "/gestion-vehicular/reportes/solicitudes-vehiculares":
    "Reporte de Solicitudes Vehiculares",
  "/gestion-vehicular/controles-activos/nuevo": "Control de Activo Vehicular",
  "/organizacion": "Organización",
  "/organizacion/empleados": "Empleados",
  "/organizacion/personas": "Personas",
  "/organizacion/cargos": "Cargos",
  "/organizacion/areas": "Áreas",
  "/organizacion/responsabilidades": "Responsabilidades",
  "/organizacion/grupos-aprobadores": "Grupos Aprobadores",
  "/organizacion/migraciones": "Logs de Migración",
  "/parametros": "Parámetros",
  "/parametros/gestion": "Gestión de Parámetros",
  "/parametros/catalogos": "Catálogos",
  "/parametros/tipos-dato": "Tipos de Datos",
  "/parametros/ubicaciones": "Ubicaciones",
  "/parametros/unidades-medida": "Unidades de Medida",
  "/seguridad": "Seguridad",
  "/seguridad/usuarios": "Usuarios",
  "/seguridad/roles": "Roles",
  "/seguridad/menus": "Menús",
  "/seguridad/permisos": "Permisos",
  "/cuestionarios": "Parametrización",
  "/cuestionarios/mis-pendientes": "Mis Evaluaciones",
  "/cuestionarios/resultados": "Resultados y Reportes",
  "/flowable": "Procesos BPMN",
  "/flowable/definiciones": "Definiciones BPMN",
  "/flowable/instancias": "Instancias de Proceso",
  "/flowable/tareas": "Tareas de Workflow",
  "/flowable/registro": "Registro de Workflows",
  "/perfil": "Mi Perfil",
}

export function findNavNode(
  nodes: readonly (NavSection | NavNode)[],
  targetPath: string,
  parentColor?: string | null,
): { title: string; color?: string | null } | null {
  for (const node of nodes) {
    const currentColor = node.color || parentColor
    if (node.to && node.to.toLowerCase() === targetPath.toLowerCase()) {
      return { title: node.title, color: currentColor }
    }
    if (node.children && node.children.length > 0) {
      const found = findNavNode(node.children, targetPath, currentColor)
      if (found) return found
    }
  }
  return null
}

export function findNavNodeIcon(
  nodes: readonly (NavSection | NavNode)[] | undefined,
  targetPath: string,
): LucideIcon | null {
  if (!nodes || nodes.length === 0) return null
  for (const node of nodes) {
    if (
      node.to &&
      node.to.toLowerCase() === targetPath.toLowerCase() &&
      node.icon
    ) {
      return node.icon
    }
    if (node.children && node.children.length > 0) {
      const found = findNavNodeIcon(node.children, targetPath)
      if (found) return found
    }
  }
  return null
}

export function resolveTabInfo(
  pathname: string,
  navItems?: readonly NavSection[] | NavSection[],
): { title: string; color?: string | null } {
  if (!pathname || pathname === "/") {
    return { title: "Inicio", color: "#3B82F6" }
  }

  if (navItems && navItems.length > 0) {
    const found = findNavNode(navItems, pathname)
    if (found) return found
  }

  if (PATH_TITLES[pathname]) {
    return { title: PATH_TITLES[pathname], color: null }
  }

  const segments = pathname.split("/").filter(Boolean)
  const lastSegment = segments[segments.length - 1] || "Inicio"
  return { title: formatSegment(lastSegment), color: null }
}

export function resolveTabTitle(
  pathname: string,
  navItems?: readonly NavSection[] | NavSection[],
): string {
  return resolveTabInfo(pathname, navItems).title
}

/**
 * Detecta si una ruta corresponde a un formulario, edición, creación o vista transitoria.
 * Estas vistas no crean pestañas nuevas, pero mantienen visible la barra resaltando su pestaña padre.
 */
export function isFormOrTransientPath(pathname: string): boolean {
  if (!pathname || pathname === "/") return false

  const cleanPath = pathname.toLowerCase().trim()
  const segments = cleanPath.split("/").filter(Boolean)

  if (cleanPath.startsWith("/flowable/configuracion/")) return true

  const formKeywords = [
    "nuevo",
    "nueva",
    "new",
    "crear",
    "create",
    "editar",
    "edit",
    "modificar",
    "form",
    "formulario",
    "wizard",
    "asistente",
    "constructor",
  ]

  const hasFormKeyword = segments.some((segment) =>
    formKeywords.some(
      (keyword) =>
        segment === keyword ||
        segment.startsWith(`${keyword}-`) ||
        segment.endsWith(`-${keyword}`),
    ),
  )

  if (hasFormKeyword) return true

  const lastSegment = segments[segments.length - 1]
  const isIdSegment =
    /^[0-9]+$/.test(lastSegment) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      lastSegment,
    )

  if (isIdSegment && segments.length > 2) {
    return true
  }

  return false
}

/**
 * Resuelve qué pestaña abierta debe mostrarse activa para la ruta actual
 * (coincidencia exacta o el ancestro abierto más específico en rutas de formulario/detalle).
 */
export function resolveActiveTabPath(
  tabs: readonly NavTabItem[],
  pathname: string,
): string {
  const exact = tabs.find((tab) => tab.pathname === pathname)
  if (exact) return exact.pathname

  const normalized = pathname.replace(/\/+$/, "") || "/"
  let bestMatch = ""

  for (const tab of tabs) {
    if (tab.pathname === "/") continue
    if (
      normalized.startsWith(`${tab.pathname}/`) &&
      tab.pathname.length > bestMatch.length
    ) {
      bestMatch = tab.pathname
    }
  }

  return bestMatch
}

export const DEFAULT_HOME_TAB: NavTabItem = {
  id: "/",
  pathname: "/",
  title: "Inicio",
  color: "#3B82F6",
}

export function isProtectedTab(tab: NavTabItem): boolean {
  return tab.pathname === "/" || Boolean(tab.pinned)
}

export function loadInitialTabs(userId?: string | null): NavTabItem[] {
  try {
    if (typeof sessionStorage !== "undefined") {
      const storageKey = getStorageKey(userId)
      const stored = sessionStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored) as NavTabItem[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed
            .filter(
              (t) => t.pathname === "/" || !isFormOrTransientPath(t.pathname),
            )
            .map((t) => {
              const info = resolveTabInfo(t.pathname)
              return {
                ...t,
                title: t.title || info.title,
                color: t.color || info.color,
              }
            })
          if (filtered.length > 0) return filtered
        }
      }
    }
  } catch {
    // Ignorar errores de parsing
  }
  return [DEFAULT_HOME_TAB]
}

export function saveTabsToStorage(
  userId: string | null | undefined,
  tabs: readonly NavTabItem[],
): void {
  try {
    if (typeof sessionStorage !== "undefined") {
      const storageKey = getStorageKey(userId)
      sessionStorage.setItem(storageKey, JSON.stringify(tabs))
    }
  } catch {
    // Ignorar
  }
}

export function trimTabsToLimit(tabs: readonly NavTabItem[]): NavTabItem[] {
  if (tabs.length <= MAX_TABS) {
    return [...tabs]
  }
  const protectedTabs = tabs.filter((t) => isProtectedTab(t))
  const unpinnedSlots = Math.max(0, MAX_TABS - protectedTabs.length)
  const recentUnpinned = tabs
    .filter((t) => !isProtectedTab(t))
    .slice(-unpinnedSlots)

  // Conservar el orden relativo original
  const keepIds = new Set(
    [...protectedTabs, ...recentUnpinned].map((t) => t.id),
  )
  return tabs.filter((t) => keepIds.has(t.id))
}

export function syncTabsOnPathChange(
  tabs: readonly NavTabItem[],
  pathname: string,
  navItems?: readonly NavSection[] | NavSection[],
): NavTabItem[] {
  if (!pathname || pathname === "/login" || pathname === "/auth/callback") {
    return [...tabs]
  }

  const baseCleanTabs = tabs.filter(
    (tab) => !isFormOrTransientPath(tab.pathname),
  )

  if (isFormOrTransientPath(pathname)) {
    return baseCleanTabs.length > 0 ? baseCleanTabs : [DEFAULT_HOME_TAB]
  }

  const exists = baseCleanTabs.some((tab) => tab.pathname === pathname)
  if (exists) {
    return baseCleanTabs
  }

  const { title, color } = resolveTabInfo(pathname, navItems)
  const newTab: NavTabItem = {
    id: pathname,
    pathname,
    title,
    color,
  }

  return trimTabsToLimit([...baseCleanTabs, newTab])
}

export function computeOtherTabs(
  tabs: readonly NavTabItem[],
  pathname: string,
  navItems?: readonly NavSection[] | NavSection[],
): NavTabItem[] {
  const activePath = resolveActiveTabPath(tabs, pathname) || pathname
  const currentInfo = resolveTabInfo(activePath, navItems)
  const hasActiveInList = tabs.some((t) => t.pathname === activePath)

  const kept = tabs.filter(
    (t) => isProtectedTab(t) || t.pathname === activePath,
  )

  if (!kept.some((t) => t.pathname === "/")) {
    kept.unshift(DEFAULT_HOME_TAB)
  }

  if (!hasActiveInList && !isFormOrTransientPath(activePath)) {
    kept.push({
      id: activePath,
      pathname: activePath,
      title: currentInfo.title,
      color: currentInfo.color,
    })
  }

  return kept
}

export function computeTabsClosingRight(
  tabs: readonly NavTabItem[],
  referencePath: string,
): NavTabItem[] {
  const refIndex = tabs.findIndex((t) => t.pathname === referencePath)
  if (refIndex === -1) return [...tabs]

  return tabs.filter((tab, idx) => idx <= refIndex || isProtectedTab(tab))
}

export function toggleTabPinned(
  tabs: readonly NavTabItem[],
  tabId: string,
): NavTabItem[] {
  const updated = tabs.map((tab) =>
    tab.id === tabId && tab.pathname !== "/"
      ? { ...tab, pinned: !tab.pinned }
      : tab,
  )

  // Reordenar suavemente: Inicio primero, luego fijadas, luego el resto
  const home = updated.filter((t) => t.pathname === "/")
  const pinned = updated.filter((t) => t.pathname !== "/" && t.pinned)
  const normal = updated.filter((t) => t.pathname !== "/" && !t.pinned)

  return [...home, ...pinned, ...normal]
}

export function getNextTabPathAfterClose(
  tabs: readonly NavTabItem[],
  newTabs: readonly NavTabItem[],
  closedTabId: string,
): string | null {
  const closingIndex = tabs.findIndex((t) => t.id === closedTabId)
  const nextTab = newTabs[Math.max(0, closingIndex - 1)] ?? newTabs[0]
  return nextTab?.pathname ?? null
}
