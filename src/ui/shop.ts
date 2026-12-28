import { gearName, merchantLines, planName } from './locale'
import { dishLabel } from './food'
import { t, rp, type State } from '../core/game'
import {
  buy,
  clearTable,
  customer,
  guests,
  matches,
  pay,
  quote,
  serve,
  total,
  totals,
  washPlate,
  type Basket,
} from '../core/business'
import {
  dishes,
  ingredients,
  itemName,
  items,
  portions,
  recipes,
  type Dish,
  type Item,
} from '../core/kitchen'
import { act, line } from './kitchen'
import type { Station } from '../world/layout'
import { name } from './text'
import { phase, payroll, trading } from '../core/day'
import {
  district,
  branchCost,
  gear,
  isOpen,
  isShop,
  hours,
  plans,
  equipment,
  upgrades,
  type Gear,
  type Shop,
} from '../core/district'
import { requiredTier } from '../core/district'
import {
  dailyReport,
  improve,
  roomFor,
  openBranch,
  dispatch,
  renovate,
  eligible,
  hire,
  wage,
} from '../core/business'
import { tableAt } from '../world/layout'
import { count, popularity } from '../core/orders'

export function order(s: State) {
  const list = customer(s)?.order ?? []
  return [...new Set(list)].map((i) => dishLabel(i) + ' ×' + count(list, i)).join(' + ')
}
export function ticketDetails(s: State) {
  const list = customer(s)?.order ?? []
  return [...new Set([...list, ...dishes.filter((d) => s.kitchen.plate[d])])]
    .map((i) => {
      const need = count(list, i),
        have = s.kitchen.plate[i]?.count ?? 0
      return line(dishLabel(i), (have === need ? '✓ ' : have > need ? '− ' : '+ ') + have + '/' + need)
    })
    .join('')
}
export function objective(s: State) {
  const b = s.business,
    k = s.kitchen,
    c = customer(s)
  if (b.carrying) return t('Cuci piring di bak cuci.', 'Wash the plate at the sink.')
  if (c?.stage === 'served') return t('Terima uang di kasir.', 'Collect payment at the till.')
  if (k.batch) return t('Ikuti petunjuk di atas.', 'Follow the station shown above.')
  if (matches(s)) return t('Antar ke kasir di samping pintu.', 'Serve at the till by the entrance.')
  if (c)
    return c.stage === 'arriving'
      ? t('Pelanggan menuju kasir.', 'A guest is approaching.')
      : t('Susun pesanan di etalase.', 'Plate the order at the display.')
  if (portions(k.plate))
    return t('Kembalikan porsi lewat tombol − di etalase.', 'Return portions with − at the display.')
  if (b.dirty.some(Boolean))
    return t('Bersihkan', 'Clean') + ' · ' + name(tableAt(b.dirty.indexOf(true)))
  if (!b.open)
    return t(
      'Siapkan stok lalu buka lewat laporan sebelum 21.00.',
      'Prep stock and reopen from the dashboard before 21:00.',
    )
  if (!trading(s)) return t('Istirahat lewat laporan.', 'Rest in the dashboard.')
  if (!s.guide.enabled && portions(k.trays))
    return t('Cek harga & variasi menu di laporan.', 'Check prices and menu variety in the dashboard.')
  if (!k.trays.nasi)
    return t('Ambil bahan Nasi Putih di lemari STOK.', 'Take Nasi Putih ingredients at STOK.')
  if (!dishes.some((i) => i !== 'nasi' && k.trays[i]))
    return t('Masak satu lauk, lalu isi etalase.', 'Cook a side and fill a tray.')
  return t('Siap melayani', 'Ready to serve')
}
export function status(s: State) {
  return {
    closed: t('Tutup', 'Closed'),
    open: t('Buka', 'Open'),
    last: t('Pesanan akhir', 'Last orders'),
    rush: t('Ramai', 'Rush'),
    prep: t('Persiapan', 'Prep'),
    closing: t('Menyelesaikan pesanan', 'Closing'),
  }[phase(s)]
}
// Receipts in existing saves use the Indonesian catalog label as the item identifier.
function receipt(text: string) {
  return text
    .split(', ')
    .map((row) => {
      const [label, n] = row.split(' ×')
      const item = ingredients.find((i) => items[i].id === label)
      return item && n ? itemName(item) + ' ×' + n : row
    })
    .join(', ')
}
export function reportPanel(s: State) {
  const a = dailyReport(s)
  const names = [
    t('Bahan', 'Ingredients'),
    t('Peralatan', 'Equipment'),
    t('Karyawan', 'Employees'),
    t('Renovasi', 'Renovation'),
    t('Operasional', 'Operations'),
    t('Sebelumnya', 'Unclassified legacy'),
  ]
  const menu = (v: typeof a.least) => (v ? dishLabel(v.id) + ' ×' + v.n : '—')
  return (
    line(t('Pendapatan', 'Sales'), rp(a.revenue)) +
    a.costs.map((cost, i) => (i === 5 && !cost ? '' : line(names[i], rp(cost)))).join('') +
    line(t('Laba bersih', 'Net profit'), rp(a.net)) +
    line(t('Saldo', 'Balance'), rp(s.balance)) +
    line(t('Pelanggan hari ini', 'Customers today'), String(a.customers)) +
    line(t('Terlaris', 'Best seller'), menu(a.best)) +
    line(t('Paling sedikit terjual', 'Least sold'), menu(a.least)) +
    line(t('Terbuang (porsi)', 'Wasted portions'), String(s.business.waste)) +
    line(
      t('Kepuasan hari ini', 'Today’s satisfaction'),
      a.satisfaction ? a.satisfaction + '/100' : '—',
    ) +
    line(t('Perubahan reputasi', 'Reputation change'), (a.change > 0 ? '+' : '') + a.change) +
    line(t('Gaji saat pergantian hari', 'Payroll at rollover'), rp(payroll(s)))
  )
}
export function dashboard(s: State) {
  const b = s.business
  const sales = popularity(s)
  return (
    act(
      'toggle',
      b.open ? t('Tutup warteg', 'Close restaurant') : t('Buka warteg', 'Open restaurant'),
      true,
    ) +
    line('Warteg Jae', planName(s.estate.tier)) +
    line(t('Piring bersih', 'Clean plates'), s.kitchen.plates + ' / ' + b.dirty.length) +
    line(t('Meja kotor', 'Dirty tables'), String(b.dirty.filter(Boolean).length)) +
    act('prices', t('Atur harga', 'Set prices')) +
    act('sleep', t('Akhiri hari', 'End day')) +
    '<h3>' +
    t('Hari ', 'Day ') +
    s.day +
    '</h3>' +
    line(status(s), t('08.00–22.00', '08:00–22:00')) +
    '<small>' +
    t(
      'Pesanan akhir 20.00–21.00. Stok dan makanan disimpan otomatis.',
      'Last orders 20:00–21:00. Leftovers stay in storage.',
    ) +
    '</small>' +
    reportPanel(s) +
    line(t('7 hari', '7 days'), rp(totals(s, s.day - 6).net)) +
    line(t('Pelanggan', 'Customers'), String(b.sales)) +
    line(t('Kepuasan', 'Satisfaction'), b.sales ? b.rating + '/100' : '—') +
    line(t('Staf', 'Staff'), s.estate.staff + ' / ' + (s.estate.tier - 1)) +
    (s.estate.tier > 1 && s.estate.staff < s.estate.tier - 1
      ? act(
          'hire',
          t('Rekrut ', 'Hire ') +
            [
              t('pencuci', 'dishwasher'),
              t('pramusaji', 'server'),
              t('kasir otomatis', 'auto cashier'),
              t('manajer', 'manager'),
            ][s.estate.staff] +
            ' · ' +
            rp(wage),
          false,
          s.balance < wage,
        )
      : '') +
    (s.estate.staff === 4 ? branchPanel(s) : '') +
    '<details><summary>' +
    t('Popularitas menu', 'Portions sold') +
    '</summary>' +
    [...dishes]
      .sort((a, b) => sales[b] - sales[a])
      .map((i) => line(dishLabel(i), String(sales[i])))
      .join('') +
    '</details>' +
    b.ledger
      .slice(-8)
      .reverse()
      .map((v) =>
        line(
          (v.food.length
            ? v.food.map((i) => dishLabel(i)).join(' + ')
            : v.reason === 'market'
              ? v.receipt
                ? receipt(v.receipt)
                : t('Belanja', 'Market')
              : 'Dev') +
            ' · ' +
            v.day,
          rp(v.amount),
        ),
      )
      .join('')
  )
}
function branchPanel(s: State) {
  if (!s.estate.branch)
    return (
      '<details><summary>' +
      t('Buka cabang', 'Open branch') +
      ' · ' +
      rp(branchCost) +
      '</summary>' +
      act('branch', t('Konfirmasi', 'Confirm'), true, s.balance < branchCost) +
      '</details>'
    )
  const sent = s.estate.dispatchDay === s.day
  return (
    '<details><summary>Warteg Jae II · ' +
    (sent ? t('Terkirim', 'Delivered') : t('Kirim stok', 'Ship stock')) +
    '</summary><p>' +
    t(
      'Sekali sehari, kirim 4 porsi segar saat kasir kosong. Komisi manajer 25%.',
      'Ship four fresh portions once daily with an empty till. Manager takes 25%.',
    ) +
    '</p>' +
    dishes
      .filter((d) => s.kitchen.trays[d])
      .map((d) =>
        line(
          dishLabel(d),
          act(
            'ship-' + d,
            rp(recipes[d].price * 3),
            false,
            sent || !!customer(s) || s.kitchen.trays[d]!.count < 4 || s.kitchen.trays[d]!.quality < 60,
          ),
        ),
      )
      .join('') +
    '</details>'
  )
}
export function prices(s: State) {
  return (
    '<p>' +
    t(
      'Harga baru untuk pesanan berikutnya. Di atas 180% harga awal, pembeli batal datang.',
      'New orders only. Customers skip meals priced above 180% of base.',
    ) +
    '</p>' +
    dishes
      .map((i) =>
        line(
          dishLabel(i) + '<br>' + rp(s.business.prices[i]),
          act('down-' + i, '−') + ' ' + act('up-' + i, '+'),
        ),
      )
      .join('') +
    act('dashboard', t('Laporan', 'Dashboard'))
  )
}
let cart: Basket = {}
export function blueprint(tier: number) {
  const p = plans[tier - 1],
    w = p.area / 8
  return `<svg viewBox="-1 -1 36 10" role="img" aria-label="Tier ${tier}" style="display:block;width:100%;background:#ecdec1;border-radius:8px"><rect width="${w}" height="8" fill="#fdf6df" stroke="#306654" stroke-width=".18"/><rect width="${w}" height="1.15" fill="#26866c"/><rect y="6.7" width="${w - 3.3 - p.bays * 3}" height="1.3" fill="#d68a38"/>${Array.from({ length: p.capacity / 2 }, (_, i) => `<rect x="${w - 1.8 - Math.floor(i / 2) * 3}" y="${2.55 + 2.7 * (i % 2)}" width="1.42" height="1.14" rx=".2" fill="#ae582c"/>`).join('')}</svg>`
}
function upgradePanel(s: State, id: Shop) {
  const now = plans[s.estate.tier - 1],
    next = plans[s.estate.tier]
  const compare =
    id === 'builder' && next
      ? '<div class="entry"><h3>' +
        planName(s.estate.tier) +
        ' → ' +
        planName(s.estate.tier + 1) +
        '</h3>' +
        blueprint(s.estate.tier) +
        blueprint(s.estate.tier + 1) +
        '<p>Toko Peralatan · ' +
        equipment
          .filter((k) => requiredTier(k) === s.estate.tier + 1)
          .map((k) => gearName(k))
          .join(' · ') +
        '</p>' +
        line(t('Luas', 'Floor area'), now.area + ' → ' + next.area + ' m²') +
        line(t('Kursi', 'Seats'), now.capacity + ' → ' + next.capacity) +
        line(t('Kepuasan', 'Rating'), s.business.rating + ' / ' + next.rating) +
        line(t('Penjualan', 'Sales'), s.business.sales + ' / ' + next.sales) +
        '<p>' +
        next.kit.map((i) => gearName(i)).join(' · ') +
        '</p><small>' +
        t(
          'Tutup warteg, selesaikan pesanan, kosongkan tangan & cuci semua piring.',
          'Close, finish service, free your hands and wash all plates.',
        ) +
        '</small>' +
        '<details><summary>' +
        t('Renovasi', 'Renovate') +
        ' · ' +
        rp(next.cost) +
        '</summary>' +
        act(
          'renovate-' + (s.estate.tier + 1),
          t('Konfirmasi', 'Confirm') + ' ' + rp(next.cost),
          true,
          !eligible(s),
        ) +
        '</details></div>'
      : ''
  return (
    compare +
    gear
      .filter((i) => equipment.includes(i) === (id === 'tools'))
      .map((i) =>
        line(
          gearName(i),
          s.kitchen.gear.includes(i)
            ? '✓'
            : s.estate.tier < requiredTier(i)
              ? 'Tier ' + requiredTier(i)
              : act(
                  'upgrade-' + i,
                  rp(upgrades[i][1]),
                  false,
                  s.balance < upgrades[i][1] || !!s.kitchen.batch,
                ),
        ),
      )
      .join('')
  )
}
export function shop(s: State, reset = false, id: Shop = 'market') {
  if (reset) cart = {}
  const sum = total(s, cart, id),
    owner = district[id],
    a = s.estate.suppliers[id]
  const heading =
    '<div class="entry"><h3>' +
    owner.merchant +
    ' · ' +
    hours(id) +
    '</h3><small>' +
    merchantLines(id)[0] +
    '</small>' +
    (a.visits ? '' : '<p>“' + merchantLines(id)[1] + '”</p>') +
    line(t('Saldo', 'Balance'), rp(s.balance)) +
    '</div>'
  if (!owner.goods.length) return heading + upgradePanel(s, id)
  return (
    heading +
    act('buy', t('Bayar ', 'Pay ') + rp(sum), true, !sum || sum > s.balance) +
    '<small>' +
    t('Stok harian · diskon ', 'Daily stock · discount ') +
    Math.min(5, a.visits) +
    '%</small>' +
    '<details><summary>' +
    t('Untuk resep', 'Used in recipes') +
    '</summary>' +
    dishes
      .filter((i) => owner.goods.some((j) => recipes[i].needs[j]))
      .map(dishLabel)
      .join(' · ') +
    '</details>' +
    owner.goods
      .map((i) =>
        line(
          itemName(i) +
            ' · ' +
            items[i].pack +
            items[i].unit +
            '<br><small>' +
            rp(quote(s, i, id)) +
            ' · ' +
            a.stock[i] +
            ' · ' +
            t('muat ', 'room for ') +
            roomFor(s, i, id) +
            '</small>',
          act('less-' + i, '−', false, !cart[i]) +
            ' ' +
            (cart[i] ?? 0) +
            ' ' +
            act('more-' + i, '+', false, (cart[i] ?? 0) >= roomFor(s, i, id)),
        ),
      )
      .join('')
  )
}
export function servicePanel(s: State, at: Station) {
  const b = s.business,
    c = customer(s)
  if (isShop(at))
    return isOpen(s.minutes, at) ? shop(s, true, at) : '<p>' + name(at) + ' · ' + hours(at) + '</p>'
  if (at === 'till') {
    if (!c)
      return (
        '<p>' +
        t(
          'Siapkan hidangan segar di etalase dan cek harga.',
          'Stock the display with fresh dishes and check prices.',
        ) +
        '</p>' +
        act('dashboard', t('Laporan', 'Dashboard'))
      )
    const title = line(guests[(c.id - 1) % guests.length], rp(c.total))
    if (c.stage === 'arriving')
      return title + '<p>' + t('Sedang menuju kasir…', 'Approaching the till…') + '</p>'
    return (
      title +
      '<h3>' +
      (c.stage === 'served' ? order(s) : ticketDetails(s)) +
      '</h3>' +
      (c.stage === 'served'
        ? act('pay', t('Terima pembayaran', 'Collect payment'), true)
        : matches(s)
          ? act('serve', t('Sajikan', 'Serve'), true)
          : '<p>' +
            t('Susun pesanan yang tepat di etalase.', 'Plate the exact order at the display.') +
            '</p>')
    )
  }
  if (at.startsWith('table')) {
    const i = b.dirty.findIndex((v, i) => v && tableAt(i) === at)
    if (b.dirty[i] && (b.carrying || s.kitchen.batch || portions(s.kitchen.plate)))
      return (
        '<p>' +
        t('Kosongkan tangan sebelum mengangkat piring.', 'Free your hands before clearing the table.') +
        '</p>'
      )
    return b.dirty[i]
      ? act('clear-' + i, t('Bawa piring kotor', 'Pick up dirty plate'), true)
      : '<p>' +
          (b.queue.some((c) => tableAt(c.table) === at)
            ? t('Dipesan', 'Reserved')
            : t('Bersih', 'Clean')) +
          '</p>'
  }
  if (at === 'sink' && b.carrying)
    return act('wash', t('Cuci & bilas piring', 'Wash & rinse plate'), true)
  if ((at === 'pantry' || at === 'display') && b.carrying) return '<p>' + objective(s) + '</p>'
}
export function businessAction(s: State, at: Station | undefined, id: string) {
  const [cmd, value] = id.split('-'),
    b = s.business
  const i = value as Item,
    d = value as Dish
  if (id === 'toggle') {
    b.open = !b.open
    return 'dashboard'
  }
  if ((cmd === 'down' || cmd === 'up') && dishes.includes(d)) {
    b.prices[d] = Math.min(60000, Math.max(500, b.prices[d] + (cmd === 'up' ? 500 : -500)))
    return 'prices'
  }
  if (id === 'hire') return hire(s) ? 'dashboard' : false
  if (id === 'branch') return openBranch(s) ? 'dashboard' : false
  if (cmd === 'ship') return dispatch(s, d) ? 'dashboard' : false
  if (isShop(at)) {
    if (cmd === 'upgrade') return improve(s, at, value as Gear) ? 'refresh' : false
    if (cmd === 'renovate' && at === 'builder') return renovate(s, +value) ? 'refresh' : false
    if ((cmd === 'less' || cmd === 'more') && ingredients.includes(i)) {
      cart[i] = Math.max(0, Math.min(roomFor(s, i, at), (cart[i] ?? 0) + (cmd === 'less' ? -1 : 1)))
      return 'cart'
    }
    if (id === 'buy') {
      const amount = total(s, cart, at)
      if (!buy(s, cart, at)) return false
      cart = {}
      return '- ' + rp(amount)
    }
  }
  if (at === 'till') {
    if (id === 'serve') {
      if (!serve(s)) return false
      const price = customer(s)!.total
      if (s.estate.staff >= 3 && (!s.guide.enabled || s.guide.done.includes('pay')) && pay(s))
        return '+ ' + rp(price)
      return 'refresh'
    }
    if (id === 'pay') {
      const amount = customer(s)?.total
      return amount && pay(s) ? '+ ' + rp(amount) : false
    }
  }
  if (cmd === 'clear' && at === tableAt(+value)) return clearTable(s, +value) ? objective(s) : false
  if (at === 'sink' && id === 'wash') return washPlate(s) ? t('Piring bersih', 'Clean plate') : false
}
