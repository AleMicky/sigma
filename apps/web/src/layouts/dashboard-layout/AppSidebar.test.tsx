import type { ComponentProps, ReactNode } from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SidebarProvider } from "@/shared/components/ui/sidebar"

import { AppSidebar } from "./AppSidebar"

afterEach(cleanup)

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    ...props
  }: ComponentProps<"a"> & { to?: string; children?: ReactNode }) => (
    <a href={to ?? "#"} {...props}>
      {children}
    </a>
  ),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: "/activos/catalogo" } }),
}))

vi.mock("@/shared/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("./UserMenu", () => ({
  UserMenu: () => <div data-testid="user-menu">Usuario</div>,
}))

vi.mock("@/shared/hooks/use-allowed-nav-items", () => ({
  useAllowedNavItems: () => ({
    isLoading: false,
    navItems: [
      {
        id: "1",
        title: "Activos",
        code: "ACT",
        color: "#10B981",
        children: [
          {
            id: "1-1",
            title: "Catálogo de activos",
            to: "/activos/catalogo",
          },
          {
            id: "1-2",
            title: "Registro de activos",
            to: "/activos/registro-activo",
          },
        ],
      },
    ],
  }),
}))

describe("AppSidebar", () => {
  it("ubica SIGMA con subtítulo a la izquierda, logo a la derecha e isotipo compacto para modo colapsado", () => {
    const { container } = render(
      <SidebarProvider defaultOpen>
        <AppSidebar />
      </SidebarProvider>,
    )

    const brandName = screen.getByText("SIGMA")
    expect(brandName).toBeInTheDocument()
    expect(screen.getByText("Gestión de Activos")).toBeInTheDocument()
    expect(screen.queryByText(/ENDE CORANI/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/^v\d+\.\d+\.\d+$/i)).not.toBeInTheDocument()

    const brandLink = screen.getByRole("link", { name: "SIGMA" })
    expect(brandLink.className).toContain("justify-between")

    const brandImg = container.querySelector("img")
    expect(brandImg).not.toBeNull()
    expect(brandImg?.getAttribute("src")).toContain("logo-ende-corani-dark")
    expect(brandLink.contains(brandImg)).toBe(true)

    expect(
      brandName.compareDocumentPosition(brandImg as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    // Incluye el isotipo SVG para el estado colapsado
    expect(brandLink.querySelector("svg")).not.toBeNull()
  })

  it("filtra ignorando tildes, resalta coincidencias con contador integrado y permite plegar secciones", () => {
    render(
      <SidebarProvider defaultOpen>
        <AppSidebar />
      </SidebarProvider>,
    )

    // Plegar y desplegar sección desde su encabezado
    const sectionToggle = screen.getByRole("button", { name: /Activos/i })
    expect(sectionToggle).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(sectionToggle)
    expect(sectionToggle).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("Registro de activos")).not.toBeInTheDocument()

    // Al buscar sin tilde ("catalogo"), auto-expande la sección, muestra contador y resalta "Catálogo"
    const input = screen.getByPlaceholderText("Buscar menú…")
    fireEvent.change(input, { target: { value: "catalogo" } })

    expect(sectionToggle).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("1")).toBeInTheDocument()
    const highlighted = screen.getByText("Catálogo")
    expect(highlighted.tagName).toBe("MARK")

    // Estado sin resultados y limpieza
    fireEvent.change(input, { target: { value: "inexistente" } })
    expect(screen.getByText("Sin resultados")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Limpiar búsqueda" }))
    expect(screen.getByText("Registro de activos")).toBeInTheDocument()
  })
})
