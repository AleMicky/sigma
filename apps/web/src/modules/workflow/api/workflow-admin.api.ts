import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import { getErrorMessage, http } from "@/shared/api"

/** REQ-WF-001 / REQ-WF-003: administración y asistente de configuración Flowable (solo ADMIN). */

export type WorkflowDefinition = {
  id: string
  key: string
  name: string | null
  description: string | null
  version: number
  deploymentId: string | null
  resource: string | null
  suspended: boolean
}

export type WorkflowBpmn = {
  definitionId: string
  key: string
  resourceName: string | null
  xml: string
}

export type WorkflowAdminInstance = {
  id: string
  businessKey: string | null
  processDefinitionKey: string | null
  processDefinitionName: string | null
  startTime: string | null
  endTime: string | null
  startUserId: string | null
  deleteReason: string | null
  status: "ACTIVA" | "FINALIZADA" | "CANCELADA"
}

export type WorkflowAdminTask = {
  id: string
  name: string | null
  taskDefinitionKey: string | null
  assignee: string | null
  processInstanceId: string | null
  processDefinitionId: string | null
  createTime: string | null
}

export type WorkflowAdminPage<T> = {
  items: T[]
  total: number
  page: number
  size: number
}

export type DeployBpmnPayload = { resourceName: string; xml: string }

const BASE = "/workflow/admin"

export const workflowAdminKeys = {
  all: ["workflow-admin"] as const,
  definitions: () => [...workflowAdminKeys.all, "definitions"] as const,
  bpmn: (id: string) => [...workflowAdminKeys.all, "bpmn", id] as const,
  instances: (key: string, status: string, page: number) =>
    [...workflowAdminKeys.all, "instances", key, status, page] as const,
  instancesCount: (key: string, status: string) =>
    [...workflowAdminKeys.all, "instances-count", key, status] as const,
  tasks: (key: string, page: number) =>
    [...workflowAdminKeys.all, "tasks", key, page] as const,
  tasksCount: (key: string) => [...workflowAdminKeys.all, "tasks-count", key] as const,
  flows: (id: string) => [...workflowAdminKeys.all, "flows", id] as const,
}

export const workflowAdminQueries = {
  definitions: () =>
    queryOptions({
      queryKey: workflowAdminKeys.definitions(),
      queryFn: () => http.get<WorkflowDefinition[]>(`${BASE}/definitions`),
    }),

  bpmn: (definitionId?: string | null) =>
    queryOptions({
      queryKey: workflowAdminKeys.bpmn(definitionId ?? ""),
      queryFn: () =>
        http.get<WorkflowBpmn>(
          `${BASE}/definitions/${encodeURIComponent(definitionId!)}/bpmn`,
        ),
      enabled: Boolean(definitionId),
    }),

  instances: (key: string, status: "" | "true" | "false", page: number) =>
    queryOptions({
      queryKey: workflowAdminKeys.instances(key, status, page),
      queryFn: () =>
        http.get<WorkflowAdminPage<WorkflowAdminInstance>>(
          `${BASE}/instances`,
          {
            params: {
              processDefinitionKey: key || undefined,
              finished: status || undefined,
              page,
              size: 20,
            },
          },
        ),
    }),

  /** Total de instancias por estado; `size: 1` para traer sólo el contador. */
  instancesCount: (key: string, status: "" | "true" | "false") =>
    queryOptions({
      queryKey: workflowAdminKeys.instancesCount(key, status),
      queryFn: () =>
        http.get<WorkflowAdminPage<WorkflowAdminInstance>>(`${BASE}/instances`, {
          params: {
            processDefinitionKey: key || undefined,
            finished: status || undefined,
            page: 0,
            size: 1,
          },
        }),
    }),

  tasks: (key: string, page: number) =>
    queryOptions({
      queryKey: workflowAdminKeys.tasks(key, page),
      queryFn: () =>
        http.get<WorkflowAdminPage<WorkflowAdminTask>>(`${BASE}/tasks`, {
          params: { processDefinitionKey: key || undefined, page, size: 20 },
        }),
    }),

  /** Total de tareas activas; `size: 1` para traer sólo el contador. */
  tasksCount: (key: string) =>
    queryOptions({
      queryKey: workflowAdminKeys.tasksCount(key),
      queryFn: () =>
        http.get<WorkflowAdminPage<WorkflowAdminTask>>(`${BASE}/tasks`, {
          params: { processDefinitionKey: key || undefined, page: 0, size: 1 },
        }),
    }),
}

export function useDeployBpmn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: DeployBpmnPayload) =>
      http.post<WorkflowDefinition, DeployBpmnPayload>(
        `${BASE}/definitions/deploy`,
        payload,
      ),
    onSuccess: (definition) => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success(
        `Proceso '${definition.key}' desplegado (versión ${definition.version})`,
      )
    },
    onError: (err) =>
      toast.error(getErrorMessage(err) || "Error al desplegar el BPMN"),
  })
}

export function useToggleDefinition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, suspend }: { id: string; suspend: boolean }) =>
      http.post<void>(
        `${BASE}/definitions/${encodeURIComponent(id)}/${suspend ? "suspend" : "activate"}`,
      ),
    onSuccess: (_, { suspend }) => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.definitions() })
      toast.success(suspend ? "Definición suspendida" : "Definición activada")
    },
    onError: (err) =>
      toast.error(getErrorMessage(err) || "Error al cambiar el estado"),
  })
}

export type WorkflowRegistro = {
  id: string
  codigo: string
  nombre: string
  descripcion: string | null
  modulo: string
  processDefinitionKey: string
}

export type WorkflowRegistroPayload = Omit<WorkflowRegistro, "id">

export const workflowRegistroQueries = {
  list: () =>
    queryOptions({
      queryKey: [...workflowAdminKeys.all, "registro"] as const,
      queryFn: () =>
        http.get<{ content: WorkflowRegistro[] }>("/workflows", {
          params: { page: 0, size: 100, sortBy: "codigo", direction: "asc" },
        }),
    }),
}

export function useSaveWorkflowRegistro() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: WorkflowRegistroPayload }) =>
      id
        ? http.put<WorkflowRegistro, WorkflowRegistroPayload>(`/workflows/${id}`, payload)
        : http.post<WorkflowRegistro, WorkflowRegistroPayload>("/workflows", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success("Registro de workflow guardado")
    },
    onError: (err) => toast.error(getErrorMessage(err) || "Error al guardar"),
  })
}

export function useDeleteWorkflowRegistro() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => http.delete<void>(`/workflows/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success("Registro eliminado")
    },
    onError: (err) => toast.error(getErrorMessage(err) || "Error al eliminar"),
  })
}

export type TaskFieldConfig = {
  id: string
  name: string | null
  type: string
  required: boolean
  writable: boolean
  component: string | null
  source: string | null
  url: string | null
  valueField: string | null
  params: string | null
}

export type TaskProperty = { name: string; value: string | null }

export type TaskConfig = {
  taskKey: string
  name: string
  assignee: string | null
  candidateGroups: string | null
  fields: TaskFieldConfig[]
  properties: TaskProperty[]
}

export const workflowTaskConfigQueries = {
  list: (definitionId?: string | null) =>
    queryOptions({
      queryKey: [...workflowAdminKeys.all, "task-config", definitionId ?? ""] as const,
      queryFn: () =>
        http.get<TaskConfig[]>(
          `${BASE}/definitions/${encodeURIComponent(definitionId!)}/tasks`,
        ),
      enabled: Boolean(definitionId),
    }),
}

export function useUpdateTaskConfig() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      definitionId,
      task,
    }: {
      definitionId: string
      task: TaskConfig
    }) =>
      http.put<WorkflowDefinition, TaskConfig>(
        `${BASE}/definitions/${encodeURIComponent(definitionId)}/tasks/${encodeURIComponent(task.taskKey)}`,
        task,
      ),
    onSuccess: (definition) => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success(
        `Tarea guardada. Nueva versión v${definition.version} de '${definition.key}'`,
      )
    },
    onError: (err) => toast.error(getErrorMessage(err) || "Error al guardar la tarea"),
  })
}

/** Transición BPMN: nombre legible del sequenceFlow y su condición sin `${}`. */
export type WorkflowFlow = {
  flowId: string
  sourceRef: string
  sourceName: string | null
  targetRef: string
  targetName: string | null
  name: string | null
  condition: string | null
}

export type FlowConditionPayload = {
  name: string | null
  condition: string | null
}

export type CreateTaskPayload = {
  taskKey: string
  name: string
  assignee: string | null
  candidateGroups: string | null
  fields: TaskFieldConfig[]
  properties: TaskProperty[]
  insertAfterFlowId: string
}

export const workflowFlowQueries = {
  list: (definitionId?: string | null) =>
    queryOptions({
      queryKey: workflowAdminKeys.flows(definitionId ?? ""),
      queryFn: () =>
        http.get<WorkflowFlow[]>(
          `${BASE}/definitions/${encodeURIComponent(definitionId!)}/flows`,
        ),
      enabled: Boolean(definitionId),
    }),
}

export function useUpdateFlowCondition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      definitionId,
      flowId,
      payload,
    }: {
      definitionId: string
      flowId: string
      payload: FlowConditionPayload
    }) =>
      http.put<WorkflowDefinition, FlowConditionPayload>(
        `${BASE}/definitions/${encodeURIComponent(definitionId)}/flows/${encodeURIComponent(flowId)}`,
        payload,
      ),
    onSuccess: (definition) => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success(
        `Condición guardada. Nueva versión v${definition.version} de '${definition.key}'`,
      )
    },
    onError: (err) => toast.error(getErrorMessage(err) || "Error al guardar la condición"),
  })
}

export function useCreateWorkflowTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      definitionId,
      payload,
    }: {
      definitionId: string
      payload: CreateTaskPayload
    }) =>
      http.post<WorkflowDefinition, CreateTaskPayload>(
        `${BASE}/definitions/${encodeURIComponent(definitionId)}/tasks`,
        payload,
      ),
    onSuccess: (definition) => {
      queryClient.invalidateQueries({ queryKey: workflowAdminKeys.all })
      toast.success(
        `Tarea creada. Nueva versión v${definition.version} de '${definition.key}'`,
      )
    },
    onError: (err) => toast.error(getErrorMessage(err) || "Error al crear la tarea"),
  })
}
