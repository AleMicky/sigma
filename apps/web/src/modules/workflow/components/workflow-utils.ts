import type { OptionsComboboxOption } from "@/shared/components/options-combobox"

import type { WorkflowDefinition } from "../api/workflow-admin.api"

export function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("es-BO", { timeZone: "America/La_Paz" })
}

export function definitionOptions(definitions: WorkflowDefinition[]): OptionsComboboxOption[] {
  return definitions.map((definition) => ({
    value: definition.key,
    label: definition.name || definition.key,
    keywords: [definition.key],
  }))
}

export const INSTANCE_STATUS_OPTIONS: OptionsComboboxOption[] = [
  { value: "false", label: "En curso" },
  { value: "true", label: "Finalizadas" },
]
