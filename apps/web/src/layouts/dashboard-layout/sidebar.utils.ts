import type { NavNode, NavSection } from "@/shared/types/nav.types"

export interface HighlightSegment {
  text: string
  match: boolean
}

const ROLE_LABELS: Readonly<Record<string, string>> = {
  ADMIN: "Administrador",
  SUPERVISOR: "Supervisor",
  OPERADOR: "Operador",
  CONDUCTOR: "Conductor",
  PORTERIA: "Portería",
  SOLICITANTE: "Solicitante",
  TECNICO: "Técnico",
  ENCARGADO_MANTENIMIENTO: "Encargado de mantenimiento",
  ENCARGADO_FLOTA: "Encargado de flota",
  ENCARGADO_ACTIVOS: "Encargado de activos",
  ENCARGADO_ALMACEN: "Encargado de almacén",
}

/**
 * Normaliza texto para búsqueda insensible a mayúsculas y tildes/diacríticos,
 * manteniendo longitud 1:1 por carácter base cuando es posible.
 */
export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

/**
 * Divide un texto en segmentos resaltados e intactos (respetando tildes y mayúsculas originales).
 */
export function splitHighlightSegments(
  text: string,
  rawQuery: string,
): HighlightSegment[] {
  const query = normalizeForSearch(rawQuery.trim())
  if (!query || !text) {
    return [{ text, match: false }]
  }

  // Mapa de cada índice en la cadena normalizada hacia su rango en el texto original
  const charRanges: Array<{ start: number; end: number }> = []
  let normalizedFull = ""

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i) ?? 0
    const charLen = codePoint > 0xffff ? 2 : 1
    const originalChar = text.slice(i, i + charLen)
    const normChar = normalizeForSearch(originalChar)

    for (let j = 0; j < normChar.length; j++) {
      charRanges.push({ start: i, end: i + charLen })
    }
    normalizedFull += normChar
    i += charLen
  }

  const firstIdx = normalizedFull.indexOf(query)
  if (firstIdx === -1) {
    return [{ text, match: false }]
  }

  const segments: HighlightSegment[] = []
  let cursorOriginal = 0
  let searchFrom = 0

  while (searchFrom <= normalizedFull.length - query.length) {
    const matchIdx = normalizedFull.indexOf(query, searchFrom)
    if (matchIdx === -1) break

    const startOriginal = charRanges[matchIdx]?.start ?? cursorOriginal
    const endOriginal =
      charRanges[matchIdx + query.length - 1]?.end ?? startOriginal

    if (startOriginal > cursorOriginal) {
      segments.push({
        text: text.slice(cursorOriginal, startOriginal),
        match: false,
      })
    }

    if (endOriginal > startOriginal) {
      segments.push({
        text: text.slice(startOriginal, endOriginal),
        match: true,
      })
    }

    cursorOriginal = endOriginal
    searchFrom = matchIdx + query.length
  }

  if (cursorOriginal < text.length) {
    segments.push({
      text: text.slice(cursorOriginal),
      match: false,
    })
  }

  return segments.length > 0 ? segments : [{ text, match: false }]
}

function filterNavNodes(nodes: NavNode[], normalizedQuery: string): NavNode[] {
  const result: NavNode[] = []

  for (const node of nodes) {
    const matchesNode = normalizeForSearch(node.title).includes(normalizedQuery)
    const filteredSubChildren = node.children
      ? filterNavNodes(node.children, normalizedQuery)
      : []

    if (matchesNode) {
      result.push(node)
    } else if (filteredSubChildren.length > 0) {
      result.push({
        ...node,
        children: filteredSubChildren,
      })
    }
  }

  return result
}

export function filterNavSections(
  sections: NavSection[],
  rawQuery: string,
): NavSection[] {
  const normalizedQuery = normalizeForSearch(rawQuery.trim())
  if (!normalizedQuery) return sections

  return sections
    .map((section) => {
      const matchesSection = normalizeForSearch(section.title).includes(
        normalizedQuery,
      )
      if (!section.children || section.children.length === 0) {
        return matchesSection ? section : null
      }

      const filteredChildren = filterNavNodes(section.children, normalizedQuery)

      if (matchesSection || filteredChildren.length > 0) {
        return {
          ...section,
          children: matchesSection ? section.children : filteredChildren,
        }
      }
      return null
    })
    .filter(Boolean) as NavSection[]
}

function countNavLeafOrNodes(nodes?: NavNode[]): number {
  if (!nodes || nodes.length === 0) return 0
  return nodes.reduce((acc, node) => {
    if (node.children && node.children.length > 0) {
      return acc + countNavLeafOrNodes(node.children)
    }
    return acc + 1
  }, 0)
}

export function countMatchingItems(sections: NavSection[]): number {
  return sections.reduce((acc, section) => {
    if (section.children && section.children.length > 0) {
      return acc + countNavLeafOrNodes(section.children)
    }
    return acc + 1
  }, 0)
}

export function getNavNodeKey(node: NavNode): string {
  const fallback = node.to || node.title
  return node.id ? `${node.id}-${fallback}` : fallback
}

export function isNumericBadge(badge: string | number): boolean {
  return typeof badge === "number" || /^\d+$/.test(String(badge))
}

/**
 * Convierte códigos técnicos de rol (p. ej. `ROLE_ADMIN`, `ENCARGADO_MANTENIMIENTO`)
 * en etiquetas legibles para la interfaz.
 */
export function formatUserRoleLabel(rawRole?: string | null): string {
  if (!rawRole) return ""
  const cleaned = rawRole.trim().replace(/^ROLE_/i, "").toUpperCase()
  if (!cleaned) return ""

  if (ROLE_LABELS[cleaned]) {
    return ROLE_LABELS[cleaned]
  }

  const words = cleaned.toLowerCase().split(/[_\s-]+/).filter(Boolean)
  if (words.length === 0) return ""

  return words
    .map((word, idx) =>
      idx === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
    )
    .join(" ")
}

/**
 * Construye estilos sutiles para ítems activos cuando el módulo define un color personalizado,
 * evitando rellenar todo el botón con colores saturados.
 */
export function buildSubtleActiveSurfaceStyle(
  color?: string | null,
): React.CSSProperties | undefined {
  if (!color) return undefined
  return {
    backgroundColor: `color-mix(in oklab, ${color} 15%, var(--sidebar-accent))`,
    borderColor: `color-mix(in oklab, ${color} 32%, var(--sidebar-border))`,
  }
}
