import { useMemo } from "react"

import { splitHighlightSegments } from "../sidebar.utils"

export function HighlightedLabel({
  text,
  query,
  className,
}: Readonly<{
  text: string
  query?: string
  className?: string
}>) {
  const segments = useMemo(
    () => splitHighlightSegments(text, query ?? ""),
    [text, query],
  )

  return (
    <span className={className}>
      {segments.map((segment, idx) =>
        segment.match ? (
          <mark
            key={`${idx}-${segment.text}`}
            className="rounded-xs bg-sidebar-primary/30 px-0.5 font-semibold text-sidebar-accent-foreground"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={`${idx}-${segment.text}`}>{segment.text}</span>
        ),
      )}
    </span>
  )
}
