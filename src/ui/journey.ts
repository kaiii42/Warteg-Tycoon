import { rp, t, type State } from '../core/game'
import { storyGoals } from '../core/guide'
import { safeSite } from '../core/business'
import { plans, upgrades, requiredTier, equipment, hours, branchCost } from '../core/district'
import { displaySlots } from '../core/kitchen'
import { act, line } from './kitchen'
import { dishLabel } from './food'
import { msg, gearName, planName } from './locale'
export function journey(s: State) {
  const { tier, chapter, staff } = s.estate,
    next = plans[tier],
    current = plans[tier - 1]
  const titles = [
    t('Warisan Kakek', 'Grandfather’s Legacy'),
    t('Awal Baru', 'A Fresh Beginning'),
    t('Memperluas Menu', 'Expanding the Menu'),
    t('Usaha Berkembang', 'A Growing Business'),
    t('Kerajaan Kuliner', 'Culinary Empire'),
  ]
  const notes = [
    t(
      'Ikuti misi di jurnal. Beli bahan di Pasar Melati, ambil di lemari stok lalu masak dan isi etalase.',
      'Follow the journal missions. Shop at Pasar Melati, take ingredients from storage, cook and fill the display.',
    ) +
      ' ' +
      dishLabel('nasi') +
      ' + ' +
      dishLabel('telur'),
    t(
      'Sisihkan laba harian. Pak Joko menampilkan denah dan memasang perlengkapan saat renovasi.',
      'Save your daily profits. Pak Joko previews the new floor plan and installs the fittings.',
    ),
    t(
      'Pak Hendra memasang alat otomatis. Cek buku resep untuk toko bahan dan langkah memasak.',
      'Pak Hendra installs equipment automatically. The recipe book lists ingredient suppliers and cooking steps.',
    ),
    t(
      'Rekrut lewat laporan. Staf mencuci piring, lalu mempercepat layanan dan menerima pembayaran. Cek stok, harga dan gaji setiap hari.',
      'Hire from the dashboard. Staff wash plates, speed up service and take payments. Check stock, prices and payroll each day.',
    ),
    t(
      'Beli kompor profesional untuk rendang. Rekrut empat staf untuk membuka cabang dan kirim satu pesanan per hari.',
      'Buy the professional stove for rendang. Hire four staff to open a branch and dispatch one order a day.',
    ) +
      ' ' +
      rp(branchCost) +
      ' · ' +
      staff +
      '/4',
  ]
  const labels: Record<string, string> = {
    tier: t('Tingkat', 'Tier'),
    rating: t('Kepuasan', 'Satisfaction'),
    guest: t('Layani pelanggan', 'Serve a customer'),
    profit: t('Laba terbaik saat tutup buku', 'Best profit after day end'),
    shops: t('Belanja di toko berbeda', 'Buy at distinct stores'),
    menu: t('Jenis masakan terjual', 'Distinct dishes sold'),
    staff: t('Rekrut staf lewat laporan', 'Hire staff from dashboard'),
    oven: gearName('oven'),
    eilla: t('Jual ', 'Sell ') + dishLabel('eilla'),
    annya: t('Jual ', 'Sell ') + dishLabel('annya'),
  }
  const money = (a: number, b: number) => rp(a) + ' / ' + rp(b)
  const checks = storyGoals(s)
  const missing = checks.find((g) => !g.done)
  const action =
    missing?.key === 'tier' && next
      ? s.balance < next.cost
        ? t('Tabung lagi ', 'Save another ') + rp(next.cost - s.balance)
        : s.business.sales < next.sales || s.business.rating < next.rating
          ? t('Layani pelanggan dan tingkatkan kepuasan', 'Serve guests and improve satisfaction')
          : !safeSite(s)
            ? t('Tutup dan bersihkan warteg', 'Close and clean up')
            : t('Temui Pak Joko', 'Visit Pak Joko')
      : missing
        ? labels[missing.key]
        : t('Warisan Kakek berlanjut!', 'The family legacy lives on!')
  const pct = Math.floor(20 * (chapter - 1 + checks.filter((v) => v.done).length / checks.length))
  return (
    '<h3>' +
    msg('journey') +
    ' · ' +
    pct +
    '%</h3><progress max="100" value="' +
    pct +
    '"></progress><p>' +
    msg('next') +
    ' · ' +
    action +
    '</p>' +
    line(
      'Tier ' + tier + ' · ' + planName(tier),
      msg('seats', current.capacity) + ' · ' + msg('display', displaySlots(tier)),
    ) +
    (next
      ? '<div class="entry"><h3>→ Tier ' +
        (tier + 1) +
        ' · ' +
        planName(tier + 1) +
        '</h3>' +
        line(t('Dana', 'Cash'), money(s.balance, next.cost)) +
        line(labels.rating, s.business.rating + ' / ' + next.rating) +
        line(t('Penjualan', 'Sales'), s.business.sales + ' / ' + next.sales) +
        line(msg('seats', next.capacity), msg('display', displaySlots(tier + 1))) +
        '<p>' +
        t(
          'Tutup, tunggu pelanggan pulang, kosongkan tangan dan cuci semua piring.',
          'Close, wait for guests to leave, empty your hands and wash all dishes.',
        ) +
        (safeSite(s) ? ' ✓' : '') +
        '</p>' +
        act('pin-builder', 'Pak Joko · Toko Bangunan ' + hours('builder')) +
        '</div>'
      : '') +
    titles
      .map((title, i) => {
        const past = i + 1 < chapter
        return (
          '<details ' +
          (i + 1 === chapter ? 'open' : '') +
          '><summary>' +
          (past ? '✓ ' : i + 1 > chapter ? '○ ' : '→ ') +
          msg('chapter', i + 1) +
          ' · ' +
          title +
          '</summary><p>' +
          notes[i] +
          '</p>' +
          storyGoals(s, i + 1)
            .map((g) =>
              line(
                labels[g.key],
                past || g.done
                  ? '✓'
                  : g.key === 'profit'
                    ? money(g.value, g.target)
                    : g.value + ' / ' + g.target,
              ),
            )
            .join('') +
          '</details>'
        )
      })
      .join('') +
    '<details><summary>' +
    t('Peralatan & resep', 'Equipment & recipes') +
    '</summary>' +
    equipment
      .map((key) =>
        line(
          gearName(key),
          s.kitchen.gear.includes(key)
            ? '✓'
            : 'Tier ' + requiredTier(key) + ' · ' + rp(upgrades[key][1]),
        ),
      )
      .join('') +
    act('book', t('Buku resep', 'Recipe book')) +
    '</details>' +
    act('pin-tools', 'Pak Hendra · Toko Peralatan ' + hours('tools'))
  )
}
