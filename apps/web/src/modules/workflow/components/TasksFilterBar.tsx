import { RotateCcw } from "lucide-react"

import { OptionsCombobox } from "@/shared/components/options-combobox"
import { SearchField } from "@/shared/components/search-field"
import { Button } from "@/shared/components/ui/button"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import { definitionOptions } from "./workflow-utils"
import { FilterBar } from "./workflow-shared"

/** Filtros de tareas: proceso (servidor) y búsqueda rápida (página cargada). */
export function TasksFilterBar({
  definitions,
  processKey,
  onProcessKeyChange,
  search,
  onSearchChange,
}: {
  definitions: WorkflowDefinition[]
  processKey: string
  onProcessKeyChange: (value: string) => void
  search: string
  onSearchChange: (value: string) => void
}) {
  const hasFilters = Boolean(processKey || search)

  return (
    <FilterBar label="Filtros">
      <OptionsCombobox
        ariaLabel="Proceso"
        className="w-full sm:w-56"
        options={definitionOptions(definitions)}
        value={processKey}
        onValueChange={onProcessKeyChange}
        placeholder="Todos los procesos"
        showClear
        size="sm"
      />
      <SearchField
        className="w-full sm:w-60"
        inputClassName="h-8"
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar en esta página…"
        aria-label="Buscar tarea en esta página"
      />
      {hasFilters && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            onProcessKeyChange("")
            onSearchChange("")
          }}
        >
          <RotateCcw /> Limpiar
        </Button>
      )}
    </FilterBar>
  )
}
