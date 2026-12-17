import { CircleAlertIcon, MapPinIcon } from "lucide-react"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { IllustratedHeader } from "@/components/layout/illustrated-header"
import { IconText } from "@/components/shared/icon-text"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/features/auth/hooks/auth-context"
import type { UserProfile } from "@/features/auth/types"

import { ProfileForm } from "../components/profile-form"
import { useCompleteProfile } from "../hooks/use-profile"
import { getTravelTagLabel } from "../travel-tags"

function formatHome(profile: UserProfile) {
  return [profile.hometown, profile.stateName, profile.countryName]
    .filter(Boolean)
    .join(", ")
}

function ProfileSummary({ profile }: { profile: UserProfile }) {
  const home = formatHome(profile)

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar className="size-16 text-xl">
          <AvatarFallback>{Array.from(profile.username)[0]?.toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-section-title truncate">{profile.username}</h2>
            {profile.isProfileComplete ? (
              <Badge variant="success">Profile complete</Badge>
            ) : (
              <Badge variant="warning">Incomplete</Badge>
            )}
          </div>
          <IconText icon={MapPinIcon}>{home || "No hometown yet"}</IconText>
          {profile.travelTags.length > 0 && (
            <ul aria-label="Travel tags" className="flex flex-wrap gap-2">
              {profile.travelTags.map((tag) => (
                <li key={tag}>
                  <Badge>{getTravelTagLabel(tag)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function ProfilePage() {
  const { user } = useAuth()
  const completeProfile = useCompleteProfile()

  // RequireAuth only renders this page for a signed-in user.
  if (!user) return null

  const isComplete = user.isProfileComplete

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <IllustratedHeader
        scene="explorer"
        title="Your profile"
        description="Where you're from and how you like to travel."
      />

      {!isComplete && (
        <Alert variant="info">
          <CircleAlertIcon aria-hidden />
          <AlertTitle>Finish setting up your profile</AlertTitle>
          <AlertDescription>
            Add your hometown, region and travel style so other travellers know who
            they're joining.
          </AlertDescription>
        </Alert>
      )}

      <ProfileSummary profile={user} />

      <Card>
        <CardHeader>
          <CardTitle className="type-section-title">
            {isComplete ? "Edit details" : "Complete your profile"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            profile={user}
            submitLabel={isComplete ? "Save changes" : "Complete profile"}
            onSubmit={async (values) => {
              await completeProfile.mutateAsync(values)
              toast.success(isComplete ? "Profile updated." : "Profile complete. Welcome aboard!")
            }}
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
