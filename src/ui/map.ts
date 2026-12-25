import { t, type State } from '../core/game'
import { marketOpen, weather } from '../core/day'
import { fixtures, stations } from '../world/layout'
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
  return `<p>${t('Hari', 'Day')} ${s.day} · ${forecast}</p><svg viewBox="-11.5 -9.5 21 19" style="background:#c6dbab;border-radius:18px;font:bold .46px 'Nunito Variable';text-anchor:middle">
 <rect x="-11.5" y="3.2" width="21" height="6" fill="#9f9888"/>
 <path d="M-11.5 6.25H10" stroke="white" stroke-width=".09" stroke-dasharray=".8 .7"/>
 <path d="M1.7 0H-5V-8H5V0H3.5" fill="#fff2c4" stroke="#104b3b" stroke-width=".2"/>
 <path d="M2.6 -.6V4.5H-8V1.8" fill="none" stroke="#ffde46" stroke-width=".22" stroke-dasharray=".36 .24"/>
 <text x="0" y="-8.48">WARTEG MELATI</text>
 ${stations
   .map((k) => {
     const [x, z, w, d] = fixtures[k]
     return `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w - 0.03}" height="${d}" fill="#40865a" rx=".16"/><text x="${x}" y="${z + 0.13}" fill="#fffbd8" textLength="${Math.min(w * 0.92, name(k).length * 0.24)}" lengthAdjust="spacingAndGlyphs" transform="rotate(${k === 'market' ? -90 : 0} ${x} ${z})">${k === 'market' ? 'PASAR' : name(k)}</text>`
   })
   .join('')}
 <text x="-9.37" y="-1.13">PASAR MELATI</text>
 <g transform="translate(${p.x} ${p.z}) rotate(${(-p.yaw * 180) / Math.PI})"><circle r=".51" fill="#fff"/><path d="M0 -.85L.42 .36L0 .2L-.42 .36Z" fill="#e43819"/></g>
 </svg>
 <p>Pasar Melati · 06.00–19.00 · ${marketOpen(s) ? t('Buka', 'Open') : t('Tutup', 'Closed')}</p>
 <p>${t('Keluar lewat pintu di samping kasir, lalu belok kanan melewati motor.', 'Exit beside the till, then turn right past the scooter.')}</p>`
}
