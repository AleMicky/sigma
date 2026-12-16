import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { TaskConfig } from "../api/workflow-admin.api"
import { buildProcessNodes } from "./workflow-utils"
import { ProcessNodeDrawer } from "./ProcessNodeDrawer"

const task: TaskConfig = {
  taskKey: "revisar",
  name: "Revisar solicitud",
  assignee: "${solicitanteId}",
  candidateGroups: null,
  fields: [],
  properties: [],
}

const nodes = buildProcessNodes(
  [task],
  [
    {
      flowId: "f1",
      sourceRef: "start",
      sourceName: "Inicio",
      targetRef: "revisar",
      targetName: "Revisar solicitud",
      name: "Aprobar",
      condition: null,
    },
    {
      flowId: "f2",
      sourceRef: "revisar",
      sourceName: "Revisar solicitud",
      targetRef: "fin",
      targetName: "Fin",
      name: "Continuar",
      condition: null,
    },
  ],
)

afterEach(() => cleanup())

describe("ProcessNodeDrawer", () => {
  it("muestra el detalle del nodo y permite editar tarea, condición y crear tarea", () => {
    const onEditTask = vi.fn()
    const onCreateTask = vi.fn()
    const onEditFlow = vi.fn()
    const onOpenChange = vi.fn()
    const node = nodes.find((item) => item.id === "revisar")!

    render(
      <ProcessNodeDrawer
        node={node}
        open
        onOpenChange={onOpenChange}
        onEditTask={onEditTask}
        onCreateTask={onCreateTask}
        onEditFlow={onEditFlow}
      />,
    )

    expect(screen.getByRole("dialog", { name: /revisar solicitud/i })).toBeInTheDocument()
    expect(screen.getByText("Tarea de usuario")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /editar tarea/i }))
    expect(onEditTask).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: /editar condición hacia fin/i }))
    expect(onEditFlow).toHaveBeenCalledWith("f2")

    fireEvent.click(screen.getByRole("button", { name: /crear tarea aquí/i }))
    expect(onCreateTask).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: /^cerrar$/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("no muestra el detalle cuando no hay nodo seleccionado", () => {
    render(
      <ProcessNodeDrawer
        node={null}
        open={false}
        onOpenChange={vi.fn()}
        onEditTask={vi.fn()}
        onCreateTask={vi.fn()}
        onEditFlow={vi.fn()}
      />,
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
