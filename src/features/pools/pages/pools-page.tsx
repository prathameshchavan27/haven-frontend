import type * as React from "react"
import { CarIcon, PlusIcon, SearchXIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { IllustratedHeader } from "@/components/layout/illustrated-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Pagination } from "@/components/shared/pagination"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { PoolGrid, PoolGridSkeleton } from "../components/pool-grid"
import { statusLabels, typeLabels } from "../format"
import { usePools } from "../hooks/use-pools"
import type { PoolStatus, PoolType } from "../types"

const ANY = "any"
const poolTypes = Object.keys(typeLabels) as PoolType[]
const poolStatuses = Object.keys(statusLabels) as PoolStatus[]

function parseOption<T extends string>(value: string | null, options: T[]) {
  return options.find((option) => option === value)
}

export function PoolsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const type = parseOption(searchParams.get("type"), poolTypes)
  const status = parseOption(searchParams.get("status"), poolStatuses)
  const pageParam = Number(searchParams.get("page"))
  const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1

  const query = usePools({ type, status, page: page - 1 })
  const pools = query.data?.content ?? []

  function setParam(key: string, value: string | undefined) {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        // A new filter starts from the first page.
        if (key !== "page") next.delete("page")
        return next
      },
      { replace: key !== "page" }
    )
  }

  let content: React.ReactNode
  if (query.isPending) {
    content = <PoolGridSkeleton />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load pools"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else if (pools.length === 0) {
    content = (
      <EmptyState
        icon={CarIcon}
        title={type || status ? "No pools match these filters" : "No pools yet"}
        description={
          type || status
            ? "Try another type or status."
            : "Shared rides and group activities from hostels will show up here."
        }
        action={
          (type || status) && (
            <Button variant="outline" onClick={() => setSearchParams({}, { replace: true })}>
              Clear filters
            </Button>
          )
        }
      />
    )
  } else {
    content = (
      <div className="space-y-8">
        <PoolGrid pools={pools} busy={query.isPlaceholderData} />
        <Pagination
          page={page}
          totalPages={query.data?.totalPages ?? 1}
          disabled={query.isPlaceholderData}
          onPageChange={(next) => {
            setParam("page", next > 1 ? String(next) : undefined)
            window.scrollTo({ top: 0 })
          }}
        />
      </div>
    )
  }

  return (
    <PageContainer className="section-stack">
      <IllustratedHeader
        scene="road"
        title="Pools"
        description="Share a cab or scooter with travellers from your hostel, and split the cost."
        actions={
          <Button asChild>
            <Link to="/pools/new">
              <PlusIcon aria-hidden />
              Create pool
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:flex sm:flex-wrap">
        <Select
          value={type ?? ANY}
          onValueChange={(value) => setParam("type", value === ANY ? undefined : value)}
        >
          <SelectTrigger aria-label="Pool type" className="sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All types</SelectItem>
            {poolTypes.map((value) => (
              <SelectItem key={value} value={value}>
                {typeLabels[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status ?? ANY}
          onValueChange={(value) => setParam("status", value === ANY ? undefined : value)}
        >
          <SelectTrigger aria-label="Pool status" className="sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any status</SelectItem>
            {poolStatuses.map((value) => (
              <SelectItem key={value} value={value}>
                {statusLabels[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div aria-live="polite">{content}</div>
    </PageContainer>
  )
}
