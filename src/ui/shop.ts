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
import { marketOpen, trading } from '../core/day'

export const order = (s: State) =>
  customer(s)
    ?.order.map((i) => recipes[i].title)
    .join(' + ') ?? ''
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
    return t('Bersihkan', 'Clean') + ' · ' + name(b.dirty[0] ? 'table1' : 'table2')
  if (!b.open) return t('Buka warteg lewat laporan.', 'Reopen in the dashboard.')
  if (!trading(s)) return t('Istirahat lewat laporan.', 'Rest in the dashboard.')
  if (!k.trays.nasi)
    return t('Ambil bahan Nasi Putih di lemari STOK.', 'Take Nasi Putih ingredients at STOK.')
  if (!dishes.some((i) => i !== 'nasi' && k.trays[i]))
    return t('Masak satu lauk, lalu isi etalase.', 'Cook a side and fill a tray.')
  return t('Siap melayani', 'Ready to serve')
}
export function dashboard(s: State) {
  const b = s.business,
    day = totals(s, s.day)
  return (
    act(
      'toggle',
      b.open ? t('Tutup warteg', 'Close restaurant') : t('Buka warteg', 'Open restaurant'),
      true,
    ) +
    line(t('Piring bersih', 'Clean plates'), s.kitchen.plates + ' / 4') +
    line(t('Meja kotor', 'Dirty tables'), String(b.dirty.filter(Boolean).length)) +
    act('prices', t('Atur harga', 'Set prices')) +
    act('sleep', t('Akhiri hari', 'End day')) +
    '<h3>' +
    t('Hari ', 'Day ') +
    s.day +
    '</h3>' +
    line(t('Pendapatan', 'Sales'), rp(day.revenue)) +
    line(t('Belanja', 'Purchases'), rp(day.cost)) +
    line(t('Laba bersih', 'Net profit'), rp(day.net)) +
    (s.guide.enabled
      ? '<small>' +
        t(
          'Laba hari ini adalah penjualan dikurangi belanja bahan, termasuk stok yang belum dipakai.',
          'Daily profit is sales minus purchases, including unused stock.',
        ) +
        '</small>'
      : '') +
    line(t('7 hari', '7 days'), rp(totals(s, s.day - 6).net)) +
    line(t('Pelanggan', 'Customers'), String(b.sales)) +
    line(t('Kepuasan', 'Satisfaction'), b.sales ? b.rating + '/100' : '—') +
    b.ledger
      .slice(-8)
      .reverse()
      .map((v) =>
        line(
          (v.food.length
            ? v.food.map((i) => recipes[i].title).join(' + ')
            : v.reason === 'market'
              ? t('Belanja', 'Market')
              : 'Dev') +
            ' · ' +
            v.day,
          rp(v.amount),
        ),
      )
      .join('')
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
          recipes[i].title + '<br>' + rp(s.business.prices[i]),
          act('down-' + i, '−') + ' ' + act('up-' + i, '+'),
        ),
      )
      .join('') +
    act('dashboard', t('Laporan', 'Dashboard'))
  )
}
let cart: Basket = {}
export function shop(s: State, reset = false) {
  if (reset) cart = {}
  const sum = total(s, cart)
  return (
    act('buy', t('Bayar ', 'Pay ') + rp(sum), true, !sum || sum > s.balance) +
    '<small>' +
    t('Pembelian langsung masuk ke lemari stok.', 'Purchases go directly into storage.') +
    '</small>' +
    ingredients
      .map((i) =>
        line(
          itemName(i) +
            ' · ' +
            items[i].pack +
            items[i].unit +
            '<br><small>' +
            rp(quote(s, i)) +
            '</small>',
          act('less-' + i, '−', false, !cart[i]) +
            ' ' +
            (cart[i] ?? 0) +
            ' ' +
            act('more-' + i, '+', false, cart[i] === 10),
        ),
      )
      .join('')
  )
}
export function servicePanel(s: State, at: Station) {
  const b = s.business,
    c = customer(s)
  if (at === 'market') return marketOpen(s) ? shop(s, true) : '<p>Pasar Melati · 06.00–19.00</p>'
  if (at === 'till') {
    if (!c)
      return (
        '<p>' +
        t(
          'Sajikan nasi dan satu lauk di etalase untuk menarik pelanggan.',
          'Stock rice and a side dish in the display to attract a customer.',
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
      order(s) +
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
  if (at === 'table1' || at === 'table2') {
    const i = at === 'table1' ? 0 : 1
    if (b.dirty[i] && (b.carrying || s.kitchen.batch || portions(s.kitchen.plate)))
      return (
        '<p>' +
        t('Kosongkan tangan sebelum mengangkat piring.', 'Free your hands before clearing the table.') +
        '</p>'
      )
    return b.dirty[i]
      ? act('clear-' + i, t('Bawa piring kotor', 'Pick up dirty plate'), true)
      : '<p>' +
          (b.queue.some((c) => c.table === i) ? t('Dipesan', 'Reserved') : t('Bersih', 'Clean')) +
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
  if (at === 'market') {
    if ((cmd === 'less' || cmd === 'more') && ingredients.includes(i)) {
      cart[i] = Math.max(0, Math.min(10, (cart[i] ?? 0) + (cmd === 'less' ? -1 : 1)))
      return 'cart'
    }
    if (id === 'buy') {
      const amount = total(s, cart)
      if (!buy(s, cart)) return false
      cart = {}
      return '- ' + rp(amount)
    }
  }
  if (at === 'till') {
    if (id === 'serve') return serve(s) ? 'refresh' : false
    if (id === 'pay') {
      const amount = customer(s)?.total
      return amount && pay(s) ? '+ ' + rp(amount) : false
    }
  }
  if (cmd === 'clear' && at === 'table' + (+value + 1))
    return clearTable(s, +value) ? objective(s) : false
  if (at === 'sink' && id === 'wash') return washPlate(s) ? t('Piring bersih', 'Clean plate') : false
}
