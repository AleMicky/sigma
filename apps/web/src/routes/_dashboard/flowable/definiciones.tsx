import { createFileRoute } from "@tanstack/react-router"

import { DefinicionesFlowablePage } from "@/modules/workflow/pages/WorkflowAdminPage"

export const Route = createFileRoute("/_dashboard/flowable/definiciones")({
  component: DefinicionesFlowablePage,
})
