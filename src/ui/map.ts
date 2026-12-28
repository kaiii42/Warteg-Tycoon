import { t, type State } from '../core/game'
import { homes, roads } from '../world/plots'
import { plans } from '../core/district'
import { district, isOpen, shops, hours } from '../core/district'
import { destination } from '../core/guide'
import { floor } from '../world/layout'
import { act, line } from './kitchen'
import { name } from './text'
export function mapPanel(s: State) {
  const p = s.player
  const fixtures = floor(s.estate.tier),
    color = s.weather.kind
  const forecast = {
    sun: t('Cerah', 'Sunny'),
    cloud: t('Berawan', 'Cloudy'),
    overcast: t('Mendung', 'Overcast'),
    fog: t('Kabut', 'Mist'),
    storm: t('Badai', 'Storm'),
    rain: t('Hujan', 'Rain'),
    shower: t('Gerimis', 'Drizzle'),
  }[color]
  const dest = destination(s),
    pin = s.estate.pin,
    goal = pin === 'home' ? 'till' : pin || dest
  const span = plans[s.estate.tier - 1].area / 8,
    left = s.estate.tier === 1 ? -1 : -5
  return `<p>${t('Hari', 'Day')} ${s.day} · ${forecast} · ${dest ? '⚑ ' + name(dest) : 'Melati'}</p>
 <svg viewBox="-25 -26 60 48" role="img" aria-label="Melati" style="background:#b0d59a;border-radius:14px;font:bold 1px 'Nunito Variable';text-anchor:middle">
 ${roads.map((v) => `<rect x="${v.x - v.w / 2}" y="${v.z - v.d / 2}" width="${v.w}" height="${v.d}" fill="#918474"/>`).join('')}
 ${homes.map(({ bounds: v }) => `<rect x="${v.x - v.w / 2}" y="${v.z - v.d / 2}" width="${v.w}" height="${v.d}" fill="#c37649"/>`).join('')}
 <text x="6" y="-12.6" fill="#fff">Kampung Melati</text>
 <path d="M-19 6H19" stroke="#fff" stroke-width=".12" stroke-dasharray="1 .8"/>
 <rect x="${left}" y="-8" width="${span}" height="8" fill="#fff2c4" stroke="#104b3b" stroke-width=".25"/>
 <text x="0" y="-8.8">Warteg Jae</text>
 <path d="M1.8 0h1.7" stroke="white" stroke-width=".6"/>

 ${span < 34 ? `<text x="${(span + left + 29) / 2}" y="-4" font-size=".74" fill="#245334">Jae +</text>` : ''}
 <text x="0" y="6.93" fill="#fff">Jl. Melati</text>
 <text x="-12.5" y="11.65">${t('Taman', 'Park')}</text><text x="12" y="11.65">${t('Parkir', 'Parking')}</text>
 ${Object.entries(fixtures)
   .filter(([key, [x, z]]) => z <= 0 && x < span + left && !key.startsWith('door'))
   .map(
     ([, [x, z, w, d]]) =>
       `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w - 0.08}" height="${d}" rx=".15" fill="#4c936d"/>`,
   )
   .join('')}
 ${shops
   .map((id, i) => {
     const { x, color, title } = district[id]
     return `<rect x="${x - 2.4}" y="14.4" width="4.8" height="6.4" rx=".45" fill="#${color.toString(16)}"/><text x="${x}" y="16.8" fill="white">${i + 1}</text><text x="${x}" y="19" fill="white" textLength="4" lengthAdjust="spacingAndGlyphs">${t(id === 'market' ? 'Pasar' : title.split(' ')[1], { market: 'Market', tools: 'Tools', builder: 'Builder', gas: 'Gas', meat: 'Meat', fish: 'Fish', grocer: 'Grocer' }[id])}</text>`
   })
   .join('')}
 ${goal ? `<path d="M${p.x} ${p.z} L${fixtures[goal][0]} ${fixtures[goal][1]}" stroke="#ffdd39" stroke-width=".24" stroke-dasharray=".53 .31"/><circle cx="${fixtures[goal][0]}" cy="${fixtures[goal][1]}" r=".65" fill="#ffdc18"/>` : ''}
 <g transform="translate(${p.x} ${p.z}) rotate(${(-p.yaw * 180) / Math.PI})"><circle r=".8" fill="#fff"/><path d="M0 -1.2L.66 .6L0 .36L-.66 .6Z" fill="#e43819"/></g>
 </svg><p>${t('Pilih tujuan untuk petunjuk arah.', 'Select a walking destination.')}</p>${act('pin-home', 'Warteg Jae')} ${act('pin-', t('Hapus penanda', 'Clear marker'))}
 ${shops.map((id, i) => line(i + 1 + '. ' + name(id) + '<br><small>' + district[id].merchant + ' · ' + hours(id) + ' · ' + (isOpen(s.minutes, id) ? t('Buka', 'Open') : t('Tutup', 'Closed')) + '</small>', act('pin-' + id, '➤ ' + t('Tandai', 'Pin'), pin === id))).join('')}`
}
