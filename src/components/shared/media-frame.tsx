import * as React from "react"
import { MountainIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface MediaFrameProps {
  src?: string | null
  /** Leave empty when the image is decorative. */
  alt?: string
  ratio?: "16:9" | "4:3"
  placeholderIcon?: LucideIcon
  /** Overlaid content, such as a badge. */
  children?: React.ReactNode
  className?: string
}

/** A fixed-ratio image that falls back to a neutral placeholder. */
export function MediaFrame({
  src,
  alt = "",
  ratio = "16:9",
  placeholderIcon: PlaceholderIcon = MountainIcon,
  children,
  className,
}: MediaFrameProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const showImage = Boolean(src) && src !== failedSrc

  return (
    <div
      data-slot="media-frame"
      className={cn(
        "relative w-full shrink-0 overflow-hidden bg-secondary-subtle",
        ratio === "16:9" ? "aspect-video" : "aspect-4/3",
        className
      )}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src ?? null)}
          className="size-full object-cover"
        />
      ) : (
        <div
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          className="flex size-full items-center justify-center text-secondary"
        >
          <PlaceholderIcon aria-hidden className="size-10" strokeWidth={1.5} />
        </div>
      )}
      {children && <div className="absolute top-3 left-3">{children}</div>}
    </div>
  )
}
