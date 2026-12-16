import { RotateCcw } from "lucide-react"

import { OptionsCombobox } from "@/shared/components/options-combobox"
import { Button } from "@/shared/components/ui/button"
import { SegmentedRadioGroup } from "@/shared/components/segmented-radio-group"

import type { WorkflowDefinition } from "../api/workflow-admin.api"
import { definitionOptions } from "./workflow-utils"
import { INSTANCE_STATUS_TABS, type InstanceStatusFilter } from "../lib/instances.utils"
import { FilterBar } from "./workflow-shared"

/** Filtros de instancias en una sola barra: proceso, estado y limpieza. */
export function InstancesFilterBar({
  definitions,
  processKey,
  onProcessKeyChange,
  status,
  onStatusChange,
}: {
  definitions: WorkflowDefinition[]
  processKey: string
  onProcessKeyChange: (value: string) => void
  status: InstanceStatusFilter
  onStatusChange: (value: InstanceStatusFilter) => void
}) {
  const hasFilters = Boolean(processKey || status)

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
      <SegmentedRadioGroup<InstanceStatusFilter>
        name="instancias-estado"
        ariaLabel="Filtrar instancias por estado"
        value={status}
        onValueChange={onStatusChange}
        options={INSTANCE_STATUS_TABS}
        className="grid-cols-3 rounded-lg"
        buttonClassName="py-1"
      />
      {hasFilters && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            onProcessKeyChange("")
            onStatusChange("")
          }}
        >
          <RotateCcw /> Limpiar
        </Button>
      )}
    </FilterBar>
  )
}
