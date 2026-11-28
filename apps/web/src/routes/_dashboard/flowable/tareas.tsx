import { createFileRoute } from "@tanstack/react-router"

import { TareasFlowablePage } from "@/modules/workflow/pages/WorkflowAdminPage"

export const Route = createFileRoute("/_dashboard/flowable/tareas")({
  component: TareasFlowablePage,
})
