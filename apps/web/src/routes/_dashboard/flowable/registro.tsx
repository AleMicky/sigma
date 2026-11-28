import { createFileRoute } from "@tanstack/react-router"

import { RegistroFlowablePage } from "@/modules/workflow/pages/WorkflowAdminPage"

export const Route = createFileRoute("/_dashboard/flowable/registro")({
  component: RegistroFlowablePage,
})
