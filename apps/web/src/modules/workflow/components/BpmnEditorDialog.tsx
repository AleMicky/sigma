import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { FileCode2, RotateCcw, Upload } from "lucide-react"
import { toast } from "sonner"

import { StatusBadge } from "@/shared/components/status-badge"
import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { Field, FieldLabel } from "@/shared/components/ui/field"
import { Input } from "@/shared/components/ui/input"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useDeployBpmn,
  workflowAdminQueries,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import { countBpmnLineChanges, hasBpmnChanges } from "../lib/definition-version.utils"
import { FlowableErrorPanel } from "./FlowableErrorPanel"
import { PublishBpmnDialog } from "./PublishBpmnDialog"

const MAX_FILE_BYTES = 1_000_000

/** Editor de BPMN: despliega un proceso nuevo o publica una nueva versión si hay cambios. */
export function BpmnEditorDialog({
  definition,
  onClose,
}: {
  definition: WorkflowDefinition | null
  onClose: () => void
}) {
  const bpmnQuery = useQuery(workflowAdminQueries.bpmn(definition?.id))
  const deploy = useDeployBpmn()
  const fileRef = useRef<HTMLInputElement>(null)
  const [draftXml, setDraftXml] = useState<string | null>(null)
  const [draftName, setDraftName] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const originalXml = bpmnQuery.data?.xml ?? ""
  const xml = draftXml ?? originalXml
  const resourceName =
    draftName ??
    bpmnQuery.data?.resourceName ??
    (definition ? `${definition.key}.bpmn20.xml` : "")
  const isVersion = definition !== null
  const changed = hasBpmnChanges(isVersion ? originalXml : "", xml)
  const hasChanges = isVersion ? changed : Boolean(xml.trim())
  const stats = hasChanges ? countBpmnLineChanges(originalXml, xml) : null
  const canPublish =
    hasChanges && Boolean(resourceName.trim()) && !(isVersion && bpmnQuery.isError)

  async function handleFile(file?: File) {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      toast.error("El archivo supera 1 MB")
      return
    }
    setDraftXml(await file.text())
    setDraftName(file.name)
  }

  function resetDraft() {
    setDraftXml(null)
    setDraftName(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  function handleConfirm() {
    deploy.mutate(
      { resourceName, xml },
      {
        onSuccess: () => {
          setConfirming(false)
          onClose()
        },
        onError: () => setConfirming(false),
      },
    )
  }

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && !confirming && onClose()}>
        <DialogContent className="sm:max-w-4xl lg:max-w-5xl">
          <DialogHeader>
            <DialogTitle className="font-heading pr-10">
              {isVersion ? "Publicar nueva versión" : "Desplegar BPMN"}
            </DialogTitle>
            <DialogDescription>
              {isVersion
                ? `v${definition.version} → v${definition.version + 1} · las instancias en curso conservan la versión actual.`
                : "Valida y registra un proceso nuevo en Flowable."}
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <StatusBadge variant={isVersion ? "indigo" : "info"} dot={false}>
                {isVersion ? `Versión actual v${definition.version}` : "Nuevo proceso"}
              </StatusBadge>
              <StatusBadge variant={hasChanges ? "info" : "neutral"} dot={false}>
                {hasChanges ? "Cambios listos para publicar" : "Sin cambios"}
              </StatusBadge>
              {stats && (
                <span className="font-mono text-xs text-muted-foreground">
                  +{stats.added} / −{stats.removed} líneas
                </span>
              )}
            </div>
          </DialogHeader>

          <DialogBody>
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                {isVersion ? (
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">Recurso</p>
                    <p className="truncate font-mono text-xs">{resourceName}</p>
                  </div>
                ) : (
                  <Input
                    aria-label="Nombre del recurso"
                    className="min-w-0 max-w-xs flex-1 bg-card"
                    placeholder="miProceso.bpmn20.xml"
                    value={resourceName}
                    onChange={(event) => setDraftName(event.target.value)}
                  />
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".bpmn,.xml"
                  className="hidden"
                  aria-label="Archivo BPMN"
                  onChange={(event) => void handleFile(event.target.files?.[0])}
                />
                <Button variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload /> {isVersion ? "Reemplazar con archivo" : "Cargar archivo"}
                </Button>
                {hasChanges && (
                  <Button variant="ghost" onClick={resetDraft}>
                    <RotateCcw /> Restablecer
                  </Button>
                )}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileCode2 className="size-3.5" />
                BPMN 2.0 · máximo 1 MB · se valida antes de publicar
              </p>
            </div>

            {isVersion && bpmnQuery.isLoading ? (
              <ListSkeleton />
            ) : isVersion && bpmnQuery.isError ? (
              <FlowableErrorPanel
                title="No se pudo leer el BPMN actual"
                description="No es posible publicar una versión sin la definición vigente."
                onRetry={() => void bpmnQuery.refetch()}
              />
            ) : (
              <Field>
                <FieldLabel htmlFor="wf-bpmn-xml">XML BPMN</FieldLabel>
                <Textarea
                  id="wf-bpmn-xml"
                  className="h-[46vh] max-h-[36rem] min-h-[16rem] font-mono text-xs"
                  placeholder="Pega aquí el XML BPMN o carga un archivo…"
                  spellCheck={false}
                  value={xml}
                  onChange={(event) => setDraftXml(event.target.value)}
                />
              </Field>
            )}
          </DialogBody>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={!canPublish || deploy.isPending} onClick={() => setConfirming(true)}>
              {deploy.isPending
                ? "Publicando…"
                : isVersion
                  ? "Publicar versión"
                  : "Desplegar BPMN"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PublishBpmnDialog
        open={confirming}
        onOpenChange={setConfirming}
        definition={definition}
        isPending={deploy.isPending}
        onConfirm={handleConfirm}
      />
    </>
  )
}
