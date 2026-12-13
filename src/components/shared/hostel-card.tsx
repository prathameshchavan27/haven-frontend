import { BedDoubleIcon, MapPinIcon } from "lucide-react"

import { CardLink } from "@/components/shared/card-link"
import { cardLinkContainer } from "@/components/shared/card-link-container"
import { IconText } from "@/components/shared/icon-text"
import { MediaFrame } from "@/components/shared/media-frame"
import { Card, CardContent, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface HostelCardProps {
  name: string
  city: string
  imageUrl?: string | null
  /** e.g. "3 open pools" */
  note?: string
  to?: string
  className?: string
}

export function HostelCard({
  name,
  city,
  imageUrl,
  note,
  to,
  className,
}: HostelCardProps) {
  return (
    <Card className={cn(cardLinkContainer, className)}>
      <MediaFrame src={imageUrl} placeholderIcon={BedDoubleIcon} />
      <CardContent className="space-y-2">
        <CardTitle>
          <h3>
            <CardLink to={to}>{name}</CardLink>
          </h3>
        </CardTitle>
        <IconText icon={MapPinIcon}>{city}</IconText>
        {note && <p className="text-sm font-medium text-primary">{note}</p>}
      </CardContent>
    </Card>
  )
}
