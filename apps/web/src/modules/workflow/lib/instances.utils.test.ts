import { describe, expect, it } from "vitest"

import type { WorkflowAdminInstance } from "../api/workflow-admin.api"
import { formatInstanceDuration, instanceCloseReason } from "./instances.utils"

const instance = (overrides: Partial<WorkflowAdminInstance> = {}): WorkflowAdminInstance => ({
  id: "inst-1",
  businessKey: "SOL-1",
  processDefinitionKey: "solicitud",
  processDefinitionName: "Solicitud de mantenimiento",
  startTime: "2026-11-28T08:00:00",
  endTime: null,
  startUserId: "admin",
  deleteReason: null,
  status: "ACTIVA",
  ...overrides,
})

describe("instances.utils", () => {
  it("calcula la duración sólo cuando la instancia terminó", () => {
    expect(formatInstanceDuration(instance())).toBe("—")
    expect(
      formatInstanceDuration(instance({ endTime: "2026-11-28T08:00:30" })),
    ).toBe("30 s")
    expect(
      formatInstanceDuration(instance({ endTime: "2026-11-28T08:05:30" })),
    ).toBe("5 min 30 s")
    expect(
      formatInstanceDuration(instance({ endTime: "2026-11-28T10:05:30" })),
    ).toBe("2 h 5 min")
    expect(
      formatInstanceDuration(instance({ endTime: "2026-11-27T08:00:00" })),
    ).toBe("—")
  })

  it("muestra el motivo de cierre o un texto por defecto", () => {
    expect(instanceCloseReason(instance())).toBe("Sin motivo registrado")
    expect(instanceCloseReason(instance({ deleteReason: "  cancelada por error  " }))).toBe(
      "cancelada por error",
    )
  })
})
