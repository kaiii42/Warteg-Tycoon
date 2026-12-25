import { brand } from '../brand'
const paths = {
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  run: '<circle cx="16" cy="4" r="2"/><path d="M4 10l5-4 5 2 3 4h4M13 8l-4 6 6 2-2 5M9 14l-4 5H2"/>',
  hand: '<path d="M7 12V5a1.7 1.7 0 0 1 3.4 0v6-8a1.7 1.7 0 0 1 3.4 0v8-6a1.7 1.7 0 0 1 3.4 0v7-4a1.7 1.7 0 0 1 3.4 0v6q0 8-7 8-4 0-6-3l-5-7q-1-4 4-.5z"/>',
  drop: '<path d="M12 2v13m-6-6 6 6 6-6M3 15v5h18v-5"/>',
  rotate: '<rect x="2" y="9" width="16" height="11" rx="2"/><path d="M7 5q10-6 14 4l-1-5m1 5-5-1"/>',
  play: '<path fill="currentColor" stroke-width="3" d="M6 4v16l13-8z"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M8 4.5l9 5"/>',
  audio: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3 12h18"/>',
  fullscreen: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  settings:
    '<path d="m10 2-.6 2.5-2 .9L5 4 2 9l2 1.5v3L2 15l3 5 2.4-1.4 2 .9L10 22h4l.6-2.5 2-.9L19 20l3-5-2-1.5v-3L22 9l-3-5-2.4 1.4-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.2"/>',
  controls:
    '<path d="M8 5h8q4 0 5 7l1 5q-.4 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-5q1-7 5-7Z"/><path d="M6 11h4m-2-2v4m7-1h.15M18 10h.15"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10v.1"/>',
  close: '<path d="M5 5l14 14m0-14L5 19"/>',
  pause: '<path stroke-width="5" d="M8 5v14m8-14v14"/>',
  camera: '<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
  save: '<path d="M3 3h14l4 4v14H3ZM8 3v6h8V3M7 21v-7h10v7"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  coin: '<circle cx="12" cy="12" r="9.5"/><path d="M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v2m0 8v2"/>',
  bag: '<path d="M4 8h16l2 13H2Zm4 2V7a4 4 0 1 1 8 0v3"/>',
  book: '<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15"/>',
}
export type Icon = keyof typeof paths
export const icon = (k: Icon) =>
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + paths[k] + '</svg>'
export function logo(prefix = '') {
  const [first, second] = brand.title.split(' ')
  const word = (name: string, y: number, fill: string, width: number) =>
    [
      [24, 14, '#073b30'],
      [24, 0, '#073b30'],
      [11, 5, '#073b30'],
      [0, 0, fill],
    ]
      .map(
        ([n, dy, c]) =>
          `<text x="300" y="${y + Number(dy)}" textLength="${width}" lengthAdjust="spacingAndGlyphs" fill="${c}" stroke="${c}" stroke-width="${n}">${name}</text>`,
      )
      .join('')
  return `<svg class="logo" viewBox="0 0 600 455" role="img" aria-label="${brand.title} · ${brand.tagline}">
 <defs>
 <linearGradient id="${prefix}yolk" x2="0" y2="1"><stop stop-color="#ffe568"/><stop offset=".54" stop-color="#ffce2d"/><stop offset="1" stop-color="#ff9b0e"/></linearGradient>
 <linearGradient id="${prefix}rice" x2="0" y2="1"><stop stop-color="#fffff6"/><stop offset="1" stop-color="#fff0c9"/></linearGradient>
 <path id="${prefix}banner" d="M105 426 Q300 400 495 426"/>
 </defs>
 <g transform="rotate(-4 300 250)">
 <g fill="#fffbd7">
 <path d="M281 54Q254 43 278 12Q268 32 281 40Q289 45 281 54M303 44Q277 28 311 0Q300 17 308 26Q314 35 303 44M328 52Q311 39 337 17Q329 32 333 39Z"/>
 <path d="M154 89l9 20 19 6-19 8-8 19-7-19-18-7 18-7ZM450 90l6 13 14 5-14 5-6 14-5-14-14-5 14-5Z"/>
 </g>
 <path fill="#ffcf31" d="M185 101l-43-32 10-9 41 34ZM205 84l-24-42 13-4 17 42ZM409 93l35-40 11 9-40 37ZM389 74l11-39 14 4-20 41Z"/>
 <image href="./bowl.svg" x="181" y="32" width="238" height="148"/>
 <g text-anchor="middle" stroke-linejoin="round" font-family="Lilita One" font-size="156" letter-spacing="-3">
 ${word(first, 257, 'url(#' + prefix + 'rice)', 548)}
 ${word(second, 372, 'url(#' + prefix + 'yolk)', 514)}
 </g>
 <path d="M108 395L39 403 63 423 52 454 139 441 145 408M492 395L561 403 537 423 548 454 461 441 455 408" fill="#b52c1a" stroke="#083f31" stroke-width="7" stroke-linejoin="round"/>
 <path d="M92 384Q300 355 508 384L505 440Q300 411 95 440Z" fill="#ed4826" stroke="#083f31" stroke-width="8" stroke-linejoin="round"/>
 <text font-family="Lilita One" font-size="32" letter-spacing=".4" text-anchor="middle" fill="#fff8d8"><textPath href="#${prefix}banner" startOffset="50%">${brand.tagline}</textPath></text>
 </g></svg>`
}
