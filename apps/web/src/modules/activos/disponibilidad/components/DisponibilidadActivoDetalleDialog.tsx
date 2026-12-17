import {
  Activity,
  Calendar,
  ImageIcon,
  Layers,
  MapPin,
  Tag,
  Wrench,
} from "lucide-react"

import type { Activo } from "@/modules/activos/activo/api/activo.service"
import {
  DEFAULT_TIPO_ACTIVO_COLOR,
  isHexColor,
  normalizeHexColor,
} from "@/modules/activos/tipo-activo/lib/tipo-activo-colors"
import { TipoActivoIcon } from "@/modules/activos/tipo-activo/lib/tipo-activo-icons"
import { AuthenticatedImage } from "@/shared/components/authenticated-image"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { formatDate } from "@/shared/lib/format-date"

export interface DisponibilidadActivoDetalleDialogProps {
  activo: Activo | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DisponibilidadActivoDetalleDialog({
  activo,
  open,
  onOpenChange,
}: Readonly<DisponibilidadActivoDetalleDialogProps>) {
  if (!activo) return null

  const estadoColor = activo.estadoOperativo?.color || "#6B7280"
  const estadoNombre = activo.estadoOperativo?.nombre || "Sin Estado"
  const tipoColor =
    activo.tipoActivo?.color && isHexColor(activo.tipoActivo.color)
      ? normalizeHexColor(activo.tipoActivo.color)
      : DEFAULT_TIPO_ACTIVO_COLOR

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto p-4 sm:p-5 gap-3">
        {/* Header compacto */}
        <DialogHeader className="border-b border-border/50 pb-2.5 pr-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: `${tipoColor}1A`,
                  color: tipoColor,
                }}
              >
                <TipoActivoIcon
                  name={activo.tipoActivo?.icono}
                  className="size-4"
                />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-sm sm:text-base font-semibold leading-tight truncate">
                  {activo.nombre}
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  {activo.codigo}
                  {activo.codigoAlternativo ? ` · Alt: ${activo.codigoAlternativo}` : ""}
                </DialogDescription>
              </div>
            </div>

            <Badge
              className="text-[11px] font-medium px-2 py-0.5 border shrink-0 inline-flex items-center gap-1.5"
              style={{
                backgroundColor: `${estadoColor}15`,
                color: estadoColor,
                borderColor: `${estadoColor}40`,
              }}
            >
              <span
                className="inline-block size-1.5 rounded-full"
                style={{ backgroundColor: estadoColor }}
              />
              {estadoNombre}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          {/* Bloque principal: Imagen + Metadatos clave */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Imagen compacta */}
            <div className="w-full sm:w-44 h-36 sm:h-32 shrink-0 rounded-lg overflow-hidden border border-border/60 bg-muted/30 flex items-center justify-center">
              {activo.urlImagen ? (
                <AuthenticatedImage
                  src={activo.urlImagen}
                  alt={activo.nombre}
                  className="size-full object-cover"
                  fallbackClassName="size-full bg-muted/40 flex flex-col items-center justify-center text-muted-foreground/60"
                  fallback={
                    <div className="flex flex-col items-center gap-1">
                      <ImageIcon className="h-6 w-6 opacity-40" />
                      <span className="text-[10px]">No disponible</span>
                    </div>
                  }
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground/60">
                  <ImageIcon className="h-6 w-6 opacity-40" />
                  <span className="text-[10px]">Sin imagen</span>
                </div>
              )}
            </div>

            {/* Metadatos en grilla compacta */}
            <div className="flex-1 grid grid-cols-2 gap-2 content-start">
              <div className="rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2">
                <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  <Tag className="h-3 w-3 text-primary" />
                  Tipo de Activo
                </span>
                <p className="mt-0.5 font-medium text-foreground truncate" title={activo.tipoActivo?.nombre || undefined}>
                  {activo.tipoActivo?.nombre || "No especificado"}
                </p>
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2">
                <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  <MapPin className="h-3 w-3 text-rose-500" />
                  Ubicación
                </span>
                <p className="mt-0.5 font-medium text-foreground truncate" title={activo.ubicacion?.nombre || undefined}>
                  {activo.ubicacion?.nombre || "Sin asignar"}
                </p>
                {activo.ubicacion?.codigo && (
                  <p className="text-[10px] font-mono text-muted-foreground truncate">
                    {activo.ubicacion.codigo}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2">
                <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  <Calendar className="h-3 w-3 text-muted-foreground" />
                  Adquisición
                </span>
                <p className="mt-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
                  {activo.fechaAdquisicion ? formatDate(activo.fechaAdquisicion) : "No registrada"}
                </p>
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block">
                  Registro
                </span>
                <Badge
                  variant={activo.activo ? "outline" : "secondary"}
                  className={
                    activo.activo
                      ? "mt-1 text-[10px] px-1.5 py-0 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                      : "mt-1 text-[10px] px-1.5 py-0 text-muted-foreground"
                  }
                >
                  {activo.activo ? "Activo" : "Inactivo"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Condición operativa y mantenimiento activo */}
          <div
            className="rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2"
            style={{
              backgroundColor: `${estadoColor}0D`,
              borderColor: `${estadoColor}33`,
            }}
          >
            <div className="flex items-start gap-2 min-w-0">
              <Activity
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: estadoColor }}
              />
              <div className="min-w-0">
                <p className="font-medium text-foreground">
                  Condición Operativa:{" "}
                  <span className="font-semibold" style={{ color: estadoColor }}>
                    {estadoNombre}
                  </span>
                </p>
                {activo.estadoOperativo?.descripcion && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {activo.estadoOperativo.descripcion}
                  </p>
                )}
              </div>
            </div>

            {activo.enProcesoMantenimiento && (
              <Badge
                variant="outline"
                className="text-[10.5px] gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              >
                <Wrench className="h-3 w-3" />
                En mantenimiento
                {activo.solicitudActivaNumero ? ` · ${activo.solicitudActivaNumero}` : ""}
              </Badge>
            )}
          </div>

          {/* Descripción técnica */}
          {activo.descripcion && (
            <div className="rounded-lg border border-border/50 px-3 py-2 space-y-1">
              <span className="font-medium text-foreground flex items-center gap-1.5 text-[11px]">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                Descripción y Observaciones
              </span>
              <p className="text-muted-foreground leading-relaxed text-[11.5px]">
                {activo.descripcion}
              </p>
            </div>
          )}
        </div>

        {/* Footer compacto */}
        <div className="flex items-center justify-end pt-2.5 border-t border-border/50">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs"
          >
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
