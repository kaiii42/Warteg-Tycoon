import './trainer.css'
import { rp, type State } from '../core/game'
import { transact } from '../core/business'
import { current, ingredients, items, recipes, dishes, plate, portions } from '../core/kitchen'
import { guide, chapter } from '../core/guide'

type Command = {
  id: string
  category: string
  label: string
  min: number
  max: number
  start: number
  available: (s: State) => boolean
  run: (s: State, n: number) => boolean
}
export const trainerCommands: Command[] = [
  {
    id: 'meal',
    category: 'Visual',
    label: 'Plate rice + chicken (portions each)',
    min: 1,
    max: 4,
    start: 1,
    available: (s) =>
      !s.business.carrying && !s.kitchen.batch && s.kitchen.plates > 0 && !portions(s.kitchen.plate),
    run: (s, n) => {
      const k = structuredClone(s.kitchen)
      for (const dish of ['nasi', 'ayam'] as const) {
        k.trays[dish] ??= { count: n, quality: 98 }
        k.trays[dish]!.count = Math.max(n, k.trays[dish]!.count)
        for (let i = 0; i < n; i++) if (!plate(k, dish)) return false
      }
      s.kitchen = k
      return true
    },
  },
  {
    id: 'trays',
    category: 'Visual',
    label: 'Set all tray quantities',
    min: 0,
    max: 24,
    start: 5,
    available: (s) => !s.kitchen.batch && !portions(s.kitchen.plate) && !s.business.queue.length,
    run: (s, n) => {
      for (const id of dishes)
        if (n) s.kitchen.trays[id] = { count: n, quality: 97 }
        else delete s.kitchen.trays[id]
      return true
    },
  },
  {
    id: 'diner',
    category: 'Visual',
    label: 'Seat guest (1 chicken, 2 tea)',
    min: 1,
    max: 2,
    start: 1,
    available: (s) =>
      s.kitchen.plates > 0 &&
      s.business.dirty.some((v, i) => !v && !s.business.queue.some((c) => c.table === i)),
    run: (s, n) => {
      const b = s.business,
        table = b.dirty.findIndex((v, i) => !v && !b.queue.some((c) => c.table === i))
      const side = n === 1 ? 'ayam' : 'teh'
      s.kitchen.plates--
      b.queue.push({
        id: b.next++,
        table,
        stage: 'eating',
        elapsed: 0,
        order: ['nasi', side],
        rating: 95,
        total: b.prices.nasi + b.prices[side],
      })
      return true
    },
  },
  {
    id: 'tutorial',
    category: 'Guide',
    label: 'Reset guide (1 on, 0 off)',
    min: 0,
    max: 1,
    start: 1,
    available: () => true,
    run: (s, n) => {
      s.guide = guide()
      s.guide.enabled = !!n
      return true
    },
  },
  {
    id: 'add',
    category: 'Economy',
    label: 'Add Rupiah',
    min: 1,
    max: 100000000,
    start: 1000000,
    available: () => true,
    run: (s, n) => transact(s, n, 'adjustment'),
  },
  {
    id: 'stock',
    category: 'Kitchen',
    label: 'Restock pantry (packs)',
    min: 1,
    max: 10,
    start: 2,
    available: () => true,
    run: (s, n) => {
      for (const i of ingredients)
        s.kitchen.stock[i] = Math.min(50000, s.kitchen.stock[i] + items[i].pack * n)
      return true
    },
  },
  {
    id: 'finish',
    category: 'Kitchen',
    label: 'Finish held batch (quality)',
    min: 12,
    max: 100,
    start: 100,
    available: (s) => !!s.kitchen.batch && !!current(s.kitchen.batch),
    run: (s, n) => {
      const b = s.kitchen.batch!
      b.index = recipes[b.dish].actions.length
      b.hits = 0
      b.score = n
      b.running = false
      return true
    },
  },
  {
    id: 'hour',
    category: 'Clock',
    label: 'Set hour',
    min: 0,
    max: 23,
    start: 18,
    available: () => true,
    run: (s, n) => {
      s.minutes = n * 60
      return true
    },
  },
]
export function execute(s: State, id: string, n: number) {
  const c = trainerCommands.find((c) => c.id === id)
  return (
    s.slot === 'dev' &&
    !!c &&
    c.available(s) &&
    Number.isSafeInteger(n) &&
    n >= c.min &&
    n <= c.max &&
    c.run(s, n)
  )
}
export function trainer() {
  function simulate(mode: string) {
    if (typeof document === 'undefined') return
    const data = document.body.dataset
    delete data.layout
    delete data.input
    if (mode === 'desktop' || mode === 'mobile') data.layout = mode
    if (mode !== 'auto') data.input = mode === 'desktop' ? 'keys' : 'touch'
    window.dispatchEvent(new Event('resize'))
  }
  let original: State | undefined
  const history: string[] = []
  return {
    enter(s: State) {
      if (s.slot === 'dev') return s
      original = s
      return { ...structuredClone(s), slot: 'dev' as const }
    },
    end() {
      simulate('auto')
      const s = original
      original = undefined
      return s
    },
    render(s: State, dialog: (a: string, b: string) => void) {
      dialog(
        'WARTEG DEV',
        '<div id="trainer"><p>Isolated session · ' +
          rp(s.balance) +
          ' · Guide ' +
          Math.min(10, chapter(s) + 1) +
          '/10</p><details><summary>Mobile and Performance</summary><div class="shortcuts">' +
          ['auto', 'desktop', 'mobile', 'touch']
            .map(
              (mode) =>
                '<button data-do="dev-layout-' +
                mode +
                '">' +
                (mode === 'touch' ? 'Simulate touch' : mode) +
                '</button>',
            )
            .join('') +
          '</div><pre id="metrics" style="font-size:12px;white-space:pre-wrap">Measuring…</pre></details><input type="search" id="find-command" placeholder="Filter commands" aria-label="Filter commands">' +
          trainerCommands
            .map(
              (c) =>
                `<label>${c.category} · ${c.label}<input type="number" id="dev-${c.id}" value="${c.start}" min="${c.min}" max="${c.max}"><button data-do="dev-${c.id}" ${c.available(s) ? '' : 'disabled'}>Run</button></label>`,
            )
            .join('') +
          '<p>' +
          history.slice(-3).join(' · ') +
          '</p><button data-do="dev-exit">Return to original game</button></div>',
      )
      document.querySelector<HTMLElement>('#trainer')!.closest<HTMLElement>('.panel')!.style.cssText =
        'background:#201d32;color:#e0d5ff;border-color:#8d79c0;width:min(560px,94vw);resize:both'
      const search = document.getElementById('find-command') as HTMLInputElement
      search.oninput = () =>
        document
          .querySelectorAll<HTMLElement>('#trainer label')
          .forEach(
            (l) =>
              (l.style.display = l.textContent!.toLowerCase().includes(search.value.toLowerCase())
                ? 'flex'
                : 'none'),
          )
      search.style.cssText = 'color:#26203a;margin:12px 0'
      document.querySelectorAll<HTMLElement>('#trainer label').forEach((l) => {
        l.style.margin = '14px 0'
        l.querySelector('input')!.style.cssText = 'color:#26203a;max-width:32%;margin-left:auto'
      })
      document
        .querySelectorAll<HTMLElement>('#trainer button')
        .forEach((b) => (b.style.cssText = 'background:#ac92ee;color:#211c30;box-shadow:none'))
    },
    run(s: State, id: string) {
      if (id.startsWith('dev-layout-')) {
        simulate(id.slice(11))
        return
      }
      const n = Number((document.getElementById(id) as HTMLInputElement).value)
      const ok = execute(s, id.slice(4), n)
      history.push(ok ? id.slice(4) + ' ' + n : 'Rejected')
    },
  }
}
