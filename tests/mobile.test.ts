import { expect, it } from 'vitest'
import { initial } from '../src/core/game'
import { automatic, levels, options, presets } from '../src/engine/quality'
import { startBatch } from '../src/core/kitchen'
import { gesture } from '../src/ui/gestures'
import { importSave, readSlots } from '../src/save/store'
it('selects conservative mobile settings with no device name', () => {
  expect(automatic(740, true, 2)).toBe(0)
  expect(automatic(700, true, 8, 8)).toBe(1)
  expect(automatic(480, false, 8)).toBe(1)
  expect(automatic(860, false, 8, 2)).toBe(0)
  expect(automatic(860, false, 8)).toBe(2)
  for (const key of options) expect(levels[key]).toHaveLength(presets.length)
})
it('selects gesture prompts by recipe and hot step', () => {
  for (const [dish, kind] of [
    ['telur', 'stir'],
    ['nasi', 'rinse'],
    ['tempe', 'slice'],
    ['sambal', 'stir'],
  ] as const) {
    const k = initial().kitchen
    expect(startBatch(k, dish)).toBe(true)
    expect(gesture(k.batch!)?.[0]).toBe(kind)
  }
  const k = initial().kitchen
  startBatch(k, 'ayam')
  const b = k.batch!
  b.index = 1
  expect(gesture(b)).toBeUndefined()
  b.running = true
  expect(gesture(b)?.[0]).toBe('flip')
  b.hits = 1
  expect(gesture(b)).toBeUndefined()
})
it('rejects broken exports and isolated developer slots', () => {
  expect(() => importSave('null')).toThrow()
  expect(() => importSave(JSON.stringify(initial('dev')))).toThrow()
  const s = initial()
  s.kitchen.plates++
  expect(() => importSave(JSON.stringify(s))).toThrow()
})
it('keeps previous snapshots separate from career and sandbox', () => {
  const s = initial()
  const exportText = JSON.stringify({ ...s, version: 3, guide: undefined })
  const restored = importSave(exportText)
  expect(restored.guide.enabled).toBe(false)
  expect(importSave(JSON.stringify(restored))).toEqual(restored)
  const selected = readSlots([restored, { slot: 'backup:career', data: s }, initial('sandbox')])
  expect(selected.valid).toHaveLength(2)
  expect(selected.damaged.size).toBe(0)
})
