import { Power, PowerOff } from "lucide-react"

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
import { cn } from "@/shared/lib/utils"

import type { Activo } from "../api/activo.service"

type ConfirmToggleActivoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  activo: Activo | null
  isPending?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmToggleActivoDialog({
  open,
  onOpenChange,
  activo,
  isPending = false,
  onConfirm,
}: Readonly<ConfirmToggleActivoDialogProps>) {
  const isCurrentlyActivo = activo?.activo !== false
  const title = isCurrentlyActivo
    ? "Dar de baja activo"
    : "Dar de alta activo"
  const description = isCurrentlyActivo
    ? `¿Estás seguro de que deseas dar de baja "${activo?.nombre}" (${activo?.codigo})? El activo quedará marcado como de baja.`
    : `¿Estás seguro de que deseas dar de alta "${activo?.nombre}" (${activo?.codigo})? El activo volverá a estar activo en el inventario.`
  const confirmLabel = isCurrentlyActivo ? "Dar de baja" : "Dar de alta"
  const pendingLabel = isCurrentlyActivo
    ? "Dando de baja…"
    : "Dando de alta…"

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia
            className={cn(
              isCurrentlyActivo
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
            )}
          >
            {isCurrentlyActivo ? <PowerOff /> : <Power />}
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            className={cn(
              isCurrentlyActivo
                ? "bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500"
                : "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500",
            )}
            onClick={() => {
              void onConfirm()
            }}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
