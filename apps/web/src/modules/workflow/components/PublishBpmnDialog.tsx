import { Rocket } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog"

import type { WorkflowDefinition } from "../api/workflow-admin.api"

export function PublishBpmnDialog({
  open,
  onOpenChange,
  definition,
  isPending,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  definition: WorkflowDefinition | null
  isPending: boolean
  onConfirm: () => void
}) {
  const isNewVersion = definition !== null
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="default" className="max-w-md sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-primary/10 text-primary">
            <Rocket />
          </AlertDialogMedia>
          <AlertDialogTitle>
            {isNewVersion
              ? `Publicar v${definition.version + 1} de ${definition.name || definition.key}`
              : "Desplegar nuevo proceso"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isNewVersion
              ? "Se creará una nueva versión del proceso. Las instancias en curso conservan la versión con la que iniciaron."
              : "El BPMN se validará y registrará en Flowable. Podrás configurar tareas y condiciones después."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={isPending} onClick={onConfirm}>
            {isPending
              ? "Publicando…"
              : isNewVersion
                ? "Publicar versión"
                : "Desplegar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
