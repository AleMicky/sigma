import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { Activo } from "../api/activo.service"
import { ConfirmToggleActivoDialog } from "./ConfirmToggleActivoDialog"

afterEach(() => {
  cleanup()
})

function buildActivo(overrides: Partial<Activo> = {}): Activo {
  return {
    id: "activo-1",
    codigo: "ACT-001",
    codigoAlternativo: null,
    nombre: "Camioneta Hilux",
    descripcion: null,
    fechaAdquisicion: null,
    urlImagen: null,
    activo: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

describe("ConfirmToggleActivoDialog", () => {
  it("muestra confirmación para dar de baja y solo ejecuta onConfirm al confirmar", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <ConfirmToggleActivoDialog
        open
        onOpenChange={onOpenChange}
        activo={buildActivo({ activo: true })}
        onConfirm={onConfirm}
      />,
    )

    expect(screen.getByText("Dar de baja activo")).toBeInTheDocument()
    expect(
      screen.getByText(/Camioneta Hilux.*ACT-001/),
    ).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Cancelar" }))
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Dar de baja" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("muestra confirmación para dar de alta cuando el activo está de baja", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <ConfirmToggleActivoDialog
        open
        onOpenChange={vi.fn()}
        activo={buildActivo({ activo: false })}
        onConfirm={onConfirm}
      />,
    )

    expect(screen.getByText("Dar de alta activo")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Dar de alta" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("deshabilita los botones mientras isPending es true", () => {
    render(
      <ConfirmToggleActivoDialog
        open
        onOpenChange={vi.fn()}
        activo={buildActivo({ activo: true })}
        isPending
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled()
    expect(
      screen.getByRole("button", { name: "Dando de baja…" }),
    ).toBeDisabled()
  })
})
