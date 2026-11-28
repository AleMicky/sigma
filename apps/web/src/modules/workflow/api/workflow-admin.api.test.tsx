import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { toast } from "sonner"

import { getErrorMessage, http } from "@/shared/api"

import {
  useCreateWorkflowTask,
  useUpdateFlowCondition,
  type CreateTaskPayload,
  type FlowConditionPayload,
} from "./workflow-admin.api"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

vi.mock("@/shared/api", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  getErrorMessage: vi.fn((error: unknown) => (error as Error).message),
}))

function createWrapper() {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { Wrapper, invalidate }
}

const definition = {
  id: "def-1",
  key: "solicitudMantenimientoProcess",
  name: "Solicitud de Mantenimiento",
  description: null,
  version: 4,
  deploymentId: "dep-1",
  resource: "solicitud.bpmn20.xml",
  suspended: false,
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("contrato del asistente Flowable (REQ-WF-003)", () => {
  it("guarda la condición con PUT y el cuerpo sin ${}", async () => {
    vi.mocked(http.put).mockResolvedValue(definition)
    const { Wrapper, invalidate } = createWrapper()
    const { result } = renderHook(() => useUpdateFlowCondition(), { wrapper: Wrapper })
    const payload: FlowConditionPayload = {
      name: "Aprobar",
      condition: "decisionCoordinador == 'APROBAR'",
    }

    await act(async () => {
      await result.current.mutateAsync({
        definitionId: definition.id,
        flowId: "flow4",
        payload,
      })
    })

    expect(http.put).toHaveBeenCalledWith(
      "/workflow/admin/definitions/def-1/flows/flow4",
      payload,
    )
    expect(invalidate).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith(
      "Condición guardada. Nueva versión v4 de 'solicitudMantenimientoProcess'",
    )
  })

  it("crea la tarea con POST e insertAfterFlowId", async () => {
    vi.mocked(http.post).mockResolvedValue(definition)
    const { Wrapper } = createWrapper()
    const { result } = renderHook(() => useCreateWorkflowTask(), { wrapper: Wrapper })
    const payload: CreateTaskPayload = {
      taskKey: "validarSolicitud",
      name: "Validar solicitud",
      assignee: "${aprobadorId}",
      candidateGroups: null,
      fields: [],
      properties: [],
      insertAfterFlowId: "flowEnviarAprobador",
    }

    await act(async () => {
      await result.current.mutateAsync({ definitionId: definition.id, payload })
    })

    expect(http.post).toHaveBeenCalledWith(
      "/workflow/admin/definitions/def-1/tasks",
      payload,
    )
    expect(toast.success).toHaveBeenCalledWith(
      "Tarea creada. Nueva versión v4 de 'solicitudMantenimientoProcess'",
    )
  })

  it("muestra el mensaje del servidor cuando falla la mutación", async () => {
    vi.mocked(http.put).mockRejectedValue(new Error("DEFINITION_NOT_LATEST"))
    vi.mocked(getErrorMessage).mockImplementation((error) => (error as Error).message)
    const { Wrapper } = createWrapper()
    const { result } = renderHook(() => useUpdateFlowCondition(), { wrapper: Wrapper })

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          definitionId: definition.id,
          flowId: "flow4",
          payload: { name: null, condition: null },
        }),
      ).rejects.toThrow("DEFINITION_NOT_LATEST")
    })

    expect(toast.error).toHaveBeenCalledWith("DEFINITION_NOT_LATEST")
    expect(toast.success).not.toHaveBeenCalled()
  })
})
