import { GitBranch, Rocket, SlidersHorizontal } from "lucide-react"

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: "1. Configura",
    description: "Entra a Configurar para ajustar tareas y condiciones sin tocar XML.",
  },
  {
    icon: GitBranch,
    title: "2. Revisa los cambios",
    description: "Si editas el BPMN, el editor muestra cuántas líneas cambiaron.",
  },
  {
    icon: Rocket,
    title: "3. Publica",
    description: "Publicar crea una nueva versión; las instancias en curso no se afectan.",
  },
]

/** Guía breve para que el flujo de publicación de versiones sea evidente. */
export function DefinitionsGuideCard() {
  return (
    <section
      aria-label="Cómo publicar cambios"
      className="grid gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs sm:grid-cols-3"
    >
      {STEPS.map(({ icon: Icon, title, description }) => (
        <div key={title} className="flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-sm font-semibold">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
      ))}
    </section>
  )
}
