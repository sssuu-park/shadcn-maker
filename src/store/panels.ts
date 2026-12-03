import { create } from "zustand"

// Editor side panels (widget palette on the left, inspector on the right). UI-only state:
// not part of the undo history or the saved layout. Saved per viewer in localStorage.
const KEY = "shadcn-maker:panels"

type Saved = { left?: boolean; right?: boolean }

function load(): Saved | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

// Below this width the inspector starts collapsed unless the viewer chose otherwise.
const NARROW_W = 1280

export interface PanelsState {
  left: boolean
  right: boolean
  setLeft: (open: boolean) => void
  setRight: (open: boolean) => void
  toggleLeft: () => void
  toggleRight: () => void
}

const saved = load()

export const usePanels = create<PanelsState>()((set) => ({
  left: saved?.left ?? true,
  right: saved?.right ?? window.innerWidth >= NARROW_W,
  setLeft: (open) => set({ left: open }),
  setRight: (open) => set({ right: open }),
  toggleLeft: () => set((s) => ({ left: !s.left })),
  toggleRight: () => set((s) => ({ right: !s.right })),
}))

usePanels.subscribe((s) => {
  try {
    const data: Saved = { left: s.left, right: s.right }
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // storage unavailable: panels still work for this session
  }
})
