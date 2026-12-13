import type { Pool } from "@/features/pools/types"

/** Open pools first, then the rest; newest first within each group. */
export function sortPoolsForBoard(pools: Pool[]) {
  return [...pools].sort(
    (a, b) =>
      Number(b.status === "OPEN") - Number(a.status === "OPEN") ||
      b.createdAt.localeCompare(a.createdAt)
  )
}

/** The public board route that a hostel's QR code points to. */
export function getBoardPath(qrSlugKey: string) {
  return `/h/${encodeURIComponent(qrSlugKey)}`
}
