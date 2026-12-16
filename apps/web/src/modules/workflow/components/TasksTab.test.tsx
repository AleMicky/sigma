import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type {
  WorkflowAdminTask,
  WorkflowDefinition,
} from "../api/workflow-admin.api"
import { TasksTab } from "./TasksTab"

const task: WorkflowAdminTask = {
  id: "task-1",
  name: "Revisar solicitud",
  taskDefinitionKey: "revisar",
  assignee: "juan.perez",
  processInstanceId: "inst-1",
  processDefinitionId: "def-1",
  createTime: "2026-11-28T08:00:00",
}

const definitions: WorkflowDefinition[] = [
  {
    id: "def-1",
    key: "solicitud",
    name: "Solicitud de mantenimiento",
    description: null,
    version: 1,
    deploymentId: null,
    resource: null,
    suspended: false,
  },
]

const { queryResult } = vi.hoisted(() => ({
  queryResult: {
    isLoading: false,
    isError: false,
    data: { items: [] as WorkflowAdminTask[], total: 1, size: 20 },
    refetch: vi.fn(),
  },
}))

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => queryResult,
}))

vi.mock("../api/workflow-admin.api", () => ({
  workflowAdminQueries: { tasks: () => ({}) },
}))

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

afterEach(() => cleanup())

describe("TasksTab", () => {
  it("muestra contexto administrativo y abre el detalle de la tarea", () => {
    queryResult.data.items = [task]
    render(
      <TasksTab
        processKey=""
        search=""
        definitions={definitions}
        onClearFilters={vi.fn()}
        onClearSearch={vi.fn()}
      />,
    )

    expect(screen.getByText("Revisar solicitud")).toBeInTheDocument()
    expect(screen.getByText("Solicitud de mantenimiento")).toBeInTheDocument()
    expect(screen.getByText("juan.perez")).toBeInTheDocument()
    expect(screen.getByText("inst-1")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /ver detalle de revisar solicitud/i }))
    expect(screen.getByRole("dialog", { name: /revisar solicitud/i })).toBeInTheDocument()
    expect(screen.getByText("Trámite (ID)")).toBeInTheDocument()
    expect(screen.getByText("Asignada")).toBeInTheDocument()
  })

  it("resalta las tareas sin asignar", () => {
    queryResult.data.items = [task, { ...task, id: "task-2", assignee: null }]
    render(
      <TasksTab
        processKey=""
        search=""
        definitions={definitions}
        onClearFilters={vi.fn()}
        onClearSearch={vi.fn()}
      />,
    )

    expect(screen.getByText("Sin asignar")).toBeInTheDocument()
  })

  it("ofrece limpiar filtros cuando no hay resultados", () => {
    const onClearFilters = vi.fn()
    queryResult.data.items = []
    render(
      <TasksTab
        processKey="solicitud"
        search=""
        definitions={definitions}
        onClearFilters={onClearFilters}
        onClearSearch={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: /limpiar filtros/i }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })
})
