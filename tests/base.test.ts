import { describe, expect, it } from 'vitest'
import { Movement, initial } from '../src/core/game'
import { clear, nearest, stations, walk } from '../src/world/layout'
import { decode, readSlots } from '../src/save/store'
describe('restaurant', () => {
  it('keeps other slots usable when one save is damaged and hides isolated developer progress', () => {
    const game = initial()
    const result = readSlots([game, initial('dev'), { ...initial('sandbox'), balance: -1 }])
    expect(result.valid).toEqual([game])
    expect(result.damaged.has('sandbox')).toBe(true)
  })
  it('can slide along all adjoining appliances without catching a countertop seam', () => {
    const p = { x: 4, z: -6.544 }
    for (let i = 0; i < 165; i++) {
      walk(p, 0, -0.015, 2)
      walk(p, -0.05, 0, 2)
    }
    expect(p.x).toBeCloseTo(-4.25)
  })
  it('stops at counters and preserves camera-relative movement', () => {
    const s = initial(),
      m = new Movement()
    for (let i = 0; i < 200; i++) m.tick(s, 0, -1, true, 1 / 60)
    expect(s.player.z).toBeGreaterThan(-6.55)
    expect(nearest(s.player, 0)).toBe('rice')
    s.player.yaw = Math.PI / 2
    for (let i = 0; i < 40; i++) m.tick(s, 0, -1, false, 1 / 60)
    expect(s.player.x).toBeLessThan(-0.5)
  })
  it('allows walking out the front door and back', () => {
    const p = { x: 2.55, z: -4 }
    for (let i = 0; i < 120; i++) walk(p, 0, 0.05)
    expect(p.z).toBeCloseTo(2)
    for (let i = 0; i < 120; i++) walk(p, 0, -0.05)
    expect(p.z).toBeCloseTo(-4)
  })
  it('has a reachable interaction position for each station', () => {
    const found = new Set()
    for (let x = -17.5; x < 29; x += 0.32)
      for (let z = -7; z < 18; z += 0.32)
        if (clear(x, z, 0.29, 0, 5))
          for (let i = 0; i < 4; i++) found.add(nearest({ x, z }, (i * Math.PI) / 2, -0.14, 1.65, 5))
    for (const k of stations) expect(found.has(k), k).toBe(true)
  })
  it('round trips valid saves, rejects corrupt or impossible data', () => {
    const s = initial()
    expect(decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
    for (const data of [
      { version: 94 },
      { balance: -5 },
      { player: { ...s.player, z: -7 } },
      { minutes: NaN },
      { visited: ['missing'] },
    ]) {
      expect(() => decode({ ...s, ...data })).toThrow()
    }
  })
})
