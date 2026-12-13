import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"

export interface Member {
  id: string
  name: string
  imageUrl?: string
}

interface MemberAvatarsProps {
  members: Member[]
  /** How many avatars to show before "+N". */
  max?: number
  size?: "default" | "sm" | "lg"
  className?: string
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/)
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words

  return letters.map((word) => Array.from(word)[0] ?? "").join("").toUpperCase()
}

export function MemberAvatars({
  members,
  max = 4,
  size = "default",
  className,
}: MemberAvatarsProps) {
  if (members.length === 0) return null

  const visible = members.slice(0, max)
  const hiddenCount = members.length - visible.length

  return (
    <div className={className}>
      <span className="sr-only">
        Members: {members.map((member) => member.name).join(", ")}
      </span>
      <AvatarGroup aria-hidden>
        {visible.map((member) => (
          <Avatar key={member.id} size={size} title={member.name}>
            {member.imageUrl && <AvatarImage src={member.imageUrl} alt="" />}
            <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
          </Avatar>
        ))}
        {hiddenCount > 0 && <AvatarGroupCount>+{hiddenCount}</AvatarGroupCount>}
      </AvatarGroup>
    </div>
  )
}
