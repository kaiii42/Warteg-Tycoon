import { preferences as prefs, t } from '../core/game'

export const presets = ['potato', 'low', 'medium', 'high', 'ultra']
export const levels = {
  scale: [60, 76, 100, 100, 100],
  dpr: [1, 1.25, 1.25, 1.75, 2],
  shadows: [0, 0, 1024, 2048, 4096],
  radius: [8, 10, 13, 17, 20],
  distance: [8, 12, 20, 24, 32],
  animation: [10, 15, 24, 30, 60],
  detail: [0, 1, 2, 2, 2],
  trees: [0, 1, 2, 2, 2],
  lighting: [0, 0, 1, 1, 1],
  aa: [0, 0, 1, 1, 1],
  particles: [10, 25, 60, 100, 100],
  textures: [1, 1, 2, 4, 8],
}
export type Option = keyof typeof levels
export const options = Object.keys(levels) as Option[]
export const choices = (k: Option) => [...new Set(levels[k])]
export function automatic(shortEdge: number, coarse: boolean, cores: number, ram?: number) {
  if (cores <= 2 || (ram !== undefined && ram <= 2)) return 0
  if (coarse || shortEdge < 520 || cores <= 4 || (ram !== undefined && ram <= 4)) return 1
  return 2
}
export function quality() {
  let i = presets.indexOf(prefs.graphics)
  if (i < 0)
    i = automatic(
      Math.min(innerWidth, innerHeight),
      matchMedia('(pointer: coarse)').matches ||
        (navigator.maxTouchPoints > 0 && !matchMedia('(any-hover: hover)').matches),
      navigator.hardwareConcurrency || 4,
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    )
  const config = {} as Record<Option, number>
  for (const k of options) {
    const v = prefs.overrides?.[k]
    config[k] = choices(k).includes(v) ? v : levels[k][i]
  }
  return {
    ...config,
    preset: presets[i],
    fps: [30, 45, 60, 90, 100, 120, 144, -1].includes(prefs.fps) ? prefs.fps : i < 2 ? 30 : 60,
  }
}
export type Quality = ReturnType<typeof quality>
export function advanced() {
  const titles: Record<Option, string> = {
    scale: t('Resolusi (%)', 'Resolution (%)'),
    dpr: t('Batas rasio piksel', 'Pixel ratio cap'),
    shadows: t('Bayangan (px)', 'Shadows (px)'),
    radius: t('Jarak bayangan (m)', 'Shadow distance (m)'),
    distance: t('Detail NPC (m)', 'Full NPC detail (m)'),
    animation: t('Gerak jauh (Hz)', 'Distant poses (Hz)'),
    detail: t('Detail lingkungan', 'Environment detail'),
    trees: t('Vegetasi', 'Vegetation'),
    lighting: t('Lampu tambahan', 'Extra lighting'),
    aa: t('Anti-aliasing · mulai ulang', 'Anti-aliasing · next launch'),
    particles: t('Partikel (%)', 'Particles (%)'),
    textures: t('Filter tekstur (×)', 'Texture filtering (×)'),
  }
  const label = (k: Option, n: number) => {
    if (k === 'trees' || k === 'detail')
      return [t('Sedikit', 'Sparse'), t('Sedang', 'Medium'), t('Penuh', 'Full')][n]
    if (!n) return t('Mati', 'Off')
    if (k === 'aa' || k === 'lighting') return t('Aktif', 'On')
    return n
  }
  return (
    '<details class="options"><summary>' +
    t('Grafis lanjutan', 'Advanced graphics') +
    '</summary>' +
    options
      .map(
        (k) =>
          '<label>' +
          titles[k] +
          '<select id="opt-' +
          k +
          '"><option value="">Preset</option>' +
          choices(k)
            .map(
              (n) =>
                '<option value="' +
                n +
                '" ' +
                (prefs.overrides?.[k] === n ? 'selected' : '') +
                '>' +
                label(k, n) +
                '</option>',
            )
            .join('') +
          '</select></label>',
      )
      .join('') +
    '</details>'
  )
}
