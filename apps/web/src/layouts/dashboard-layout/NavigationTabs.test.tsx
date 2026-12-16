import type { ComponentProps, ReactNode } from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NavigationTabs } from "./NavigationTabs"
import { STORAGE_KEY } from "./navigation-tabs.utils"

const navigateMock = vi.fn()
let currentPathname = "/activos/registro-activo/nuevo"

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
  useNavigate: () => navigateMock,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: currentPathname } }),
}))

vi.mock("@/app/store/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: "u-1" } }),
}))

vi.mock("@/shared/hooks/use-allowed-nav-items", () => ({
  useAllowedNavItems: () => ({ navItems: [] }),
}))

describe("NavigationTabs", () => {
  beforeEach(() => {
    sessionStorage.clear()
    navigateMock.mockReset()
    currentPathname = "/activos/registro-activo/nuevo"
  })

  afterEach(cleanup)

  it("mantiene visible la barra en rutas de formulario resaltando la pestaña padre y cierra con clic central", () => {
    sessionStorage.setItem(
      `${STORAGE_KEY}_u-1`,
      JSON.stringify([
        { id: "/", pathname: "/", title: "Inicio" },
        {
          id: "/activos/registro-activo",
          pathname: "/activos/registro-activo",
          title: "Registro de Activos",
        },
        {
          id: "/activos/catalogo",
          pathname: "/activos/catalogo",
          title: "Catálogo de Activos",
        },
      ]),
    )

    render(<NavigationTabs />)

    // La barra no desaparece en /nuevo y marca como activa la pestaña padre
    const parentLink = screen.getByRole("link", { name: "Registro de Activos" })
    expect(parentLink).toHaveAttribute("aria-current", "page")

    // Clic central (button = 1) cierra "Catálogo de Activos"
    const catalogoLink = screen.getByRole("link", {
      name: "Catálogo de Activos",
    })
    const catalogoTabContainer = catalogoLink.parentElement as HTMLElement
    fireEvent(
      catalogoTabContainer,
      new MouseEvent("auxclick", { bubbles: true, button: 1 }),
    )

    expect(
      screen.queryByRole("link", { name: "Catálogo de Activos" }),
    ).not.toBeInTheDocument()
  })
})
