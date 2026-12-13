import { CopyIcon, ExternalLinkIcon, QrCodeIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

import { getBoardPath } from "../format"
import { BoardQrCode } from "./board-qr-code"

/** The public board link a hostel puts on its QR code. */
export function BoardLinkCard({ qrSlugKey, hostelName }: { qrSlugKey: string; hostelName: string }) {
  const path = getBoardPath(qrSlugKey)
  const url = `${window.location.origin}${path}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Board link copied.")
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it instead.")
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCodeIcon aria-hidden className="size-5 text-primary" />
          <h2>Hostel board</h2>
        </CardTitle>
        <CardDescription>
          Print this at reception. Guests who scan it see open pools, no login needed.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <BoardQrCode url={url} hostelName={hostelName} />
        <p className="rounded-lg bg-muted px-3 py-2 font-mono text-sm break-all select-all">
          {url}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={copy}>
            <CopyIcon aria-hidden />
            Copy link
          </Button>
          <Button asChild variant="ghost">
            <Link to={path} target="_blank" rel="noopener">
              <ExternalLinkIcon aria-hidden />
              Open board
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
