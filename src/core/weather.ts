// Cover, rain, wind, mist and relative chance at the next forecast.
export const climates = {
  sun: [0, 0, 0.09, 0, 30],
  cloud: [0.39, 0, 0.19, 0, 23],
  overcast: [0.85, 0, 0.35, 0.08, 12],
  shower: [0.68, 0.34, 0.24, 0.12, 14],
  rain: [0.95, 0.79, 0.55, 0.33, 10],
  storm: [1, 1, 0.97, 0.49, 5],
  fog: [0.54, 0, 0.03, 1, 6],
} as const
export type Sky = keyof typeof climates
export const skies = Object.keys(climates) as Sky[]
export function climate(kind: Sky = 'sun') {
  return { kind, from: kind, progress: 1, left: 160, rate: 1, rain: -1, wind: -1 }
}
export type Weather = ReturnType<typeof climate>
export function forecast(day: number, period = 0): Sky {
  let draw = (day * 43 + period * 71 + day * period * 11 + 63) % 100
  for (const k of skies) {
    draw -= climates[k][4]
    if (draw < 0) return k
  }
  return 'cloud'
}
export function changeWeather(w: Weather, next: Sky) {
  w.from = w.kind
  w.kind = next
  w.progress = 0
  w.left = 185
}
export function advanceWeather(w: Weather, day: number, minute: number, delta: number) {
  if (!w.rate) return
  w.left -= delta
  w.progress = Math.min(1, w.progress + (delta * w.rate) / 25)
  if (w.left <= 0 && w.progress >= 1) changeWeather(w, forecast(day, 1 + Math.floor(minute / 180)))
}
export function intensity(w: Weather, i: 0 | 1 | 2 | 3) {
  if (i === 1 && w.rain >= 0) return w.rain
  if (i === 2 && w.wind >= 0) return w.wind
  const a = w.progress * w.progress * (3 - 2 * w.progress)
  return climates[w.from][i] * (1 - a) + climates[w.kind][i] * a
}
export function validWeather(w: Weather, dev: boolean) {
  return (
    !!w &&
    skies.includes(w.kind) &&
    skies.includes(w.from) &&
    [w.progress, w.rate, w.left, w.rain, w.wind].every(Number.isFinite) &&
    w.progress >= 0 &&
    w.progress <= 1 &&
    w.left >= -400 &&
    w.left <= 240 &&
    (dev
      ? w.rate >= 0 && w.rate <= 10 && [w.wind, w.rain].every((n) => n === -1 || (n >= 0 && n <= 1))
      : w.wind === -1 && w.rain === -1 && w.rate === 1)
  )
}
