import { CircleDot, Flag, GitBranch, ListChecks, Play, type LucideIcon } from "lucide-react"

import { cn } from "@/shared/lib/utils"

import { friendlyAssignee } from "./workflow-config-helpers"
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  nodeKind,
  type PositionedNode,
  type ProcessNodeKind,
} from "../lib/process-graph.utils"

const KIND: Record<
  ProcessNodeKind,
  { label: string; icon: LucideIcon; iconClass: string }
> = {
  start: { label: "Inicio", icon: Play, iconClass: "bg-primary/10 text-primary" },
  task: { label: "Tarea", icon: ListChecks, iconClass: "bg-success/10 text-success" },
  gateway: { label: "Compuerta", icon: GitBranch, iconClass: "bg-warning/10 text-warning" },
  end: { label: "Fin", icon: Flag, iconClass: "bg-muted text-muted-foreground" },
  step: { label: "Paso", icon: CircleDot, iconClass: "bg-info/10 text-info" },
}

/** Nodo del diagrama: resume el paso y permite abrir su configuración. */
export function ProcessNodeCard({
  node,
  selected,
  onSelect,
}: {
  node: PositionedNode
  selected: boolean
  onSelect: (id: string) => void
}) {
  const kind = KIND[nodeKind(node)]
  const Icon = kind.icon

  return (
    <button
      type="button"
      aria-current={selected ? "true" : undefined}
      aria-label={`${kind.label}: ${node.name} (${node.id})`}
      title={`${node.name} · ${node.id}`}
      onClick={() => onSelect(node.id)}
      style={{ left: node.x, top: node.y, width: NODE_WIDTH, height: NODE_HEIGHT }}
      className={cn(
        "absolute flex flex-col gap-1 rounded-xl border bg-card p-2.5 text-left shadow-xs transition-all hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        selected
          ? "border-primary/50 bg-primary/5 ring-2 ring-primary/30"
          : "border-border/80 hover:border-primary/30",
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-md",
            kind.iconClass,
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
          {kind.label}
        </span>
        <span className="ml-auto truncate font-mono text-[10px] text-muted-foreground">
          {node.id}
        </span>
      </span>
      <span className="truncate text-sm font-medium">{node.name}</span>
      <span className="truncate text-[11px] text-muted-foreground">
        {node.task
          ? `${friendlyAssignee(node.task.assignee)} · ${node.task.fields.length} campo(s)`
          : `${node.outgoing.length} salida(s)`}
      </span>
    </button>
  )
}
