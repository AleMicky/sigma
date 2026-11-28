import { AlertCircle, RotateCcw } from "lucide-react"

import { EmptyState } from "@/shared/components/empty-state"
import { Button } from "@/shared/components/ui/button"

export function FlowableErrorPanel({
  title = "No se pudo cargar la información",
  description,
  onRetry,
}: {
  title?: string
  description?: string
  onRetry: () => void
}) {
  return (
    <div role="alert" className="text-destructive">
      <EmptyState
        icon={<AlertCircle className="size-8 text-destructive/70" />}
        title={title}
        description={description}
        action={
          <Button size="sm" variant="outline" onClick={onRetry}>
            <RotateCcw /> Reintentar
          </Button>
        }
      />
    </div>
  )
}
