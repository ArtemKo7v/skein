import { describe, expect, it } from 'vitest'
import { firstView } from './firstView'

const phone = { width: 390, height: 600 }

describe('firstView', () => {
  it('fits a flow that is readable whole', () => {
    const v = firstView({ x: 0, y: 0, width: 260, height: 300 }, { x: 0, y: 0, width: 260, height: 100 }, phone)
    expect(v.zoom).toBe(1)
    expect(v.x).toBe(65) // centred
  })

  it('opens a big flow on its start node, centred at a readable size', () => {
    const v = firstView({ x: -2000, y: 0, width: 4000, height: 3000 }, { x: 100, y: 40, width: 260, height: 100 }, phone)
    expect(v.zoom).toBe(0.9)
    expect((100 + 130) * v.zoom + v.x).toBeCloseTo(195)
    expect(40 * v.zoom + v.y).toBe(72)
  })

  it('fits everything when there is no start node to open on', () => {
    expect(firstView({ x: 0, y: 0, width: 4000, height: 3000 }, null, phone).zoom).toBe(0.15)
  })
})
