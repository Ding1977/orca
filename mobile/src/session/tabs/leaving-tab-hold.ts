// Past the longest a computer takes to close a tab, so a lost answer can't keep a closed one on screen.
const LONGEST_HOLD_MS = 20_000

type Hold = {
  tabId: string
  timer: ReturnType<typeof setTimeout>
  /** Applies the newest list that came without the tab. */
  apply: (() => void) | null
}
// By workspace: another one's session never lists the tab.
const holds = new Map<string, Hold>()

export const leavingTabScope = (hostId: string, worktreeId: string): string =>
  `${hostId}\0${worktreeId}`

/** Keeps a tab on screen while its thread is put away: its computer closes it before it answers, and the
 *  session is about to go back rather than on to the next tab. */
export function holdLeavingTab(scope: string, tabId: string): void {
  releaseLeavingTab(scope, false)
  const timer = setTimeout(() => releaseLeavingTab(scope), LONGEST_HOLD_MS)
  holds.set(scope, { tabId, apply: null, timer })
}

/** `apply`: the session stays, so it catches up with the tabs. */
export function releaseLeavingTab(scope: string, apply = true): void {
  const hold = holds.get(scope)
  holds.delete(scope)
  clearTimeout(hold?.timer)
  if (apply) {
    hold?.apply?.()
  }
}

/** After going back: longer than the screen takes to slide away, and letting go of the hold ends this. */
export function catchUpIfStillHere(scope: string): void {
  const hold = holds.get(scope)
  if (hold) {
    clearTimeout(hold.timer)
    hold.timer = setTimeout(() => releaseLeavingTab(scope), 1_000)
  }
}

/** True when this list has to wait, as it drops the held tab. */
export function waitsForLeavingTab(
  scope: string,
  tabs: readonly { id: string }[],
  apply: () => void
): boolean {
  const hold = holds.get(scope)
  if (!hold || tabs.some(({ id }) => id === hold.tabId)) {
    return false
  }
  hold.apply = apply
  return true
}
