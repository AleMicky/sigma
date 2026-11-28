import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"

import { routes } from "@/app/config/routes"
import { useAuthStore } from "@/app/store/auth.store"
import { isAdminUser } from "@/shared/hooks/use-allowed-nav-items"

export const Route = createFileRoute("/_dashboard/flowable")({
  beforeLoad: ({ context }) => {
    const roles =
      useAuthStore.getState().user?.roles ?? context.auth.user?.roles ?? []

    if (!isAdminUser(roles)) {
      throw redirect({ to: routes.home, replace: true })
    }
  },
  component: FlowableLayout,
})

function FlowableLayout() {
  return <Outlet />
}
