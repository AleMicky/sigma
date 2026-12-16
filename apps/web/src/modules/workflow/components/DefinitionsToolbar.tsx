import { SearchField } from "@/shared/components/search-field"
import { SegmentedRadioGroup } from "@/shared/components/segmented-radio-group"

import type { DefinitionStatusFilter } from "../lib/definition-version.utils"
import { FilterBar } from "./workflow-shared"

const STATUS_OPTIONS = [
  { value: "all" as const, label: "Todas" },
  { value: "active" as const, label: "Activas" },
  { value: "suspended" as const, label: "Suspendidas" },
]

export function DefinitionsToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  visible,
  total,
}: {
  search: string
  onSearchChange: (value: string) => void
  status: DefinitionStatusFilter
  onStatusChange: (value: DefinitionStatusFilter) => void
  visible: number
  total: number
}) {
  return (
    <FilterBar label="Filtros">
      <SearchField
        className="w-full sm:w-64"
        inputClassName="h-8"
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar proceso, key o recurso…"
        aria-label="Buscar definición de proceso"
      />
      <SegmentedRadioGroup<DefinitionStatusFilter>
        name="definiciones-estado"
        ariaLabel="Filtrar definiciones por estado"
        value={status}
        onValueChange={onStatusChange}
        options={STATUS_OPTIONS}
        className="grid-cols-3 rounded-lg sm:w-auto"
      />
      <span aria-live="polite" className="text-xs text-muted-foreground">
        {visible} de {total}
      </span>
    </FilterBar>
  )
}
