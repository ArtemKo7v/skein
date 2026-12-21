export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Below this zoom a line's text is too small to read on a phone. */
const READABLE = 0.6
const MARGIN = 20
/** Room at the top of the canvas for its toolbar. */
export const TOOLBAR_ROOM = 72

/**
 * Where a phone's canvas starts out. A flow small enough to read whole is fitted;
 * anything bigger opens on its first start node at a readable size, since fitting
 * it all would only show specks. (Fit to view still shows the whole flow.)
 */
export function firstView(all: Box, start: Box | null, screen: { width: number; height: number }, top = TOOLBAR_ROOM): { x: number; y: number; zoom: number } {
  const fit = Math.min((screen.width - MARGIN * 2) / Math.max(1, all.width), (screen.height - top - MARGIN) / Math.max(1, all.height), 1)
  const whole = fit >= READABLE || !start
  const zoom = whole ? Math.max(0.15, fit) : 0.9
  const target = whole ? all : start
  return {
    zoom,
    x: screen.width / 2 - (target.x + target.width / 2) * zoom,
    y: top - target.y * zoom
  }
}
