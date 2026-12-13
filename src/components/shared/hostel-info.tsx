import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export interface HostelInfoItem {
  icon: LucideIcon
  label: string
  value: React.ReactNode
}

interface HostelInfoProps {
  title?: string
  items: HostelInfoItem[]
  className?: string
}

export function HostelInfo({
  title = "Hostel information",
  items,
  className,
}: HostelInfoProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-5 sm:grid-cols-2">
          {items.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary-subtle text-primary">
                <Icon aria-hidden className="size-5" />
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium break-words">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
