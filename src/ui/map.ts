import { t, type State } from '../core/game'
import { weather } from '../core/day'
import { district, isOpen, shops, hours } from '../core/district'
import { destination } from '../core/guide'
import { fixtures } from '../world/layout'
import { act, line } from './kitchen'
import { name } from './text'
export function mapPanel(s: State) {
  const p = s.player
  const color = weather(s.day)
  const forecast =
    color === 'sun'
      ? t('Cerah', 'Sunny')
      : color === 'cloud'
        ? t('Berawan', 'Cloudy')
        : color === 'storm'
          ? t('Badai', 'Storm')
          : color === 'rain'
            ? t('Hujan', 'Rain')
            : t('Gerimis', 'Drizzle')
  const dest = destination(s),
    pin = s.estate.pin,
    goal = pin === 'home' ? 'till' : pin || dest
  const span = 10 + (s.estate.tier - 1) * 3
  return `<p>${t('Hari', 'Day')} ${s.day} · ${forecast} · ${dest ? '⚑ ' + name(dest) : 'Melati'}</p>
 <svg viewBox="-19 -11 38 33" role="img" aria-label="Melati" style="background:#b0d59a;border-radius:14px;font:bold 1px 'Nunito Variable';text-anchor:middle">
 <path d="M-19 6H19M-18 6V-11" stroke="#918474" fill="none" stroke-width="5.7"/>
 <path d="M-19 6H19" stroke="#fff" stroke-width=".12" stroke-dasharray="1 .8"/>
 <rect x="-5" y="-8" width="${span}" height="8" fill="#fff2c4" stroke="#104b3b" stroke-width=".25"/>
 <text x="0" y="-8.8">Warteg Jae</text>
 <path d="M1.8 0h1.7" stroke="white" stroke-width=".6"/>
 <rect x="-16" y="-8" width="10" height="8" fill="#d78752"/><text x="-11" y="-4" fill="white">${t('Kampung', 'Homes')}</text>
 ${span < 22 ? `<text x="${(span + 12) / 2}" y="-4" font-size=".74" fill="#245334">Jae +</text>` : ''}
 <text x="0" y="6.93" fill="#fff">Jl. Melati</text>
 <text x="-12.5" y="11.65">Taman</text><text x="12" y="11.65">Parkir</text>
 ${Object.entries(fixtures)
   .filter(([key, [x, z]]) => z <= 0 && x < span - 5 && !key.startsWith('door'))
   .map(
     ([, [x, z, w, d]]) =>
       `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w - 0.08}" height="${d}" rx=".15" fill="#4c936d"/>`,
   )
   .join('')}
 ${shops
   .map((id, i) => {
     const { x, color, title } = district[id]
     return `<rect x="${x - 2.4}" y="14.4" width="4.8" height="6.4" rx=".45" fill="#${color.toString(16)}"/><text x="${x}" y="16.8" fill="white">${i + 1}</text><text x="${x}" y="19" fill="white" textLength="4" lengthAdjust="spacingAndGlyphs">${id === 'market' ? 'Pasar' : title.split(' ')[1]}</text>`
   })
   .join('')}
 ${goal ? `<path d="M${p.x} ${p.z} L${fixtures[goal][0]} ${fixtures[goal][1]}" stroke="#ffdd39" stroke-width=".24" stroke-dasharray=".53 .31"/><circle cx="${fixtures[goal][0]}" cy="${fixtures[goal][1]}" r=".65" fill="#ffdc18"/>` : ''}
 <g transform="translate(${p.x} ${p.z}) rotate(${(-p.yaw * 180) / Math.PI})"><circle r=".8" fill="#fff"/><path d="M0 -1.2L.66 .6L0 .36L-.66 .6Z" fill="#e43819"/></g>
 </svg><p>${t('Pilih tujuan untuk petunjuk arah.', 'Select a walking destination.')}</p>${act('pin-home', 'Warteg Jae')} ${act('pin-', t('Hapus penanda', 'Clear marker'))}
 ${shops.map((id, i) => line(i + 1 + '. ' + name(id) + '<br><small>' + district[id].merchant + ' · ' + hours(id) + ' · ' + (isOpen(s.minutes, id) ? t('Buka', 'Open') : t('Tutup', 'Closed')) + '</small>', act('pin-' + id, '➤ ' + t('Tandai', 'Pin'), pin === id))).join('')}`
}
