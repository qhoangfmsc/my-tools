/** How a zoomed picture sits in its stage: the scale, and how far its middle is from the stage's middle. */
export interface View {
  scale: number
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

/** The stage, and the picture as it is fitted into it (before zooming). */
interface Sizes {
  stage: Size
  picture: Size
}

const MAX_SCALE = 8

// Adding 0 turns -0 into 0.
const within = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value)) + 0

/** Keeps the picture from being moved away: an edge never comes inside the stage while the picture is larger than it. */
function hold({ scale, x, y }: View, { stage, picture }: Sizes): View {
  return {
    scale,
    x: within(x, Math.max(0, (picture.width * scale - stage.width) / 2)),
    y: within(y, Math.max(0, (picture.height * scale - stage.height) / 2))
  }
}

/** Zooms by `factor` keeping the point (`x`, `y`, from the stage's middle) where it is on screen. */
export function zoomAt(view: View, factor: number, point: { x: number; y: number }, sizes: Sizes): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale * factor))
  const by = scale / view.scale
  return hold({ scale, x: point.x - (point.x - view.x) * by, y: point.y - (point.y - view.y) * by }, sizes)
}

export const pan = (view: View, dx: number, dy: number, sizes: Sizes): View => hold({ ...view, x: view.x + dx, y: view.y + dy }, sizes)
