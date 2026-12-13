import { MapPinIcon } from "lucide-react"

import { CardLink } from "@/components/shared/card-link"
import { cardLinkContainer } from "@/components/shared/card-link-container"
import { IconText } from "@/components/shared/icon-text"
import { MediaFrame } from "@/components/shared/media-frame"
import { Card, CardContent, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface DestinationCardProps {
  name: string
  region?: string
  description?: string
  imageUrl?: string | null
  to?: string
  className?: string
}

export function DestinationCard({
  name,
  region,
  description,
  imageUrl,
  to,
  className,
}: DestinationCardProps) {
  return (
    <Card className={cn(cardLinkContainer, className)}>
      <MediaFrame src={imageUrl} ratio="4:3" />
      <CardContent className="space-y-2">
        <CardTitle>
          <h3>
            <CardLink to={to}>{name}</CardLink>
          </h3>
        </CardTitle>
        {region && <IconText icon={MapPinIcon}>{region}</IconText>}
        {description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
