import { ChatWorkspace } from "@/components/chat/chat-workspace"
import { TalentLensShell } from "@/components/talent-lens-shell"

export default function Home() {
  return (
    <TalentLensShell>
      <ChatWorkspace />
    </TalentLensShell>
  )
}
