import { createFileRoute } from "@tanstack/react-router"

import { DefinitionConfigPage } from "@/modules/workflow/pages/DefinitionConfigPage"

export const Route = createFileRoute("/_dashboard/flowable/configuracion/$definitionId")({
  component: RouteComponent,
})

function RouteComponent() {
  const { definitionId } = Route.useParams()
  return <DefinitionConfigPage definitionId={definitionId} />
}
