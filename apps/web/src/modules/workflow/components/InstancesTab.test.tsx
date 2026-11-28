import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { WorkflowAdminInstance } from "../api/workflow-admin.api"
import { InstancesTab } from "./InstancesTab"

const instance: WorkflowAdminInstance = {
  id: "inst-1",
  businessKey: "SOL-1",
  processDefinitionKey: "solicitud",
  processDefinitionName: "Solicitud de mantenimiento",
  startTime: "2026-11-28T08:00:00",
  endTime: "2026-11-28T08:05:30",
  startUserId: "admin",
  deleteReason: "cancelada por error",
  status: "CANCELADA",
}

const { queryResult } = vi.hoisted(() => ({
  queryResult: {
    isLoading: false,
    isError: false,
    data: { items: [] as WorkflowAdminInstance[], total: 1, size: 20 },
    refetch: vi.fn(),
  },
}))

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => queryResult,
}))

vi.mock("../api/workflow-admin.api", () => ({
  workflowAdminQueries: { instances: () => ({}) },
}))

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

afterEach(() => cleanup())

describe("InstancesTab", () => {
  it("muestra contexto administrativo y abre el detalle de la instancia", () => {
    queryResult.data.items = [instance]
    render(<InstancesTab processKey="" status="" onClearFilters={vi.fn()} />)

    expect(screen.getByText("Solicitud de mantenimiento")).toBeInTheDocument()
    expect(screen.getByText("SOL-1")).toBeInTheDocument()
    expect(screen.getByText("admin")).toBeInTheDocument()
    expect(screen.getByText("CANCELADA")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /ver detalle de sol-1/i }))
    expect(screen.getByRole("dialog", { name: /sol-1/i })).toBeInTheDocument()
    expect(screen.getByText("cancelada por error")).toBeInTheDocument()
    expect(screen.getByText("5 min 30 s")).toBeInTheDocument()
  })

  it("ofrece limpiar filtros cuando no hay resultados", () => {
    const onClearFilters = vi.fn()
    queryResult.data.items = []
    render(<InstancesTab processKey="solicitud" status="false" onClearFilters={onClearFilters} />)

    fireEvent.click(screen.getByRole("button", { name: /limpiar filtros/i }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })
})
