import * as React from "react"
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  MapPin,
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
import {
  OptionsCombobox,
  type OptionsComboboxOption,
} from "@/shared/components/options-combobox"
import { Badge } from "@/shared/components/ui/badge"
import { Button } from "@/shared/components/ui/button"
import { Card } from "@/shared/components/ui/card"
import { Skeleton } from "@/shared/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table"
import { formatDate } from "@/shared/lib/format-date"
import { cn } from "@/shared/lib/utils"

import { DisponibilidadActivoDetalleDialog } from "./DisponibilidadActivoDetalleDialog"

const PAGE_SIZE_OPTIONS: OptionsComboboxOption[] = [
  { value: "10", label: "10" },
  { value: "20", label: "20" },
  { value: "50", label: "50" },
  { value: "100", label: "100" },
]

export interface DisponibilidadTableProps {
  activos: Activo[]
  isLoading?: boolean
  currentPage: number
  pageSize: number
  totalElements: number
  totalPages: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function DisponibilidadTable({
  activos,
  isLoading = false,
  currentPage,
  pageSize,
  totalElements,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: Readonly<DisponibilidadTableProps>) {
  const [selectedActivo, setSelectedActivo] = React.useState<Activo | null>(null)
  const [detalleOpen, setDetalleOpen] = React.useState(false)

  const handleVerDetalle = (activo: Activo) => {
    setSelectedActivo(activo)
    setDetalleOpen(true)
  }

  return (
    <>
      <Card className="border-border/60 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-8 w-10 px-2 text-center">Nº</TableHead>
                <TableHead className="h-8 min-w-[115px] px-2.5">Código</TableHead>
                <TableHead className="h-8 min-w-[210px] px-2.5">Activo</TableHead>
                <TableHead className="h-8 min-w-[140px] px-2.5">Tipo</TableHead>
                <TableHead className="h-8 min-w-[145px] px-2.5">Ubicación</TableHead>
                <TableHead className="h-8 min-w-[140px] px-2.5">Estado Operativo</TableHead>
                <TableHead className="h-8 min-w-[100px] px-2.5 text-center">Adquisición</TableHead>
                <TableHead className="h-8 min-w-[80px] px-2.5 text-center">Registro</TableHead>
                <TableHead className="h-8 w-14 px-2 text-center print:hidden">Ver</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody className="text-xs divide-y divide-border/40">
              {isLoading &&
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={`skeleton-activo-${i}`}>
                    <TableCell className="py-2 px-2"><Skeleton className="h-3.5 w-5 mx-auto" /></TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell className="py-2 px-2.5">
                      <div className="flex items-center gap-2">
                        <Skeleton className="size-8 rounded-md shrink-0" />
                        <div className="space-y-1 flex-1">
                          <Skeleton className="h-3.5 w-32" />
                          <Skeleton className="h-2.5 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-3.5 w-16 mx-auto" /></TableCell>
                    <TableCell className="py-2 px-2.5"><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                    <TableCell className="py-2 px-2"><Skeleton className="h-6 w-14 mx-auto" /></TableCell>
                  </TableRow>
                ))}

              {!isLoading && activos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="h-36 text-center">
                    <div className="flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
                      <div className="p-2.5 rounded-full bg-muted/60">
                        <Inbox className="h-5 w-5 stroke-[1.5]" />
                      </div>
                      <p className="font-medium text-xs text-foreground">
                        No se encontraron activos
                      </p>
                      <p className="text-[11px] max-w-sm">
                        Ajuste o limpie los filtros para visualizar otros activos disponibles.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {!isLoading &&
                activos.map((activo, index) => {
                  const itemIndex = currentPage * pageSize + index + 1
                  const estadoColor = activo.estadoOperativo?.color || "#6B7280"
                  const estadoNombre = activo.estadoOperativo?.nombre || "Sin Estado"
                  const tipoColor =
                    activo.tipoActivo?.color && isHexColor(activo.tipoActivo.color)
                      ? normalizeHexColor(activo.tipoActivo.color)
                      : DEFAULT_TIPO_ACTIVO_COLOR

                  return (
                    <TableRow
                      key={activo.id}
                      className={cn(
                        "group hover:bg-muted/35 transition-colors",
                        !activo.activo && "opacity-75",
                      )}
                    >
                      {/* Nº */}
                      <TableCell className="py-1.5 px-2 text-center font-mono text-[11px] tabular-nums text-muted-foreground">
                        {itemIndex}
                      </TableCell>

                      {/* Código */}
                      <TableCell className="py-1.5 px-2.5">
                        <div className="flex flex-col gap-0.5 items-start">
                          <span className="font-mono text-[11px] font-semibold text-foreground/90 bg-muted/60 px-1.5 py-0.5 rounded">
                            {activo.codigo}
                          </span>
                          {activo.codigoAlternativo && (
                            <span
                              className="font-mono text-[10px] text-muted-foreground"
                              title="Código alternativo"
                            >
                              Alt: {activo.codigoAlternativo}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Nombre + Thumbnail interactivo */}
                      <TableCell className="py-1.5 px-2.5">
                        <button
                          type="button"
                          onClick={() => handleVerDetalle(activo)}
                          className="flex items-center gap-2.5 text-left min-w-0 w-full group/item cursor-pointer focus-visible:outline-none"
                          title={`Ver ficha técnica de ${activo.nombre}`}
                        >
                          {activo.urlImagen ? (
                            <AuthenticatedImage
                              src={activo.urlImagen}
                              alt={activo.nombre}
                              className="size-8 rounded-md object-cover border border-border/60 shrink-0 transition-transform duration-200 group-hover/item:scale-105"
                              fallbackClassName="size-8 rounded-md bg-muted/60 border border-border/40 flex items-center justify-center text-muted-foreground shrink-0"
                              fallback={<Boxes className="h-3.5 w-3.5" />}
                            />
                          ) : (
                            <div className="size-8 rounded-md bg-muted/60 border border-border/40 flex items-center justify-center text-muted-foreground shrink-0">
                              <Boxes className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium text-xs text-foreground truncate group-hover/item:text-primary transition-colors">
                              {activo.nombre}
                            </span>
                            <div className="flex items-center gap-1.5 min-w-0">
                              {activo.descripcion && (
                                <span
                                  className="text-[10.5px] text-muted-foreground truncate max-w-[220px]"
                                  title={activo.descripcion}
                                >
                                  {activo.descripcion}
                                </span>
                              )}
                              {activo.enProcesoMantenimiento && (
                                <span
                                  className="inline-flex items-center gap-0.5 shrink-0 rounded bg-amber-500/10 px-1 py-px text-[9.5px] font-medium text-amber-700 dark:text-amber-400"
                                  title={
                                    activo.solicitudActivaNumero
                                      ? `En mantenimiento (${activo.solicitudActivaNumero})`
                                      : "En proceso de mantenimiento"
                                  }
                                >
                                  <Wrench className="h-2.5 w-2.5" />
                                  {activo.solicitudActivaNumero ?? "Mant."}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      </TableCell>

                      {/* Tipo de Activo */}
                      <TableCell className="py-1.5 px-2.5">
                        <div className="flex items-center gap-1.5 text-foreground/85">
                          {activo.tipoActivo ? (
                            <>
                              <span
                                className="flex size-5 shrink-0 items-center justify-center rounded"
                                style={{
                                  backgroundColor: `${tipoColor}1A`,
                                  color: tipoColor,
                                }}
                              >
                                <TipoActivoIcon
                                  name={activo.tipoActivo.icono}
                                  className="size-3"
                                />
                              </span>
                              <span className="truncate max-w-[140px]" title={activo.tipoActivo.nombre}>
                                {activo.tipoActivo.nombre}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </TableCell>

                      {/* Ubicación */}
                      <TableCell className="py-1.5 px-2.5">
                        <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
                          <MapPin className="h-3 w-3 text-rose-500 shrink-0" />
                          <span
                            className="truncate max-w-[150px] text-foreground/80"
                            title={activo.ubicacion?.nombre || undefined}
                          >
                            {activo.ubicacion?.nombre || "—"}
                          </span>
                        </div>
                      </TableCell>

                      {/* Estado Operativo */}
                      <TableCell className="py-1.5 px-2.5">
                        <Badge
                          className="text-[10.5px] font-medium px-2 py-0.5 border inline-flex items-center gap-1.5 whitespace-nowrap"
                          style={{
                            backgroundColor: `${estadoColor}15`,
                            color: estadoColor,
                            borderColor: `${estadoColor}40`,
                          }}
                        >
                          <span
                            className="inline-block size-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: estadoColor }}
                          />
                          {estadoNombre}
                        </Badge>
                      </TableCell>

                      {/* Fecha Adquisición */}
                      <TableCell className="py-1.5 px-2.5 text-center font-mono text-[11px] tabular-nums text-muted-foreground whitespace-nowrap">
                        {activo.fechaAdquisicion ? formatDate(activo.fechaAdquisicion) : "—"}
                      </TableCell>

                      {/* Estado Registro */}
                      <TableCell className="py-1.5 px-2.5 text-center">
                        <Badge
                          variant={activo.activo ? "outline" : "secondary"}
                          className={cn(
                            "text-[10px] px-1.5 py-0",
                            activo.activo
                              ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                              : "text-muted-foreground",
                          )}
                        >
                          {activo.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>

                      {/* Acciones */}
                      <TableCell className="py-1.5 px-2 text-center print:hidden">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleVerDetalle(activo)}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          title="Ver ficha técnica"
                          aria-label={`Ver ficha técnica de ${activo.nombre}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
            </TableBody>
          </Table>
        </div>

        {/* Paginación compacta */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-border/40 bg-muted/20 text-[11px] text-muted-foreground print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="tabular-nums">
              <strong className="text-foreground">
                {activos.length > 0 ? currentPage * pageSize + 1 : 0}–
                {Math.min((currentPage + 1) * pageSize, totalElements)}
              </strong>{" "}
              de <strong className="text-foreground">{totalElements}</strong>
            </span>

            <div className="flex items-center gap-1.5 pl-2.5 border-l border-border/50">
              <span className="hidden sm:inline">Filas:</span>
              <OptionsCombobox
                options={PAGE_SIZE_OPTIONS}
                value={String(pageSize)}
                onValueChange={(val) => {
                  if (val) onPageSizeChange(Number(val))
                }}
                ariaLabel="Registros por página"
                size="sm"
                className="w-16"
              />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 0 || isLoading}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>

            <span className="px-2 text-[11px] font-medium tabular-nums text-foreground">
              {totalPages === 0 ? 0 : currentPage + 1} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage + 1 >= totalPages || isLoading}
              aria-label="Página siguiente"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Diálogo Detalle */}
      <DisponibilidadActivoDetalleDialog
        activo={selectedActivo}
        open={detalleOpen}
        onOpenChange={setDetalleOpen}
      />
    </>
  )
}
