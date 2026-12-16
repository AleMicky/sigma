import { createFileRoute } from "@tanstack/react-router"

import { InstanciasFlowablePage } from "@/modules/workflow/pages/InstanciasFlowablePage"

export const Route = createFileRoute("/_dashboard/flowable/instancias")({
  component: InstanciasFlowablePage,
})
