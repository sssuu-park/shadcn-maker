import { Canvas } from "@/components/editor/Canvas"
import { Inspector } from "@/components/editor/Inspector"
import { Palette } from "@/components/editor/Palette"
import { PresentView } from "@/components/editor/Present"
import { Toolbar } from "@/components/editor/Toolbar"
import { useShortcuts } from "@/hooks/useShortcuts"
import { useDashboard } from "@/store/dashboard"

export default function App() {
  useShortcuts()
  const present = useDashboard((s) => s.present)
  if (present) return <PresentView />
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-72 min-w-0 shrink-0 flex-col border-r bg-background">
          <Palette />
        </aside>
        <Canvas />
        <aside className="flex w-80 min-w-0 shrink-0 flex-col overflow-hidden border-l bg-background">
          <Inspector />
        </aside>
      </div>
    </div>
  )
}
