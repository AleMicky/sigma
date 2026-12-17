import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DatePickerField } from "./date-picker-field"

afterEach(() => {
  cleanup()
})

describe("DatePickerField", () => {
  it("no renderiza un input de texto manual y muestra la fecha formateada", () => {
    const { container } = render(
      <DatePickerField
        id="fechaAdquisicion"
        value="2025-03-15"
        onChange={vi.fn()}
      />,
    )

    expect(container.querySelector("input")).toBeNull()
    expect(screen.getByText("15/03/2025")).toBeInTheDocument()
  })

  it("permite seleccionar una fecha desde el calendario y respeta maxDate", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <DatePickerField
        id="fechaAdquisicion"
        value="2025-03-10"
        onChange={onChange}
        minDate={new Date(1900, 0, 1)}
        maxDate={new Date(2025, 2, 15)}
      />,
    )

    await user.click(screen.getByRole("button", { name: /10\/03\/2025/i }))

    const calendarGrid = screen.getByRole("grid")
    const day12 = within(calendarGrid).getByRole("button", {
      name: /12 de marzo de 2025/i,
    })
    const day20 = within(calendarGrid).getByRole("button", {
      name: /20 de marzo de 2025/i,
    })

    expect(day12).not.toBeDisabled()
    expect(day20).toBeDisabled()

    await user.click(day12)
    expect(onChange).toHaveBeenCalledWith("2025-03-12")
  })

  it("permite limpiar la fecha seleccionada", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <DatePickerField
        id="fechaAdquisicion"
        value="2025-03-10"
        onChange={onChange}
      />,
    )

    await user.click(screen.getByTitle("Limpiar fecha"))
    expect(onChange).toHaveBeenCalledWith("")
  })
})
