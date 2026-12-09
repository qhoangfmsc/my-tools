/** Runs inside Electron at packaging time: exports PNG images for the widget from the garden's exact drawing strokes. */
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import type { Painter } from '../../../core/renderer/motion/canvas'
import { skyScene } from '../renderer/art/Backdrop'
import { plantEffect } from '../renderer/art/plantEffects'
import { Greenery, PotFront, SKINS, Soil, type Stage } from '../renderer/art/Pot'
import { POT_EFFECTS } from '../renderer/art/potEffects'
import { RARITIES, SPECIES } from '../shared/catalog'
import type { Period, Sky } from '../shared/weather'

const SCALE = 2
const HORIZON = 0.62
const STAGES: Stage[] = [0, 1, 2, 3, 4]
const PERIODS: Period[] = ['morning', 'noon', 'afternoon', 'night']
const SKIES: Sky[] = ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm']

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  const g = canvas.getContext('2d')!
  g.scale(SCALE, SCALE)
  return { canvas, g }
}

async function svg(children: ReactNode) {
  const markup = renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" width="400" height="460">{children}</svg>)
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  await image.decode()
  const { canvas, g } = canvasOf(200, 230)
  g.drawImage(image, 0, 0, 200, 230)
  return canvas.toDataURL()
}

/** Captures an animated effect at one moment. */
function still(painters: readonly Painter[], width: number, height: number, t: number, background?: [string, string]) {
  const { canvas, g } = canvasOf(width, height)
  if (background) {
    const fill = g.createLinearGradient(0, 0, 0, height)
    fill.addColorStop(0, background[0])
    fill.addColorStop(1, background[1])
    g.fillStyle = fill
    g.fillRect(0, 0, width, height)
  }
  for (const paint of painters) {
    g.save()
    paint(g, t, { width, height })
    g.restore()
  }
  return canvas.toDataURL()
}

async function render(): Promise<Record<string, string>> {
  const out: Record<string, string> = { soil: await svg(<Soil />) }
  for (const skin of Object.keys(SKINS)) {
    out[skin] = await svg(<PotFront skin={skin} />)
    const effect = POT_EFFECTS[skin]
    for (const side of ['back', 'front'] as const) if (effect?.[side].length) out[`fx-${skin}-${side}`] = still(effect[side], 200, 230, 1.3)
  }
  for (const species of SPECIES) for (const stage of STAGES) out[`${species.id}-${stage}`] = await svg(<Greenery species={species} stage={stage} />)
  for (const { id } of RARITIES) for (const stage of STAGES) {
    const effect = plantEffect(id, stage)
    for (const side of ['back', 'front'] as const) if (effect?.[side].length) out[`fx-plant-${id}-${stage}-${side}`] = still(effect[side], 200, 230, 1.3)
  }
  for (const period of PERIODS) for (const sky of SKIES) {
    const { colors, painters } = skyScene(period, sky)
    // Ground for the pot to stand on. The horizon must be higher than the pot's base (about 68% of the widget height); 0.62 puts the soil up to about 1/3 of the pot.
    // Too low and the pot looks like it is floating.
    const ground: Painter = (g, _, { width, height }) => {
      g.fillStyle = period === 'night' ? '#2f5140' : '#9ccf72'
      g.fillRect(0, height * HORIZON, width, height * (1 - HORIZON))
    }
    out[`sky-${period}-${sky}`] = still([...painters, ground], 170, 170, 18, colors)
  }
  return out
}

;(window as unknown as { renderArt: typeof render }).renderArt = render
