import { ArrowLeftIcon } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent } from "@/components/ui/card"

import { HostelForm } from "../components/hostel-form"
import { useCreateHostel } from "../hooks/use-hostels"

export function CreateHostelPage() {
  const navigate = useNavigate()
  const createHostel = useCreateHostel()

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <Link
        to="/hostels"
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        All hostels
      </Link>
      <PageHeader
        title="Add a hostel"
        description="You'll get a board link to share as a QR code at reception."
      />
      <Card>
        <CardContent>
          <HostelForm
            submitLabel="Add hostel"
            submittingLabel="Adding…"
            onCancel={() => navigate("/hostels")}
            onSubmit={async (values) => {
              const created = await createHostel.mutateAsync(values)
              toast.success("Hostel added. Share its board with your guests.")
              navigate(`/hostels/${created.externalId}`, { replace: true })
            }}
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
