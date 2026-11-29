import { describe, expect, it } from "vitest"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import type { WorkflowAdminTask } from "../api/workflow-admin.api"
import {
  countUnassignedOnPage,
  filterTasksOnPage,
  formatTaskAge,
  taskProcessLabel,
} from "./tasks.utils"

const task = (overrides: Partial<WorkflowAdminTask> = {}): WorkflowAdminTask => ({
  id: "task-1",
  name: "Revisar solicitud",
  taskDefinitionKey: "revisar",
  assignee: "juan.perez",
  processInstanceId: "inst-1",
  processDefinitionId: "def-1",
  createTime: "2026-11-28T08:00:00",
  ...overrides,
})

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

describe("tasks.utils", () => {
  it("busca por nombre, paso, asignado o instancia", () => {
    const tasks = [
      task(),
      task({
        id: "task-2",
        name: "Aprobar",
        taskDefinitionKey: "aprobar",
        assignee: null,
        processInstanceId: "inst-2",
      }),
    ]

    expect(filterTasksOnPage(tasks, "")).toHaveLength(2)
    expect(filterTasksOnPage(tasks, "REVISAR").map((t) => t.id)).toEqual(["task-1"])
    expect(filterTasksOnPage(tasks, "juan").map((t) => t.id)).toEqual(["task-1"])
    expect(filterTasksOnPage(tasks, "inst-2").map((t) => t.id)).toEqual(["task-2"])
    expect(filterTasksOnPage(tasks, "sin coincidencia")).toEqual([])
  })

  it("cuenta las tareas sin asignar de la página", () => {
    const tasks = [task(), task({ id: "task-2", assignee: null }), task({ id: "task-3", assignee: "  " })]
    expect(countUnassignedOnPage(tasks)).toBe(2)
  })

  it("resuelve el nombre del proceso y muestra la antigüedad", () => {
    expect(taskProcessLabel(task(), definitions)).toBe("Solicitud de mantenimiento")
    expect(taskProcessLabel(task({ processDefinitionId: "otra" }), definitions)).toBe("otra")

    const now = new Date("2026-11-28T10:05:00")
    expect(formatTaskAge(null, now)).toBe("—")
    expect(formatTaskAge("2026-11-28T10:04:30", now)).toBe("hace un momento")
    expect(formatTaskAge("2026-11-28T10:00:00", now)).toBe("hace 5 min")
    expect(formatTaskAge("2026-11-28T08:00:00", now)).toBe("hace 2 h")
    expect(formatTaskAge("2026-11-27T08:00:00", now)).toBe("hace 1 d")
  })
})
