import * as React from "react"
import { BanIcon, FlagIcon, LockIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

import { getTransitionErrorMessage } from "../api/pool-errors"
import { type PoolTransition, usePoolTransition } from "../hooks/use-pools"
import type { Pool } from "../types"
import { EditPoolDialog } from "./edit-pool-dialog"

const copy: Record<
  PoolTransition,
  { title: string; description: string; confirm: string; pending: string; done: string }
> = {
  lock: {
    title: "Close this pool to new requests?",
    description:
      "Travellers won't be able to ask to join, and requests still waiting can't be approved. Confirmed travellers stay in the pool.",
    confirm: "Lock pool",
    pending: "Locking…",
    done: "The pool is locked. No new requests can come in.",
  },
  depart: {
    title: "Mark this pool as departed?",
    description: "Use this once the group has set off. The pool can't be changed after this.",
    confirm: "Mark departed",
    pending: "Saving…",
    done: "The pool is marked as departed.",
  },
  cancel: {
    title: "Cancel this pool?",
    description:
      "Everyone who asked to join, including confirmed travellers, will lose their place. This can't be undone.",
    confirm: "Cancel pool",
    pending: "Cancelling…",
    done: "The pool is cancelled.",
  },
}

/** Which transitions the organiser can make from each status. */
function availableTransitions(pool: Pool): PoolTransition[] {
  switch (pool.status) {
    case "OPEN":
      return ["lock", "cancel"]
    case "LOCKED":
      return ["depart", "cancel"]
    default:
      return []
  }
}

/** The organiser's controls for locking, departing and cancelling the pool. */
export function PoolOwnerActions({ pool }: { pool: Pool }) {
  const transition = usePoolTransition(pool.externalId)
  const [confirming, setConfirming] = React.useState<PoolTransition | null>(null)
  // Keeps the dialog's text while it animates closed.
  const [shown, setShown] = React.useState<PoolTransition>("lock")
  const [editing, setEditing] = React.useState(false)

  const actions = availableTransitions(pool)
  if (actions.length === 0) return null

  function open(action: PoolTransition) {
    setShown(action)
    setConfirming(action)
  }

  async function handleConfirm() {
    if (!confirming) return
    try {
      await transition.mutateAsync(confirming)
      toast.success(copy[confirming].done)
    } catch (error) {
      toast.error(getTransitionErrorMessage(error, confirming))
    } finally {
      setConfirming(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Manage pool</h2>
        </CardTitle>
        <CardDescription>
          {pool.status === "OPEN"
            ? "Lock the pool when you have everyone you need."
            : "Mark the pool as departed once the group has set off."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => setEditing(true)} disabled={transition.isPending}>
          <PencilIcon aria-hidden />
          Edit details
        </Button>
        {actions.includes("lock") && (
          <Button onClick={() => open("lock")} disabled={transition.isPending}>
            <LockIcon aria-hidden />
            Lock pool
          </Button>
        )}
        {actions.includes("depart") && (
          <Button onClick={() => open("depart")} disabled={transition.isPending}>
            <FlagIcon aria-hidden />
            Mark departed
          </Button>
        )}
        {actions.includes("cancel") && (
          <Button variant="outline" onClick={() => open("cancel")} disabled={transition.isPending}>
            <BanIcon aria-hidden />
            Cancel pool
          </Button>
        )}
      </CardContent>

      <EditPoolDialog pool={pool} open={editing} onOpenChange={setEditing} />

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => !next && setConfirming(null)}
        title={copy[shown].title}
        description={copy[shown].description}
        confirmLabel={copy[shown].confirm}
        pendingLabel={copy[shown].pending}
        pending={transition.isPending}
        destructive={shown === "cancel"}
        onConfirm={handleConfirm}
      />
    </Card>
  )
}
