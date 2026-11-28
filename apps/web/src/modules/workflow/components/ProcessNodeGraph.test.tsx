import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { TaskConfig } from "../api/workflow-admin.api"
import { buildProcessNodes } from "./workflow-utils"
import { ProcessNodeGraph } from "./ProcessNodeGraph"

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
  ],
)

describe("ProcessNodeGraph", () => {
  it("permite seleccionar nodos y editar la condición de una transición", () => {
    const onSelect = vi.fn()
    const onEditFlow = vi.fn()
    render(
      <ProcessNodeGraph
        nodes={nodes}
        selectedId="start"
        onSelect={onSelect}
        onEditFlow={onEditFlow}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: /tarea: revisar solicitud/i }))
    expect(onSelect).toHaveBeenCalledWith("revisar")

    fireEvent.click(screen.getByRole("button", { name: /editar condición aprobar/i }))
    expect(onEditFlow).toHaveBeenCalledWith("f1")
  })
})
