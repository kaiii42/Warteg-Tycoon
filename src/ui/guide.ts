import { brand } from '../brand'
import { rp, t, type State } from '../core/game'
import { chapter, destination, missions, nextTask, targets, viableMenu, type Task } from '../core/guide'
import { actions, key, type Action } from '../core/bindings'
import { customer, matches, totals } from '../core/business'
import { current, portions, steps } from '../core/kitchen'
import { marketOpen, trading } from '../core/day'
import { floor, tableAt, doorOf, threshold, type Station } from '../world/layout'
import { plans, district, hours, isShop, isOpen, shops } from '../core/district'
import { act, line } from './kitchen'
import { objective } from './shop'
import { name } from './text'
import { icon } from './art'

const titles = [
  ['Selamat datang', 'Welcome to your warteg'],
  ['Kenali warteg', 'Explore your business'],
  ['Periksa stok', 'Check your supplies'],
  ['Belanja di pasar', 'Visit the market'],
  ['Menu pertamamu', 'Prepare your first menu'],
  ['Siap buka', 'Prepare to open'],
  ['Pelanggan pertama', 'Your first customer'],
  ['Bersih kembali', 'Clean the restaurant'],
  ['Hitung hasilnya', 'Review your business'],
  ['Tutup hari', 'Finish the day'],
] as const
export function title(i: number) {
  const pair = titles[i]
  return pair ? t(pair[0], pair[1]) : t('Target karier', 'Career goals')
}
const instructions: Record<Task, [string, string]> = {
  move: ['Melangkah di dapur.', 'Take a few steps in your kitchen.'],
  look: ['Geser untuk melihat atau ganti kamera.', 'Drag to look around or switch views.'],
  use: ['Dekati penanak nasi dan periksa.', 'Approach and inspect the rice cooker.'],
  dining: ['Periksa meja makan di dekat pintu.', 'Inspect a dining table near the entrance.'],
  kitchen: ['Periksa kompor atau penanak nasi.', 'Inspect the stove or rice cooker.'],
  display: ['Periksa etalase kaca di depan.', 'Inspect the glass display at the front.'],
  pantry: ['Periksa lemari STOK di ujung dapur.', 'Inspect STOK at the end of the kitchen.'],
  inventory: ['Buka persediaan dan cek bahan serta uang.', 'Open inventory to check stock and cash.'],
  book: [
    'Buka buku resep dari persediaan. Cek bahan merah.',
    'Open the recipe book from inventory. Check shortages in red.',
  ],
  outside: ['Keluar lewat pintu di samping kasir.', 'Walk out through the opening beside the till.'],
  market: [
    'Seberangi jalan, masuk Pasar Melati, lalu temui Bu Sari di kasir.',
    'Cross the street, enter Pasar Melati and talk to Bu Sari at the counter.',
  ],
  buy: ['Beli satu bungkus beras untuk stok besok.', 'Buy a pack of rice for tomorrow.'],
  return: [
    'Kembali lewat pintu kasir. Belanja otomatis disimpan.',
    'Walk back through the till entrance. Purchases go straight into storage.',
  ],
  rice: [
    'Ambil Nasi Putih di STOK, cuci, masak, lalu isi baki.',
    'Take Nasi Putih at STOK, rinse, cook and fill a tray.',
  ],
  side: [
    'Buat Ayam Goreng atau lauk lain, lalu isi baki.',
    'Make Ayam Goreng or another side and fill a tray.',
  ],
  checks: ['Cek kebersihan dan piring di laporan.', 'Check cleanliness and plates in the dashboard.'],
  prices: ['Buka Atur harga di laporan.', 'Review prices in the dashboard.'],
  open: ['Buka warteg dari laporan.', 'Open the restaurant from the dashboard.'],
  order: [
    'Tunggu pelanggan di kasir. Baca pesanannya.',
    'Wait for a guest at the till and read the order.',
  ],
  plate: ['Susun satu porsi tiap pesanan di etalase.', 'Add one of each requested dish at the display.'],
  serve: ['Bawa piring ke kasir dan sajikan.', 'Bring the plate to the till and serve.'],
  pay: ['Terima pembayaran di kasir.', 'Collect payment at the till.'],
  clear: [
    'Tunggu pelanggan selesai lalu ambil piring kotor.',
    'Wait for the guest to finish, then clear their table.',
  ],
  wash: ['Cuci piring di bak cuci. Piring kembali ke rak.', 'Wash the plate at the sink to restock it.'],
  report: [
    'Lihat penjualan, belanja, laba dan kepuasan di laporan.',
    'Review sales, purchases, profit and satisfaction in the dashboard.',
  ],
  closed: ['Pilih Tutup warteg di laporan.', 'Close the restaurant from the dashboard.'],
  review: ['Pilih Akhiri hari untuk meninjau hasil.', 'Select End day to review your results.'],
  saved: ['Simpan lewat menu jeda atau saat tidur.', 'Save from pause or when ending the day.'],
  tomorrow: [
    'Akhiri hari di laporan lalu tidur sampai besok.',
    'End the day on the dashboard and sleep until morning.',
  ],
}
export function instruction(id: Task) {
  const [a, b] = instructions[id]
  return t(a, b)
}
function command(task: Task, touch: boolean) {
  if (touch)
    return task === 'move'
      ? t('Joystick', 'Joystick')
      : task === 'look'
        ? t('Geser', 'Drag')
        : ['inventory', 'book'].includes(task)
          ? t('Tas', 'Bag')
          : ['checks', 'prices', 'open', 'report', 'closed', 'review', 'tomorrow', 'saved'].includes(
                task,
              )
            ? t('Jeda', 'Pause')
            : t('Ketuk', 'Tap')
  switch (task) {
    case 'move':
      return ['forward', 'left', 'backward', 'right'].map((k) => key(k as Action)).join(' ')
    case 'look':
      return key('view')
    case 'book':
    case 'inventory':
      return key('inventory')
    case 'market':
    case 'outside':
    case 'return':
      return key('map')
    case 'checks':
    case 'prices':
    case 'open':
    case 'report':
    case 'closed':
    case 'review':
    case 'tomorrow':
      return key('dashboard')
    case 'saved':
      return 'Esc'
    default:
      return key('use')
  }
}
export const letter = `<details class="letter"><summary>✉ Surat Kakek</summary><p>Untuk cucuku tersayang,</p><p>Jika kamu membaca surat ini, mungkin Kakek sudah tidak bisa lagi menemanimu.</p><p>Warung kecil ini memang tidak banyak artinya bagi sebagian orang. Namun, dari tempat inilah Kakek membesarkan keluarga kita.</p><p>Kakek mewariskan tanah, bangunan, dan sedikit tabungan untukmu. Kakek tidak meminta kamu menjadi kaya. Kakek hanya berharap tempat ini tetap hidup dan menjadi tempat orang-orang menemukan kehangatan melalui sepiring makanan.</p><p>Rawatlah warung ini dengan caramu sendiri.</p><p>Dengan kasih,<br>Kakek.</p></details>`
export const deed = () =>
  '<p>▤ Warteg Jae · ' +
  t(
    'Surat warisan tanah & warung (kenang-kenangan fiktif)',
    'Inherited land and restaurant deed (fictional keepsake)',
  ) +
  '</p>'
function legacy(s: State) {
  const chapters = [
    'Warisan Terakhir Kakek',
    'Harapan Baru',
    'Warteg Kebanggaan Warga',
    'Dari Warteg Menjadi Rumah Makan',
    'Melanjutkan Warisan',
  ]
  const goals = [
    t('Layani pelanggan pertama.', 'Serve your first guest.'),
    t(
      'Akhiri hari dengan laba, belanja di 2 toko, jual 3 hidangan berbeda dan renovasi ke tingkat 2.',
      'Finish a profitable day, shop at two stores, sell three distinct dishes and reach tier 2.',
    ),
    t(
      'Rekrut staf lewat laporan, capai kepuasan 55 dan tingkat 3.',
      'Hire staff from the dashboard, reach 55 satisfaction and tier 3.',
    ),
    t(
      'Jual Nasi Goreng Eilla dan Cookies Annya. Capai tingkat 4 dan kepuasan 65.',
      'Sell both signature dishes. Reach tier 4 and 65 satisfaction.',
    ),
    s.estate.tier === 5 && s.guide.bestProfit >= 100000
      ? t('Warisan Kakek berlanjut!', 'The family legacy lives on!')
      : t('Capai tingkat 5 dan laba harian Rp100.000.', 'Reach tier 5 and Rp100,000 daily profit.'),
  ]
  const i = s.estate.chapter - 1
  return (
    '<h3>' +
    s.estate.chapter +
    ' · ' +
    chapters[i] +
    '</h3><p>' +
    goals[i] +
    '</p>' +
    letter +
    deed() +
    '<p>' +
    t(
      'Temui Pak Hendra untuk peralatan. Tutup warteg lewat laporan, bereskan meja, lalu temui Pak Joko untuk renovasi.',
      'See Pak Hendra for equipment. Close from the dashboard, clear all tables and visit Pak Joko for renovations.',
    ) +
    '</p>'
  )
}
export function intro(s: State, touch: boolean) {
  return `<div class="story"><div class="chapter"><img src="./bowl.svg" alt="">${t('Bab 1', 'Chapter 1')} · Warteg Jae</div>
 <h1>Warisan Terakhir Kakek</h1><em>${brand.tagline}</em>
 <p>${t('Setelah Kakek meninggal, kamu pulang ke Melati. Ia mewariskan tanah, warteg tua dengan empat kursi, peralatan dapur dan tabungan', 'After Grandpa passed away, you came home to Melati. He left you the land, a four-seat warteg, kitchen equipment and')} <strong>${rp(s.balance)}</strong>.</p>
 ${letter}
 <div class="today">${icon('book')}<div><strong>${t('Misi hari ini', 'Today’s mission')}</strong><p>${t('Belanja, masak nasi dan lauk, layani pelanggan pertama, lalu hitung laba.', 'Shop for supplies, cook rice and a side, serve your first guest and check your profit.')}</p></div></div>
 <p>“Rawatlah warung ini dengan caramu sendiri.” — Kakek</p>
 <small>${touch ? t('Ketuk kartu misi untuk jurnal dan bantuan kontrol.', 'Tap your mission for the journal and controls.') : key('journal') + ' · ' + t('Jurnal', 'Journal') + '　' + key('help') + ' · ' + t('Bantuan & kontrol', 'Help & controls')}</small></div>
 ${act('begin', t('Mulai hari pertama', 'Start your first day'), true)}
 ${act('skip', t('Lewati & main bebas', 'Skip and play freely'))}`
}
export function hint(s: State, touch: boolean) {
  const task = nextTask(s),
    k = s.kitchen,
    b = s.business,
    c = customer(s)
  if (!s.guide.enabled || !task) {
    if (c?.stage === 'waiting' && !matches(s) && portions(k.plate) >= c.order.length)
      return t('Koreksi porsi di etalase dengan −.', 'Correct portions at the display with −.')
    return objective(s)
  }
  if (k.batch) {
    const op = steps[current(k.batch)]
    return op
      ? t(op.id, op.en) + ' · ' + name(op.at)
      : t('Masakan siap. Isi baki di etalase.', 'Batch ready. Fill the display tray.')
  }
  if (b.carrying || c?.stage === 'served' || matches(s)) return objective(s)
  if (b.dirty.some(Boolean) && !portions(k.plate) && !c) return objective(s)
  if (portions(k.plate) && !c)
    return t('Kembalikan porsi ke etalase dengan tombol −.', 'Return portions to the display with −.')
  if (c?.stage === 'waiting')
    return portions(k.plate) >= 2
      ? t('Porsi tidak cocok. Gunakan − di etalase.', 'Wrong portions. Use − at the display.')
      : instruction('plate')
  if (
    ['review', 'saved', 'tomorrow'].includes(task) &&
    (b.queue.some((v) => v.stage === 'seating' || v.stage === 'eating') || k.plates < 4)
  )
    return instruction('clear')
  if (['market', 'buy'].includes(task) && !marketOpen(s))
    return t(
      'Pasar buka 05.00–17.00. Akhiri hari di laporan.',
      'Market hours are 05:00–17:00. End the day in the dashboard.',
    )
  if (['plate', 'serve', 'pay', 'order'].includes(task)) {
    if (!b.open || !trading(s)) return objective(s)
    if (!viableMenu(s))
      return t(
        'Harga terlalu tinggi. Turunkan di laporan.',
        'Prices are too high. Lower them in the dashboard.',
      )
    if (!c && destination(s) === 'pantry') return objective(s)
  }
  if (destination(s) === 'market' && (task === 'rice' || task === 'side'))
    return t(
      'Stok habis. Beli bahan merah di pasar.',
      'Out of stock. Buy the missing ingredients at the market.',
    )
  return command(task, touch) + ' · ' + instruction(task)
}
export function waypoint(s: State) {
  const task = nextTask(s),
    p = s.player,
    pin = s.estate.pin,
    dest = isShop(pin) ? pin : pin === 'home' ? 'till' : destination(s)
  if (!pin && (!s.guide.enabled || !task)) return
  const inside = shops.find((id) => p.z > threshold && Math.abs(p.x - district[id].x) < 2.5)
  if (inside && dest !== inside)
    return {
      label: t('Keluar', 'Exit'),
      angle: Math.atan2(district[inside].x - p.x, p.z - 13.57) + p.yaw,
    }
  const edge = 5 + 3 * plans[s.estate.tier - 1].bays
  const outdoor = p.z > 0 || p.z < -8 || p.x < (s.estate.tier === 1 ? -1 : -5) || p.x > edge
  if (outdoor && p.z <= 0) {
    const lane = p.x > 29 ? 31.7 : -12.5
    const behind = p.z < -8
    const x = behind && p.z < -15 ? p.x : lane,
      z = behind && Math.abs(p.x - lane) > 1 ? -13 : 4
    return { label: 'Jl. Melati', angle: Math.atan2(x - p.x, p.z - z) + p.yaw }
  }
  const leave = (!pin && task === 'outside') || isShop(dest)
  let x = 2.57,
    z = leave ? 1.9 : -1.4,
    label = t('Pintu', 'Door')
  if ((leave && !outdoor) || (!leave && outdoor)) {
    if (outdoor && p.x < -0.3 && p.z < 3.4) {
      x = p.x
      z = 4
    } else if (outdoor && p.x < 1.9) {
      z = 4
    } else if (!outdoor && p.z < -4.2 && p.x < 0) z = -5.36
    else if (!outdoor && p.x < 1.9) z = -1.94
  } else if (dest) {
    ;[x, z] = floor(s.estate.tier)[dest]
    label = name(dest)
    if (isShop(dest) && !inside) {
      if (p.z < 4) {
        x = p.x
        z = 5
      } else if (Math.abs(x - p.x) > 0.56) z = 12.25
      else z = 15.86
    } else if (p.z < -4.26 && z > -3 && p.x < -0.38) {
      x = 0.34
      z = -5.24
    } else if (p.z > -3 && z < -5 && p.x < -0.38) {
      x = 0.34
      z = -1.99
    }
  } else return
  const angle = Math.atan2(x - p.x, p.z - z) + p.yaw
  return { label, angle }
}
export function journal(s: State, touch: boolean) {
  const g = s.guide,
    n = chapter(s),
    b = s.business
  const progress = missions
    .map(
      (row, i) =>
        `<details ${i === n ? 'open' : ''}><summary>${i + 1}. ${title(i)} <b>${row.filter((k) => g.done.includes(k)).length}/${row.length}</b></summary>${row.map((k) => `<p class="${g.done.includes(k) ? 'done' : ''}">${g.done.includes(k) ? '✓' : '○'} ${instruction(k)}</p>`).join('')}</details>`,
    )
    .join('')
  const goals =
    line(
      t('Layani pelanggan', 'Serve customers'),
      Math.min(targets.guests, b.sales) + ' / ' + targets.guests,
    ) +
    line(
      t('Laba harian terbaik', 'Best daily profit'),
      rp(Math.max(g.bestProfit, totals(s, s.day).net)) + ' / ' + rp(targets.profit),
    ) +
    line(t('Kepuasan', 'Satisfaction'), b.rating + ' / ' + targets.rating)
  return (
    `<div id="journal"><h3>${title(n)}</h3><p>${hint(s, touch)}</p></div>` +
    `<div class="shortcuts">${act('map', t('Peta', 'Map'))}${act('dashboard', t('Laporan', 'Business'))}${act('controls', t('Kontrol', 'Controls'))}</div>` +
    (s.slot !== 'sandbox'
      ? legacy(s) +
        progress +
        (n === 10
          ? '<h3>' + title(n) + '</h3>' + goals
          : act(
              'guide',
              g.enabled ? t('Jeda panduan', 'Pause guide') : t('Lanjutkan panduan', 'Resume guide'),
            ))
      : goals)
  )
}
export function help(s: State, touch: boolean) {
  return (
    '<h3>' +
    hint(s, touch) +
    '</h3>' +
    act('journal', t('Jurnal misi', 'Mission journal'), true) +
    act('controls', t('Kontrol & tombol', 'Controls & keys')) +
    '<p>' +
    t(
      'Dekati tempat kerja dan arahkan titik tengah ke alatnya. Garis kuning menandai sasaran.',
      'Approach a station and aim the center dot at it. A yellow outline marks the target.',
    ) +
    '</p><p>' +
    t(
      'Siapkan bahan di STOK. Tekan saat garis masuk zona hijau. Saat memasak, bidik 100% untuk menjaga kualitas.',
      'Take ingredients at STOK. Tap in the green zone and aim for 100% when heating to preserve quality.',
    ) +
    '</p><p>' +
    t(
      'Kalau salah mengambil lauk, gunakan − di etalase. Harga pesanan terkunci sampai pembayaran.',
      'Use − at the display to undo a portion. The order price stays fixed through payment.',
    ) +
    '</p>' +
    act('map', t('Peta', 'Map')) +
    act('book', t('Buku resep', 'Recipe book'))
  )
}
export function controls(touch: boolean) {
  const labels = [
    t('Maju', 'Forward'),
    t('Kiri', 'Left'),
    t('Mundur', 'Back'),
    t('Kanan', 'Right'),
    t('Lari', 'Run'),
    t('Putar kiri', 'Turn left'),
    t('Putar kanan', 'Turn right'),
    t('Interaksi', 'Interact'),
    t('Kamera', 'Camera'),
    t('Persediaan', 'Inventory'),
    t('Peta', 'Map'),
    t('Laporan', 'Dashboard'),
    t('Jurnal', 'Journal'),
    t('Bantuan', 'Help'),
    t('Kembalikan bahan', 'Return ingredients'),
  ]
  return (
    (touch
      ? '<p>' +
        t(
          'Joystick untuk berjalan, geser kanan untuk melihat. Ketuk pelari untuk berlari. Ketuk tangan untuk mengambil atau memakai, panah untuk mengembalikan. Ketuk misi untuk jurnal.',
          'Move with the stick and drag on the right to look. Tap the runner to sprint, hand to pick up or use, arrow to put back. Tap your mission for the journal.',
        ) +
        '</p>'
      : '') +
    '<p>' +
    t(
      'Pilih tombol lalu tekan penggantinya. Tombol yang sudah dipakai akan ditukar.',
      'Select a key, then press its replacement. Assigned keys swap.',
    ) +
    '</p>' +
    actions.map((a, i) => line(labels[i], act('bind-' + a, key(a)))).join('') +
    line(t('Jeda / kembali', 'Pause / back'), 'Esc') +
    line(t('Lihat sekitar', 'Look around'), t('Geser', 'Drag')) +
    line(t('Kunci mouse', 'Lock mouse'), t('Klik kanan', 'Right click')) +
    line('Zoom', t('Gulir', 'Wheel')) +
    act('defaults', t('Pulihkan tombol', 'Restore default keys'))
  )
}
export function promptText(s: State, station: Station) {
  const door = doorOf(station)
  if (door)
    return (
      (s.player.z > threshold
        ? t('Keluar', 'Exit')
        : isOpen(s.minutes, door)
          ? t('Masuk', 'Enter')
          : t('Tutup', 'Closed') + ' ' + hours(door)) +
      ' · ' +
      name(door)
    )
  if (isShop(station)) return district[station].merchant + ' · ' + name(station)
  const b = s.business,
    k = s.kitchen
  if (station === 'display' && !b.carrying) {
    if (k.batch && !current(k.batch)) return t('Isi baki', 'Fill tray')
    if (!k.batch && portions(k.trays) + portions(k.plate)) return t('Susun piring', 'Assemble plate')
  }
  if (station === 'sink' && b.carrying) return t('Cuci piring', 'Wash plate')
  if (station === 'till' && customer(s)?.stage === 'served') return t('Terima uang', 'Collect payment')
  if (station === 'till' && matches(s)) return t('Sajikan', 'Serve')
  if (
    b.dirty.some((v, i) => v && tableAt(i) === station) &&
    !k.batch &&
    !b.carrying &&
    !portions(k.plate)
  )
    return t('Angkat piring', 'Clear plate')
  return name(station)
}
