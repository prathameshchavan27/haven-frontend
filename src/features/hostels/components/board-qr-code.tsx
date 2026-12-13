import * as React from "react"
import { DownloadIcon } from "lucide-react"
import QRCode from "qrcode"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

// Plain black on white scans most reliably, whatever the theme.
const qrOptions = {
  errorCorrectionLevel: "M",
  margin: 2,
  color: { dark: "#000000", light: "#ffffff" },
} as const

interface BoardQrCodeProps {
  url: string
  hostelName: string
}

function toFileName(hostelName: string) {
  const slug = hostelName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `${slug || "hostel"}-board-qr.png`
}

export function BoardQrCode({ url, hostelName }: BoardQrCodeProps) {
  const [svgSrc, setSvgSrc] = React.useState<string | null>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    QRCode.toString(url, { ...qrOptions, type: "svg" })
      .then((svg) => {
        if (!cancelled) setSvgSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [url])

  async function download() {
    try {
      // Large enough to print at A5 and still scan from across a desk.
      const png = await QRCode.toDataURL(url, { ...qrOptions, width: 1024 })
      const link = document.createElement("a")
      link.href = png
      link.download = toFileName(hostelName)
      link.click()
    } catch {
      toast.error("Couldn't create the QR image. Please try again.")
    }
  }

  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        The QR code couldn't be created. Share the link below instead.
      </p>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {svgSrc ? (
        <img
          src={svgSrc}
          alt={`QR code for the ${hostelName} board`}
          className="size-48 rounded-lg border border-border bg-white"
        />
      ) : (
        <Skeleton role="status" aria-label="Creating QR code" className="size-48 rounded-lg" />
      )}
      <Button variant="outline" onClick={download} disabled={!svgSrc}>
        <DownloadIcon aria-hidden />
        Download QR code
      </Button>
    </div>
  )
}
