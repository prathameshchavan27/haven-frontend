import * as React from "react"
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  CalendarPlusIcon,
  CopyIcon,
  GlobeIcon,
  LockIcon,
  MapIcon,
  PencilIcon,
  SearchXIcon,
} from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { IconText } from "@/components/shared/icon-text"
import { MediaFrame } from "@/components/shared/media-frame"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAuthLink } from "@/features/auth/components/route-guards"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { getApiErrorMessage, getErrorStatus } from "@/lib/api-error"

import { DaySection, type DaySectionActions } from "../components/day-section"
import { JourneyBanner } from "../components/journey-banner"
import { JourneyTrail } from "../components/journey-trail"
import { ItineraryForm } from "../components/itinerary-form"
import {
  WaypointDialog,
  type WaypointDialogState,
  type WaypointDialogTarget,
} from "../components/waypoint-dialog"
import {
  useAddDay,
  useCloneItinerary,
  useDeleteDay,
  useDeleteWaypoint,
  useItinerary,
  useReorderWaypoints,
  useUpdateItinerary,
} from "../hooks/use-itineraries"
import type { ItineraryDay, Waypoint } from "../types"

type PendingDelete =
  | { kind: "day"; day: ItineraryDay; label: string }
  | { kind: "stop"; waypoint: Waypoint }

function BackLink() {
  return (
    <Link
      to="/itineraries"
      className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeftIcon aria-hidden className="size-4" />
      All itineraries
    </Link>
  )
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading itinerary" className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="h-5 w-full max-w-lg" />
        <Skeleton className="h-6 w-48" />
      </div>
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="space-y-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ))}
    </div>
  )
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

export function ItineraryDetailPage() {
  const { itineraryId = "" } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const login = useAuthLink()
  const query = useItinerary(itineraryId)

  const updateItinerary = useUpdateItinerary(itineraryId)
  const cloneItinerary = useCloneItinerary()
  const addDay = useAddDay(itineraryId)
  const deleteDay = useDeleteDay(itineraryId)
  const deleteWaypoint = useDeleteWaypoint(itineraryId)
  const reorder = useReorderWaypoints(itineraryId)

  const [editOpen, setEditOpen] = React.useState(false)
  const [waypointDialog, setWaypointDialog] = React.useState<WaypointDialogState | null>(null)
  // Targets outlive `open` so dialog text doesn't change while closing.
  const [deleteState, setDeleteState] = React.useState<{
    target: PendingDelete
    open: boolean
  } | null>(null)
  const pendingDelete = deleteState?.target ?? null

  const openWaypointDialog = (target: WaypointDialogTarget) =>
    setWaypointDialog((previous) => ({
      target,
      open: true,
      session: (previous?.session ?? 0) + 1,
    }))
  const closeWaypointDialog = () =>
    setWaypointDialog((previous) => previous && { ...previous, open: false })
  const closeDeleteDialog = () =>
    setDeleteState((previous) => previous && { ...previous, open: false })

  const itinerary = query.data
  const isOwner = Boolean(itinerary && user && itinerary.creatorExternalId === user.externalId)

  if (query.isPending) {
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <DetailSkeleton />
      </PageContainer>
    )
  }

  // The backend now answers 404 for other people's private itineraries;
  // this check stays as a fallback for older backends.
  const hidden = itinerary?.visibility === "PRIVATE" && !isOwner
  if (query.isError || !itinerary || hidden) {
    const notFound = hidden || getErrorStatus(query.error) === 404
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <EmptyState
          icon={SearchXIcon}
          title={notFound ? "We couldn't find that itinerary" : "We couldn't load this itinerary"}
          description={
            notFound
              ? "It may have been made private, or the link is wrong."
              : getApiErrorMessage(query.error, "Something went wrong. Please try again.")
          }
          action={
            notFound ? (
              <Button asChild variant="outline">
                <Link to="/itineraries">Browse itineraries</Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => query.refetch()}>
                Try again
              </Button>
            )
          }
        />
      </PageContainer>
    )
  }

  const stopCount = itinerary.days.reduce((sum, day) => sum + day.waypoints.length, 0)

  async function handleAddDay() {
    try {
      await addDay.mutateAsync(undefined)
      toast.success(`Day ${itinerary!.days.length + 1} added`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't add a day. Please try again."))
    }
  }

  async function handleClone() {
    try {
      const copy = await cloneItinerary.mutateAsync(itineraryId)
      toast.success("Copied to your itineraries. It's yours to edit.")
      navigate(`/itineraries/${copy.externalId}`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't copy this itinerary. Please try again."))
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return
    try {
      if (pendingDelete.kind === "day") {
        await deleteDay.mutateAsync(pendingDelete.day.externalId)
        toast.success(`${pendingDelete.label} deleted`)
      } else {
        await deleteWaypoint.mutateAsync(pendingDelete.waypoint.externalId)
        toast.success(`Removed ${pendingDelete.waypoint.locationName}`)
      }
      closeDeleteDialog()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't delete that. Please try again."))
    }
  }

  const dayActions: DaySectionActions = {
    onAddStop: (day, dayLabel) => openWaypointDialog({ mode: "add", day, dayLabel }),
    onDeleteDay: (day, label) =>
      setDeleteState({ target: { kind: "day", day, label }, open: true }),
    onEditStop: (waypoint) => openWaypointDialog({ mode: "edit", waypoint }),
    onDeleteStop: (waypoint) =>
      setDeleteState({ target: { kind: "stop", waypoint }, open: true }),
    onMoveStop: (day, from, to) => {
      const waypoints = [...day.waypoints]
      const [moved] = waypoints.splice(from, 1)
      waypoints.splice(to, 0, moved)
      reorder.mutate(
        { dayId: day.externalId, waypoints },
        {
          onError: (error) =>
            toast.error(getApiErrorMessage(error, "We couldn't move that stop. Please try again.")),
        }
      )
    },
  }

  const addDayButton = (
    <Button onClick={handleAddDay} disabled={addDay.isPending}>
      {addDay.isPending ? <Spinner aria-hidden /> : <CalendarPlusIcon aria-hidden />}
      {addDay.isPending ? "Adding day…" : "Add day"}
    </Button>
  )

  const deletePending = deleteDay.isPending || deleteWaypoint.isPending

  return (
    <PageContainer className="section-stack">
      <BackLink />

      {/* The creator's own photo wins; otherwise a trail map of the trip. */}
      {itinerary.imgUrl ? (
        <MediaFrame
          src={itinerary.imgUrl}
          className="overflow-hidden rounded-xl"
        />
      ) : (
        <JourneyBanner dayCount={itinerary.days.length} stopCount={stopCount} />
      )}

      <div className="space-y-4">
        <PageHeader
          title={itinerary.title}
          description={itinerary.description || undefined}
          actions={
            isOwner ? (
              <>
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <PencilIcon aria-hidden />
                  Edit details
                </Button>
                {addDayButton}
              </>
            ) : !user ? (
              <Button asChild>
                <Link to={login.to} state={login.state}>
                  <CopyIcon aria-hidden />
                  Log in to copy
                </Link>
              </Button>
            ) : (
              <Button onClick={handleClone} disabled={cloneItinerary.isPending}>
                {cloneItinerary.isPending ? <Spinner aria-hidden /> : <CopyIcon aria-hidden />}
                {cloneItinerary.isPending ? "Copying…" : "Copy to my itineraries"}
              </Button>
            )
          }
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {itinerary.visibility === "PRIVATE" ? (
            <Badge variant="neutral">
              <LockIcon aria-hidden />
              Private
            </Badge>
          ) : (
            <Badge>
              <GlobeIcon aria-hidden />
              Public
            </Badge>
          )}
          {isOwner && itinerary.cloned && <Badge variant="accent">Your copy</Badge>}
          <IconText icon={CalendarDaysIcon}>{plural(itinerary.days.length, "day")}</IconText>
          <IconText icon={MapIcon}>{plural(stopCount, "stop")}</IconText>
          {itinerary.totalClonesCount > 0 && (
            <IconText icon={CopyIcon}>
              Copied {itinerary.totalClonesCount === 1 ? "once" : `${itinerary.totalClonesCount} times`}
            </IconText>
          )}
        </div>
      </div>

      <JourneyTrail
        start={{
          title: "Trailhead",
          description: isOwner
            ? "Your journey starts here. Add days, then the stops along the way."
            : "Follow the trail day by day.",
        }}
        finish={
          itinerary.days.length === 0
            ? {
                title: isOwner ? "Plan your first day" : "No days planned yet",
                description: isOwner
                  ? "Add a day, then fill it with the places you'll visit."
                  : "The creator hasn't added any days to this itinerary.",
                action: isOwner ? addDayButton : undefined,
              }
            : {
                title: "End of the trail",
                description: `${plural(itinerary.days.length, "day")} · ${plural(stopCount, "stop")}${
                  isOwner ? ". Keep going?" : ""
                }`,
                action: isOwner ? addDayButton : undefined,
              }
        }
      >
        {itinerary.days.map((day, index) => (
          <DaySection
            key={day.externalId}
            day={day}
            position={index + 1}
            actions={isOwner ? dayActions : undefined}
            isReordering={reorder.isPending}
          />
        ))}
      </JourneyTrail>

      {isOwner && (
        <>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Edit itinerary</DialogTitle>
                <DialogDescription>
                  Changes are visible to anyone who can see this itinerary.
                </DialogDescription>
              </DialogHeader>
              <ItineraryForm
                mode="edit"
                defaultValues={{
                  title: itinerary.title,
                  description: itinerary.description ?? "",
                  visibility: itinerary.visibility,
                }}
                submitLabel="Save changes"
                submittingLabel="Saving…"
                onCancel={() => setEditOpen(false)}
                onSubmit={async (values) => {
                  await updateItinerary.mutateAsync({
                    title: values.title,
                    description: values.description,
                    visibility: values.visibility,
                    stateId: values.stateId,
                  })
                  toast.success("Itinerary updated")
                  setEditOpen(false)
                }}
              />
            </DialogContent>
          </Dialog>

          <WaypointDialog
            itineraryId={itineraryId}
            state={waypointDialog}
            onClose={closeWaypointDialog}
          />

          <ConfirmDialog
            open={deleteState?.open ?? false}
            onOpenChange={(open) => !open && closeDeleteDialog()}
            destructive
            pending={deletePending}
            title={
              pendingDelete?.kind === "day"
                ? `Delete ${pendingDelete.label}?`
                : "Delete this stop?"
            }
            description={
              pendingDelete?.kind === "day"
                ? `${pendingDelete.label} and its ${plural(pendingDelete.day.waypoints.length, "stop")} will be removed. This can't be undone.`
                : `${pendingDelete?.waypoint.locationName ?? "This stop"} will be removed from the day. This can't be undone.`
            }
            confirmLabel="Delete"
            pendingLabel="Deleting…"
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </PageContainer>
  )
}
