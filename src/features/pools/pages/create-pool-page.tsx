import { ArrowLeftIcon } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent } from "@/components/ui/card"

import { CreatePoolForm } from "../components/create-pool-form"
import { useCreatePool } from "../hooks/use-pools"
import { toCreatePoolRequest } from "../schemas"

/** `?hostel=<externalId>` preselects that hostel, e.g. from its board. */
export function CreatePoolPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const createPool = useCreatePool()

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <Link
        to="/pools"
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        All pools
      </Link>
      <PageHeader
        title="Create a pool"
        description="Invite other travellers to share a ride or join an activity."
      />
      <Card>
        <CardContent>
          <CreatePoolForm
            defaultHostelId={searchParams.get("hostel") ?? undefined}
            onCancel={() => navigate("/pools")}
            onSubmit={async (values) => {
              const pool = await createPool.mutateAsync(toCreatePoolRequest(values))
              toast.success("Pool created. Share it with your hostel.")
              navigate(`/pools/${pool.externalId}`, { replace: true })
            }}
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
