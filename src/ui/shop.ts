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
import { trading } from '../core/day'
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
import { improve, roomFor, openBranch, dispatch, renovate, eligible, hire, wage } from '../core/business'
import { tableAt } from '../world/layout'
import { count, icons, category, popularity } from '../core/orders'

export function order(s: State) {
  const list = customer(s)?.order ?? []
  return [...new Set(list)]
    .map((i) => icons[category[i]] + ' ' + recipes[i].title + ' ×' + count(list, i))
    .join(' + ')
}
export function ticketDetails(s: State) {
  const list = customer(s)?.order ?? []
  return [...new Set([...list, ...dishes.filter((d) => s.kitchen.plate[d])])]
    .map((i) => {
      const need = count(list, i),
        have = s.kitchen.plate[i]?.count ?? 0
      return line(
        icons[category[i]] + ' ' + recipes[i].title,
        (have === need ? '✓ ' : have > need ? '− ' : '+ ') + have + '/' + need,
      )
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
  if (!b.open) return t('Buka warteg lewat laporan.', 'Reopen in the dashboard.')
  if (!trading(s)) return t('Istirahat lewat laporan.', 'Rest in the dashboard.')
  if (!s.guide.enabled && portions(k.trays))
    return t('Cek harga & variasi menu di laporan.', 'Check prices and menu variety in the dashboard.')
  if (!k.trays.nasi)
    return t('Ambil bahan Nasi Putih di lemari STOK.', 'Take Nasi Putih ingredients at STOK.')
  if (!dishes.some((i) => i !== 'nasi' && k.trays[i]))
    return t('Masak satu lauk, lalu isi etalase.', 'Cook a side and fill a tray.')
  return t('Siap melayani', 'Ready to serve')
}
export function dashboard(s: State) {
  const b = s.business,
    day = totals(s, s.day)
  const sales = popularity(s)
  return (
    act(
      'toggle',
      b.open ? t('Tutup warteg', 'Close restaurant') : t('Buka warteg', 'Open restaurant'),
      true,
    ) +
    line('Warteg Jae', plans[s.estate.tier - 1].name) +
    line(t('Piring bersih', 'Clean plates'), s.kitchen.plates + ' / ' + b.dirty.length) +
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
      .map((i) => line(recipes[i].title, String(sales[i])))
      .join('') +
    '</details>' +
    b.ledger
      .slice(-8)
      .reverse()
      .map((v) =>
        line(
          (v.food.length
            ? v.food.map((i) => recipes[i].title).join(' + ')
            : v.reason === 'market'
              ? (v.receipt ?? t('Belanja', 'Market'))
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
          recipes[d].title,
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
          recipes[i].title + '<br>' + rp(s.business.prices[i]),
          act('down-' + i, '−') + ' ' + act('up-' + i, '+'),
        ),
      )
      .join('') +
    act('dashboard', t('Laporan', 'Dashboard'))
  )
}
let cart: Basket = {}
function upgradePanel(s: State, id: Shop) {
  const now = plans[s.estate.tier - 1],
    next = plans[s.estate.tier]
  const compare =
    id === 'builder' && next
      ? '<div class="entry"><h3>' +
        now.name +
        ' → ' +
        next.name +
        '</h3>' +
        line(t('Luas', 'Floor area'), now.area + ' → ' + next.area + ' m²') +
        line(t('Kursi', 'Seats'), now.capacity + ' → ' + next.capacity) +
        line(t('Kepuasan', 'Rating'), s.business.rating + ' / ' + next.rating) +
        line(t('Penjualan', 'Sales'), s.business.sales + ' / ' + next.sales) +
        '<p>' +
        next.kit.map((i) => upgrades[i][0]).join(' · ') +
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
          upgrades[i][0],
          s.kitchen.gear.includes(i)
            ? '✓'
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
    owner.bio +
    '</small>' +
    (a.visits ? '' : '<p>“' + owner.hello + '”</p>') +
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
