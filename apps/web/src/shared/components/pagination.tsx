import { useRef, useState, type KeyboardEvent } from "react"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"

import { Button } from "@/shared/components/ui/button"
import { Input } from "@/shared/components/ui/input"
import { cn } from "@/shared/lib/utils"
import type { PageResponse } from "@/shared/types/api.types"

type PaginationProps = {
  page: Pick<
    PageResponse<unknown>,
    "page" | "size" | "totalElements" | "totalPages" | "first" | "last"
  >
  onPageChange: (page: number) => void
  className?: string
}

export function Pagination({
  page,
  onPageChange,
  className,
}: PaginationProps) {
  const [draftPage, setDraftPage] = useState<string | null>(null)
  const skipBlurCommitRef = useRef(false)

  if (page.totalElements === 0) {
    return null
  }

  const totalPages = Math.max(page.totalPages, 1)
  const lastPageIndex = totalPages - 1
  const from = page.page * page.size + 1
  const to = Math.min((page.page + 1) * page.size, page.totalElements)
  const currentDisplay = Math.min(Math.max(page.page + 1, 1), totalPages)
  const isFirst = page.first || page.page <= 0
  const isLast = page.last || page.page >= lastPageIndex

  function commitDraftPage() {
    if (draftPage === null) return

    const parsed = Number.parseInt(draftPage, 10)
    setDraftPage(null)

    if (Number.isNaN(parsed)) return

    const clamped = Math.min(Math.max(parsed, 1), totalPages)
    const targetIndex = clamped - 1
    if (targetIndex !== page.page) {
      onPageChange(targetIndex)
    }
  }

  function handlePageInputBlur() {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false
      return
    }
    commitDraftPage()
  }

  function handlePageInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault()
      commitDraftPage()
      skipBlurCommitRef.current = true
      e.currentTarget.blur()
    } else if (e.key === "Escape") {
      e.preventDefault()
      setDraftPage(null)
      skipBlurCommitRef.current = true
      e.currentTarget.blur()
    }
  }

  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/15 px-4 py-2.5",
        className,
      )}
    >
      <p className="min-w-0 text-xs text-muted-foreground">
        Mostrando <span className="font-medium text-foreground">{from}–{to}</span> de{" "}
        <span className="font-medium text-foreground">{page.totalElements}</span> registros
      </p>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>Página</span>
          {totalPages > 1 ? (
            <Input
              type="text"
              inputMode="numeric"
              aria-label="Ir a página"
              value={draftPage ?? String(currentDisplay)}
              onFocus={(e) => {
                setDraftPage(String(currentDisplay))
                e.currentTarget.select()
              }}
              onChange={(e) =>
                setDraftPage(e.target.value.replace(/\D/g, ""))
              }
              onBlur={handlePageInputBlur}
              onKeyDown={handlePageInputKeyDown}
              className="h-7 w-12 px-1.5 text-center text-xs font-medium text-foreground tabular-nums md:text-xs"
            />
          ) : (
            <span className="font-medium text-foreground tabular-nums">
              {currentDisplay}
            </span>
          )}
          <span>
            de{" "}
            <span className="font-medium text-foreground tabular-nums">
              {totalPages}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Primera página"
            title="Primera página"
            disabled={isFirst}
            onClick={() => onPageChange(0)}
            className="size-7 cursor-pointer"
          >
            <ChevronsLeft className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Página anterior"
            title="Página anterior"
            disabled={isFirst}
            onClick={() => onPageChange(Math.max(page.page - 1, 0))}
            className="size-7 cursor-pointer"
          >
            <ChevronLeft className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Página siguiente"
            title="Página siguiente"
            disabled={isLast}
            onClick={() => onPageChange(Math.min(page.page + 1, lastPageIndex))}
            className="size-7 cursor-pointer"
          >
            <ChevronRight className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label="Última página"
            title="Última página"
            disabled={isLast}
            onClick={() => onPageChange(lastPageIndex)}
            className="size-7 cursor-pointer"
          >
            <ChevronsRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
