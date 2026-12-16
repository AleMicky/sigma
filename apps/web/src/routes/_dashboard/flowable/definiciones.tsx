import { createFileRoute } from "@tanstack/react-router"

import { DefinicionesFlowablePage } from "@/modules/workflow/pages/DefinicionesFlowablePage"

export const Route = createFileRoute("/_dashboard/flowable/definiciones")({
  component: DefinicionesFlowablePage,
})
