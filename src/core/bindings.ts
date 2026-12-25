export const defaults = {
  forward: 'KeyW',
  left: 'KeyA',
  backward: 'KeyS',
  right: 'KeyD',
  run: 'ShiftLeft',
  turnLeft: 'ArrowLeft',
  turnRight: 'ArrowRight',
  use: 'KeyE',
  view: 'KeyV',
  inventory: 'Tab',
  map: 'KeyM',
  dashboard: 'KeyP',
  journal: 'KeyJ',
  help: 'KeyH',
  cancel: 'KeyQ',
}
export type Action = keyof typeof defaults
export const actions = Object.keys(defaults) as Action[]
export const bindings = { ...defaults }
export function keyName(code: string) {
  return (
    (
      {
        ArrowLeft: '←',
        ArrowRight: '→',
        ArrowUp: '↑',
        ArrowDown: '↓',
        ShiftLeft: 'Shift',
        Space: 'Space',
      } as Record<string, string>
    )[code] ?? code.replace(/^(Key|Digit)/, '')
  )
}
export const key = (id: Action) => keyName(bindings[id])
export const lookup = (code: string) =>
  actions.find((a) => bindings[a] === (code === 'ShiftRight' ? 'ShiftLeft' : code))
export function bind(id: Action, code: string) {
  if (
    !actions.includes(id) ||
    !/^(Key[A-Z]|Digit[0-9]|Space|Arrow(Up|Down|Left|Right)|ShiftLeft|Tab|Enter)$/.test(code)
  )
    return false
  const previous = lookup(code)
  if (previous) bindings[previous] = bindings[id]
  bindings[id] = code
  return true
}
export function loadKeys() {
  try {
    const data = JSON.parse(localStorage.getItem('warteg.keys') || '{}')
    for (const id of actions) if (typeof data[id] === 'string') bind(id, data[id])
  } catch {
    /* Keep defaults if site storage is unavailable. */
  }
}
