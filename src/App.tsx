import { Canvas } from "@/components/editor/Canvas"
import { Inspector } from "@/components/editor/Inspector"
import { Palette } from "@/components/editor/Palette"
import { SidePanel } from "@/components/editor/SidePanel"
import { PresentView } from "@/components/editor/Present"
import { Toolbar } from "@/components/editor/Toolbar"
import { useShortcuts } from "@/hooks/useShortcuts"
import { useDashboard } from "@/store/dashboard"
import { usePanels } from "@/store/panels"

export default function App() {
  useShortcuts()
  const present = useDashboard((s) => s.present)
  const leftOpen = usePanels((s) => s.left)
  const rightOpen = usePanels((s) => s.right)
  const toggleLeft = usePanels((s) => s.toggleLeft)
  const toggleRight = usePanels((s) => s.toggleRight)
  if (present) return <PresentView />
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <SidePanel side="left" label="Widgets panel" open={leftOpen} onToggle={toggleLeft} openWidth="w-72">
          <Palette />
        </SidePanel>
        <Canvas />
        <SidePanel side="right" label="Inspector panel" open={rightOpen} onToggle={toggleRight} openWidth="w-80">
          <Inspector />
        </SidePanel>
      </div>
    </div>
  )
}
