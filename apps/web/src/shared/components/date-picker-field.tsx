import * as React from "react"
import { es } from "date-fns/locale"
import { Calendar as CalendarIcon, X } from "lucide-react"

import { Button } from "@/shared/components/ui/button"
import { Calendar } from "@/shared/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover"
import { cn } from "@/shared/lib/utils"

export interface DatePickerFieldProps {
  id?: string
  name?: string
  value?: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-invalid"?: boolean
  minDate?: Date
  maxDate?: Date
  allowClear?: boolean
}

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function parseIsoDate(value?: string): Date | undefined {
  if (!value) return undefined
  const match = ISO_DATE_REGEX.exec(value.trim())
  if (!match) return undefined

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(year, month - 1, day)

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return undefined
  }

  return parsed
}

function formatToIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatDisplayDate(value?: string): string {
  const date = parseIsoDate(value)
  if (!date) return ""
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = String(date.getFullYear()).padStart(4, "0")
  return `${day}/${month}/${year}`
}

export function DatePickerField({
  id,
  name,
  value,
  onChange,
  onBlur,
  placeholder = "Selecciona una fecha",
  disabled = false,
  className,
  "aria-invalid": isInvalid,
  minDate,
  maxDate,
  allowClear = true,
}: DatePickerFieldProps) {
  const [isOpen, setIsOpen] = React.useState(false)

  const selectedDate = React.useMemo(() => parseIsoDate(value), [value])
  const normalizedMinDate = React.useMemo(
    () => (minDate ? startOfDay(minDate) : undefined),
    [minDate],
  )
  const normalizedMaxDate = React.useMemo(
    () => (maxDate ? startOfDay(maxDate) : undefined),
    [maxDate],
  )

  const isDateDisabled = React.useCallback(
    (day: Date) => {
      const checkDay = startOfDay(day).getTime()
      if (normalizedMinDate && checkDay < normalizedMinDate.getTime()) {
        return true
      }
      if (normalizedMaxDate && checkDay > normalizedMaxDate.getTime()) {
        return true
      }
      return false
    },
    [normalizedMinDate, normalizedMaxDate],
  )

  const defaultMonth = React.useMemo(() => {
    if (selectedDate && !isDateDisabled(selectedDate)) {
      return selectedDate
    }
    const today = startOfDay(new Date())
    if (normalizedMaxDate && today.getTime() > normalizedMaxDate.getTime()) {
      return normalizedMaxDate
    }
    if (normalizedMinDate && today.getTime() < normalizedMinDate.getTime()) {
      return normalizedMinDate
    }
    return today
  }, [selectedDate, isDateDisabled, normalizedMinDate, normalizedMaxDate])

  const startMonth = React.useMemo(() => {
    if (normalizedMinDate) {
      return new Date(
        normalizedMinDate.getFullYear(),
        normalizedMinDate.getMonth(),
      )
    }
    return new Date(1900, 0)
  }, [normalizedMinDate])

  const endMonth = React.useMemo(() => {
    if (normalizedMaxDate) {
      return new Date(
        normalizedMaxDate.getFullYear(),
        normalizedMaxDate.getMonth(),
      )
    }
    return new Date(new Date().getFullYear() + 10, 11)
  }, [normalizedMaxDate])

  const isTodayDisabled = isDateDisabled(new Date())

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      onBlur?.()
    }
  }

  const handleDateSelect = (newDate?: Date) => {
    if (!newDate || isDateDisabled(newDate)) return
    onChange(formatToIsoDate(newDate))
    setIsOpen(false)
    onBlur?.()
  }

  const handleSetToday = () => {
    const today = startOfDay(new Date())
    if (isDateDisabled(today)) return
    onChange(formatToIsoDate(today))
    setIsOpen(false)
    onBlur?.()
  }

  const handleClear = (event: React.MouseEvent | React.KeyboardEvent) => {
    event.stopPropagation()
    onChange("")
    onBlur?.()
  }

  const displayText = formatDisplayDate(value)

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            id={id}
            name={name}
            onBlur={onBlur}
            aria-invalid={isInvalid}
            className={cn(
              "h-8 w-full justify-between rounded-lg px-2.5 text-left font-normal md:text-sm",
              !value && "text-muted-foreground",
              isInvalid &&
                "border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40",
              className,
            )}
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{displayText || placeholder}</span>
        </span>

        {allowClear && value && !disabled ? (
          <span
            role="button"
            tabIndex={0}
            onClick={handleClear}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                handleClear(event)
              }
            }}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="Limpiar fecha"
          >
            <X className="size-3" />
            <span className="sr-only">Limpiar fecha</span>
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-auto overflow-hidden rounded-xl border border-border/80 bg-popover p-0 shadow-lg"
      >
        <div className="p-1">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            selected={selectedDate}
            defaultMonth={defaultMonth}
            startMonth={startMonth}
            endMonth={endMonth}
            onSelect={handleDateSelect}
            disabled={isDateDisabled}
            locale={es}
            className="p-1.5"
          />
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/50 bg-muted/30 px-2.5 py-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={isTodayDisabled}
            onClick={handleSetToday}
            className="h-7 px-2.5 text-[11px] font-medium"
          >
            Hoy
          </Button>
          {allowClear && value ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                onChange("")
                setIsOpen(false)
                onBlur?.()
              }}
              className="h-7 px-2.5 text-[11px] font-medium text-muted-foreground"
            >
              Limpiar
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
