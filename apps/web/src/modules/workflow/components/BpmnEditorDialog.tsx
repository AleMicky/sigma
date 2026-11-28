import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { FileCode2, Upload } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/shared/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog"
import { Input } from "@/shared/components/ui/input"
import { ListSkeleton } from "@/shared/components/list-skeleton"
import { Textarea } from "@/shared/components/ui/textarea"

import {
  useDeployBpmn,
  workflowAdminQueries,
  type WorkflowDefinition,
} from "../api/workflow-admin.api"
import { FlowableErrorPanel } from "./FlowableErrorPanel"

const MAX_FILE_BYTES = 1_000_000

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

  const xml = draftXml ?? bpmnQuery.data?.xml ?? ""
  const resourceName =
    draftName ??
    bpmnQuery.data?.resourceName ??
    (definition ? `${definition.key}.bpmn20.xml` : "")

  async function handleFile(file?: File) {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      toast.error("El archivo supera 1 MB")
      return
    }
    setDraftXml(await file.text())
    setDraftName(file.name)
  }

  function handleDeploy() {
    deploy.mutate({ resourceName, xml }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-heading">
            {definition
              ? `BPMN · ${definition.name || definition.key} (v${definition.version})`
              : "Desplegar nuevo BPMN"}
          </DialogTitle>
          <DialogDescription>
            Al desplegar se crea una nueva versión; las instancias en curso conservan la versión
            con la que iniciaron.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Nombre del recurso"
              className="max-w-xs bg-card"
              placeholder="miProceso.bpmn20.xml"
              value={resourceName}
              onChange={(event) => setDraftName(event.target.value)}
            />
            <input
              ref={fileRef}
              type="file"
              accept=".bpmn,.xml"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload /> Cargar archivo
            </Button>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileCode2 className="size-3.5" />
            Archivos BPMN 2.0 · máximo 1 MB · se valida antes de desplegar
          </p>
        </div>

        {definition && bpmnQuery.isLoading ? (
          <ListSkeleton />
        ) : definition && bpmnQuery.isError ? (
          <FlowableErrorPanel onRetry={() => void bpmnQuery.refetch()} />
        ) : (
          <Textarea
            aria-label="XML BPMN"
            className="h-[46vh] font-mono text-xs"
            spellCheck={false}
            value={xml}
            onChange={(event) => setDraftXml(event.target.value)}
          />
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={deploy.isPending || !xml.trim() || !resourceName.trim()}
            onClick={handleDeploy}
          >
            {deploy.isPending ? "Desplegando…" : "Desplegar nueva versión"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
