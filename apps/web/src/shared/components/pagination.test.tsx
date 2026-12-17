import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { Pagination } from "./pagination"

afterEach(() => {
  cleanup()
})

function buildPage(overrides: Partial<Parameters<typeof Pagination>[0]["page"]> = {}) {
  return {
    page: 0,
    size: 20,
    totalElements: 2000,
    totalPages: 100,
    first: true,
    last: false,
    ...overrides,
  }
}

describe("Pagination", () => {
  it("no renderiza nada cuando no hay elementos", () => {
    const { container } = render(
      <Pagination
        page={buildPage({ totalElements: 0, totalPages: 0, first: true, last: true })}
        onPageChange={vi.fn()}
      />,
    )

    expect(container.firstChild).toBeNull()
  })

  it("permite saltar directamente a la primera y última página", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    const { rerender } = render(
      <Pagination page={buildPage({ page: 0, first: true, last: false })} onPageChange={onPageChange} />,
    )

    expect(screen.getByRole("button", { name: "Primera página" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Última página" }))
    expect(onPageChange).toHaveBeenCalledWith(99)

    rerender(
      <Pagination page={buildPage({ page: 99, first: false, last: true })} onPageChange={onPageChange} />,
    )

    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Última página" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Primera página" }))
    expect(onPageChange).toHaveBeenCalledWith(0)
  })

  it("permite escribir un número de página para navegar directamente y acota valores fuera de rango", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <Pagination page={buildPage({ page: 4, first: false, last: false })} onPageChange={onPageChange} />,
    )

    const input = screen.getByRole("textbox", { name: "Ir a página" })
    expect(input).toHaveValue("5")

    await user.click(input)
    await user.keyboard("50{Enter}")
    expect(onPageChange).toHaveBeenCalledWith(49)

    await user.click(input)
    await user.keyboard("999{Enter}")
    expect(onPageChange).toHaveBeenCalledWith(99)

    await user.click(input)
    await user.keyboard("0{Enter}")
    expect(onPageChange).toHaveBeenCalledWith(0)
  })

  it("cancela la edición con Escape sin cambiar de página", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <Pagination page={buildPage({ page: 2, first: false, last: false })} onPageChange={onPageChange} />,
    )

    const input = screen.getByRole("textbox", { name: "Ir a página" })
    await user.click(input)
    await user.keyboard("88{Escape}")

    expect(onPageChange).not.toHaveBeenCalled()
    expect(input).toHaveValue("3")
  })

  it("muestra texto estático y deshabilita botones cuando solo hay una página", () => {
    render(
      <Pagination
        page={buildPage({ page: 0, totalElements: 10, totalPages: 1, first: true, last: true })}
        onPageChange={vi.fn()}
      />,
    )

    expect(screen.queryByRole("textbox", { name: "Ir a página" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Primera página" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Última página" })).toBeDisabled()
  })
})
