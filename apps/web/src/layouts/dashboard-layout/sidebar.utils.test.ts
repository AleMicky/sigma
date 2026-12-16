import { describe, expect, it } from "vitest"

import type { NavSection } from "@/shared/types/nav.types"

import {
  countMatchingItems,
  filterNavSections,
  formatUserRoleLabel,
  splitHighlightSegments,
} from "./sidebar.utils"

describe("sidebar.utils", () => {
  it("resalta coincidencias ignorando tildes y mayúsculas sin alterar el texto original", () => {
    const segments = splitHighlightSegments("Catálogo de Vehículos", "catalogo")
    expect(segments).toEqual([
      { text: "Catálogo", match: true },
      { text: " de Vehículos", match: false },
    ])
  })

  it("filtra secciones e hijos de forma insensible a acentos y cuenta hojas coincidentes", () => {
    const sections: NavSection[] = [
      {
        id: "1",
        title: "Activos",
        children: [
          { id: "1-1", title: "Catálogo de activos", to: "/activos/catalogo" },
          { id: "1-2", title: "Disponibilidad", to: "/activos/disponibilidad" },
        ],
      },
      {
        id: "2",
        title: "Seguridad",
        children: [{ id: "2-1", title: "Usuarios", to: "/seguridad/usuarios" }],
      },
    ]

    const filtered = filterNavSections(sections, "catalogo")
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.children).toHaveLength(1)
    expect(countMatchingItems(filtered)).toBe(1)
  })

  it("formatea etiquetas de roles técnicos de forma legible", () => {
    expect(formatUserRoleLabel("ROLE_ADMIN")).toBe("Administrador")
    expect(formatUserRoleLabel("ADMIN")).toBe("Administrador")
    expect(formatUserRoleLabel("ENCARGADO_MANTENIMIENTO")).toBe(
      "Encargado de mantenimiento",
    )
    expect(formatUserRoleLabel("JEFE_PLANTA")).toBe("Jefe planta")
    expect(formatUserRoleLabel("")).toBe("")
  })
})
