import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_dashboard/flowable/")({
  beforeLoad: () => {
    throw redirect({ to: "/flowable/definiciones", replace: true })
  },
})
