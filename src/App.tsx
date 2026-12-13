import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { CompleteProfilePrompt } from "@/features/profile/components/complete-profile-prompt"

// Placeholder home until the discover module is built.
function App() {
  const { user } = useAuth()

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.username ?? "traveller"}`}
        description="Your trips, pools and itineraries will appear here."
      />
      <CompleteProfilePrompt />
    </PageContainer>
  )
}

export default App
