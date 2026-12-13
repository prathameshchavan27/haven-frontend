import { Badge } from "@/components/ui/badge"

/** The API docs don't list hostel statuses, so anything but ACTIVE is shown as sent. */
export function HostelStatusBadge({ status }: { status: string }) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>

  const label = status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ")
  return <Badge variant="neutral">{label}</Badge>
}
