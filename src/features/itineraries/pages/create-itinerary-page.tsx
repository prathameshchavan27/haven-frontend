import { ArrowLeftIcon } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent } from "@/components/ui/card"

import { ItineraryForm } from "../components/itinerary-form"
import { useCreateItinerary } from "../hooks/use-itineraries"

export function CreateItineraryPage() {
  const navigate = useNavigate()
  const createItinerary = useCreateItinerary()

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <Link
        to="/itineraries"
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        All itineraries
      </Link>
      <PageHeader
        title="New itinerary"
        description="Start with the basics. You'll add days and stops next."
      />
      <Card>
        <CardContent>
          <ItineraryForm
            mode="create"
            submitLabel="Create itinerary"
            submittingLabel="Creating…"
            onCancel={() => navigate("/itineraries")}
            onSubmit={async (values) => {
              const created = await createItinerary.mutateAsync({
                title: values.title,
                description: values.description,
                visibility: values.visibility,
                stateId: values.stateId,
              })
              toast.success("Itinerary created. Add your first day.")
              navigate(`/itineraries/${created.itineraryExternalId}`, {
                replace: true,
              })
            }}
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
