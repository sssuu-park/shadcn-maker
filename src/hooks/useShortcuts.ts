import { useEffect } from "react"

import { useDashboard } from "@/store/dashboard"
import { usePanels } from "@/store/panels"

const isTypingTarget = (t: EventTarget | null) => {
  if (!(t instanceof HTMLElement)) return false
  return t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || !!t.closest("[role=listbox],[role=combobox]")
}

// Global editor shortcuts. Ignored while typing in a field.
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      const st = useDashboard.getState()
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      // Present mode: only view-level keys; the editor shortcuts below are inactive.
      if (st.present) {
        // Esc, F or Ctrl/⌘+Enter leave present mode (browser fullscreen exit is handled in the store).
        if (e.key === "Escape" || (key === "f" && !mod) || (mod && e.key === "Enter")) {
          e.preventDefault()
          st.stopPresent()
        }
        return
      }
      // Panels: Ctrl/⌘+B toggles the widget palette; Ctrl/⌘+Alt+B or Ctrl/⌘+. toggles the inspector.
      // Matched on e.code so Alt does not change the key character on macOS.
      if (mod && !e.shiftKey && e.code === "KeyB") {
        e.preventDefault()
        if (e.altKey) usePanels.getState().toggleRight()
        else usePanels.getState().toggleLeft()
        return
      }
      if (mod && !e.altKey && !e.shiftKey && e.key === ".") {
        e.preventDefault()
        usePanels.getState().toggleRight()
        return
      }
      if (key === "f" && !mod && !e.altKey) {
        e.preventDefault()
        st.startPresent()
        return
      }
      if (mod && e.key === "Enter") {
        e.preventDefault()
        st.startPresent()
        return
      }

      if (mod && key === "z") {
        e.preventDefault()
        if (e.shiftKey) st.redo()
        else st.undo()
        return
      }
      if (mod && key === "y") {
        e.preventDefault()
        st.redo()
        return
      }
      if (mod && key === "d") {
        if (!st.selectedId) return
        e.preventDefault()
        st.duplicate(st.selectedId)
        return
      }
      if (!st.selectedId) {
        if (e.key === "Escape") st.select(null)
        return
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        st.removeSelected()
        return
      }
      if (e.key === "Escape") {
        st.select(null)
        return
      }
      const step = e.shiftKey ? 10 : 1
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }
      if (moves[e.key]) {
        e.preventDefault()
        const [dx, dy] = moves[e.key]
        st.nudgeSelected(dx, dy)
        return
      }
      if (e.key === "]") st.reorder(st.selectedId, "forward")
      if (e.key === "[") st.reorder(st.selectedId, "backward")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
}
