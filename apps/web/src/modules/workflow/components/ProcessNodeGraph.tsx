import { useId, useMemo } from "react"

import { cn } from "@/shared/lib/utils"

import { describeCondition } from "./workflow-config-helpers"
import { ProcessNodeCard } from "./ProcessNodeCard"
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  layoutProcessGraph,
  type ProcessGraphEdge,
  type ProcessNode,
} from "../lib/process-graph.utils"

const LEGEND = [
  { label: "Inicio", className: "bg-primary" },
  { label: "Tarea", className: "bg-success" },
  { label: "Compuerta", className: "bg-warning" },
  { label: "Fin", className: "bg-muted-foreground/70" },
]

function edgePath(edge: ProcessGraphEdge): string {
  const { source, target, backward } = edge
  if (!backward) {
    const sx = source.x + NODE_WIDTH / 2
    const sy = source.y + NODE_HEIGHT
    const tx = target.x + NODE_WIDTH / 2
    const ty = target.y
    const middle = (sy + ty) / 2
    return `M ${sx} ${sy} C ${sx} ${middle}, ${tx} ${middle}, ${tx} ${ty}`
  }
  const sx = source.x + NODE_WIDTH
  const sy = source.y + NODE_HEIGHT / 2
  const tx = target.x + NODE_WIDTH
  const ty = target.y + NODE_HEIGHT / 2
  const loop = Math.max(sx, tx) + 32
  return `M ${sx} ${sy} C ${loop} ${sy}, ${loop} ${ty}, ${tx} ${ty}`
}

function edgeLabelPosition(edge: ProcessGraphEdge) {
  const { source, target, backward } = edge
  if (backward) {
    return {
      x: Math.max(source.x + NODE_WIDTH, target.x + NODE_WIDTH) + 16,
      y: (source.y + target.y) / 2 + NODE_HEIGHT / 2,
    }
  }
  return {
    x: (source.x + target.x) / 2 + NODE_WIDTH / 2,
    y: (source.y + NODE_HEIGHT + target.y) / 2,
  }
}

/** Diagrama de pasos del proceso: nodos clicables y transiciones con sus condiciones. */
export function ProcessNodeGraph({
  nodes,
  selectedId,
  onSelect,
  onEditFlow,
  className,
}: {
  nodes: ProcessNode[]
  selectedId: string | undefined
  onSelect: (id: string) => void
  onEditFlow: (flowId: string) => void
  className?: string
}) {
  const layout = useMemo(() => layoutProcessGraph(nodes), [nodes])
  const markerId = `wf-arrow-${useId().replace(/:/g, "")}`

  return (
    <section
      aria-label="Diagrama del proceso"
      className={cn("flex min-h-0 flex-1 flex-col gap-1.5", className)}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-[11px] text-muted-foreground">
          Clic en un nodo: detalle · clic en una flecha: condición
        </p>
        <ul className="flex flex-wrap items-center gap-2.5 text-[10px] text-muted-foreground">
          {LEGEND.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${item.className}`} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div
        role="region"
        aria-label="Grafo de pasos del proceso"
        className="min-h-0 flex-1 overflow-auto rounded-lg border border-border/70 bg-muted/20 p-0.5"
      >
        <div
          className="relative"
          style={{
            width: layout.width,
            height: layout.height,
            minWidth: "100%",
            minHeight: "100%",
          }}
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 text-primary/60"
            width={layout.width}
            height={layout.height}
          >
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
              </marker>
            </defs>
            {layout.edges.map((edge) => (
              <path
                key={edge.flow.flowId}
                d={edgePath(edge)}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                markerEnd={`url(#${markerId})`}
              />
            ))}
          </svg>

          {layout.edges.map((edge) => {
            const position = edgeLabelPosition(edge)
            const label =
              edge.flow.name ||
              (edge.flow.condition ? describeCondition(edge.flow.condition) : "Avanzar")
            return (
              <button
                key={edge.flow.flowId}
                type="button"
                title={`Editar condición: ${label}`}
                aria-label={`Editar condición ${label} hacia ${edge.target.name}`}
                onClick={() => onEditFlow(edge.flow.flowId)}
                style={{ left: position.x, top: position.y }}
                className="absolute max-w-[10rem] -translate-x-1/2 -translate-y-1/2 truncate rounded-full border border-border/80 bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-xs hover:border-primary/40 hover:text-foreground"
              >
                {label}
              </button>
            )
          })}

          {layout.nodes.map((node) => (
            <ProcessNodeCard
              key={node.id}
              node={node}
              selected={node.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
