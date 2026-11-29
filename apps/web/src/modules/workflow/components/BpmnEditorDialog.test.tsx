import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import { BpmnEditorDialog } from "./BpmnEditorDialog"

const { mutate, queryResult, XML } = vi.hoisted(() => {
  const xml = '<?xml version="1.0" encoding="UTF-8"?><definitions><process id="p"/></definitions>'
  return {
    mutate: vi.fn((_payload: unknown, options?: { onSuccess?: () => void }) =>
      options?.onSuccess?.(),
    ),
    XML: xml,
    queryResult: {
      data: { definitionId: "def-1", key: "p", resourceName: "p.bpmn20.xml", xml } as {
        definitionId: string
        key: string
        resourceName: string
        xml: string
      } | null,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    },
  }
})

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => queryResult,
}))

vi.mock("../api/workflow-admin.api", () => ({
  workflowAdminQueries: { bpmn: () => ({}) },
  useDeployBpmn: () => ({ mutate, isPending: false }),
}))

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const definition: WorkflowDefinition = {
  id: "def-1",
  key: "p",
  name: "Proceso P",
  description: null,
  version: 4,
  deploymentId: "dep-1",
  resource: "p.bpmn20.xml",
  suspended: false,
}

beforeEach(() => {
  vi.clearAllMocks()
  queryResult.data = { definitionId: "def-1", key: "p", resourceName: "p.bpmn20.xml", xml: XML }
})

afterEach(() => {
  cleanup()
})

describe("BpmnEditorDialog", () => {
  it("solo publica una versión cuando el XML fue modificado", async () => {
    const onClose = vi.fn()
    render(<BpmnEditorDialog definition={definition} onClose={onClose} />)

    expect(screen.getByText("Sin cambios")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /publicar versión/i })).toBeDisabled()

    fireEvent.change(screen.getByLabelText("XML BPMN"), {
      target: { value: XML.replace("<process", '<process name="Nuevo"') },
    })

    expect(screen.getByText("Cambios listos para publicar")).toBeInTheDocument()
    const publish = screen.getByRole("button", { name: /publicar versión/i })
    expect(publish).toBeEnabled()

    fireEvent.click(publish)
    expect(screen.getByText(/publicar v5 de Proceso P/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /^publicar versión$/i }))
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1))
    expect(mutate.mock.calls[0][0]).toMatchObject({ resourceName: "p.bpmn20.xml" })
    expect(onClose).toHaveBeenCalled()
  })

  it("requiere XML para desplegar un proceso nuevo", () => {
    queryResult.data = null
    render(<BpmnEditorDialog definition={null} onClose={vi.fn()} />)

    expect(screen.getByRole("button", { name: /desplegar bpmn/i })).toBeDisabled()

    fireEvent.change(screen.getByLabelText("Nombre del recurso"), {
      target: { value: "p.bpmn20.xml" },
    })
    fireEvent.change(screen.getByLabelText("XML BPMN"), { target: { value: XML } })
    expect(screen.getByRole("button", { name: /desplegar bpmn/i })).toBeEnabled()
  })
})
