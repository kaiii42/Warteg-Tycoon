import * as T from 'three'
import { ball, black, box, cream, cyl, gold, group, red, steel, stick, wood } from '../world/art'
import { steps, current, recipes, type Batch } from '../core/kitchen'
import { serving } from './dishes'

/** Station close-ups share the world scene. The simulation owns every cut and turn. */
export class CookingView {
  private root: T.Group
  private cleaver: T.Group
  private bowl: T.Group
  private wok: T.Group
  private tray = new T.Group()
  private morsels: T.Mesh[] = []
  private steam: T.Mesh[] = []
  private stream: T.Mesh
  private stirrer: T.Mesh
  private lastHits = 0
  private pulse = 0
  private glaze = new T.MeshLambertMaterial()
  private liquid = new T.MeshLambertMaterial()
  constructor(scene: T.Scene) {
    this.root = group(scene)
    const g = this.root
    this.cleaver = group(g)
    box(this.cleaver, steel, 0, 0.086, -0.036, 0.019, 0.169, 0.333, 0.006)
    box(this.cleaver, cream, 0, 0.023, -0.036, 0.022, 0.024, 0.327)
    box(this.cleaver, black, 0, 0.137, 0.242, 0.058, 0.057, 0.263, 0.022)
    for (let i = 0; i < 3; i++) ball(this.cleaver, steel, -0.029, 0.14, 0.164 + i * 0.08, 0.014)
    this.bowl = group(g)
    cyl(this.bowl, cream, 0, 0.065, 0, 0.228, 0.13, 0.61)
    cyl(this.bowl, this.liquid, 0, 0.135, 0, 0.218, 0.013)
    this.wok = group(g)
    g.add(this.tray)
    box(this.tray, steel, 0, 0, 0, 0.69, 0.046, 0.49)
    for (let i = 0; i < 6; i++) {
      const m = serving('annya')
      m.position.set(((i % 3) - 1) * 0.209, 0.023, i < 3 ? -0.11 : 0.11)
      this.tray.add(m)
    }
    cyl(this.wok, 0xb65c1c, 0, 0, 0, 0.349, 0.013)
    this.stream = cyl(
      g,
      new T.MeshBasicMaterial({ color: 0x7ad3ff, transparent: true, opacity: 0.64 }),
      0,
      0.308,
      -0.055,
      0.022,
      0.393,
    )
    this.stirrer = stick(g, wood, [0, 0.1, 0], [0.13, 0.43, 0.07], 0.018, 1.53)
    const white = new T.MeshBasicMaterial({
      color: 0xfff9ea,
      opacity: 0.48,
      transparent: true,
      depthWrite: false,
    })
    for (let i = 0; i < 12; i++) {
      this.morsels.push(box(g, this.glaze, 0, 0, 0, 0.152, 0.061, 0.079, 0.022))
      this.steam.push(ball(g, white, 0, 0, 0, 0.037))
    }
    g.traverse((o) => (o.castShadow = false))
  }
  update(c: T.PerspectiveCamera, b: Batch | null, clock: number, dt: number) {
    const op = b && current(b),
      g = this.root
    g.visible = !!op
    if (!op || !b) {
      if (c.view?.enabled) c.clearViewOffset()
      return
    }
    const horizontal = c.aspect > 1.2
    const chop = op === 'chop',
      baking = ['tray', 'bake', 'shape'].includes(op),
      fry = steps[op].at === 'stove' && !baking && op !== 'brew',
      steam = op === 'steam',
      wash = op === 'wash',
      grind = op === 'grind',
      brew = op === 'brew'
    this.tray.visible = baking
    const hasBowl = wash || (steps[op].at === 'prep' && !baking && !chop)
    const [x, y, z] = wash
      ? [-3.88, 1.045, -7.34]
      : steam
        ? [0.014, 1.614, -7.32]
        : fry || op === 'bake'
          ? [1.627, 1.423, -7.33]
          : brew
            ? [2.457, 1.688, -7.322]
            : grind
              ? [-2.77, 1.15, -3.66]
              : [-1.962, 1.056, -7.311]
    g.position.set(x, y, z)
    c.fov = 49
    const d = (horizontal ? 1 : Math.max(1.28, 0.98 / c.aspect)) * (hasBowl ? 0.793 : 1)
    c.position.set(x - (chop ? 0.58 : 0.245) * d, y + 0.876 * d, z + 0.772 * d)
    c.lookAt(x, y + 0.087, z)
    c.setViewOffset(
      innerWidth,
      innerHeight,
      horizontal ? Math.min(260, innerWidth * 0.219) : 0,
      horizontal ? 0 : innerHeight * 0.185,
      innerWidth,
      innerHeight,
    )
    if (b.hits !== this.lastHits) {
      this.pulse = 1
      this.lastHits = b.hits
    }
    this.pulse = Math.max(0, this.pulse - dt * 3.3)
    this.cleaver.visible = chop
    this.cleaver.position.set(-0.221 + b.hits * 0.147, 0.014 + 0.135 * Math.abs(1 - 2 * this.pulse), 0)
    this.cleaver.rotation.x = -0.129
    this.wok.visible = fry
    this.bowl.visible = hasBowl
    this.stream.visible = wash
    this.stirrer.visible = (hasBowl && !wash) || op === 'toss'
    this.stirrer.position.x = 0.057 + Math.cos(clock * 4) * 0.037
    this.stirrer.position.z = Math.sin(clock * 4) * 0.063
    this.liquid.color.setHex(wash ? 0x8edbe6 : op === 'mix' ? gold : 0xb6581a)
    this.glaze.color.setHex(
      wash
        ? cream
        : op === 'pour'
          ? 0xc9eeff
          : op === 'mix'
            ? 0xffda36
            : grind
              ? red
              : b.dish === 'ayam'
                ? 0xf2a27f
                : 0xedc16b,
    )
    if (fry)
      this.glaze.color
        .lerp(new T.Color(recipes[b.dish].color), Math.min(1, b.elapsed / 6))
        .lerp(new T.Color(0x452a19), Math.min(1, Math.max(0, (b.elapsed - 7) / 3)))
    this.morsels.forEach((m, i) => {
      m.visible = !steam && !brew && !baking
      if (!m.visible) return
      const a = i * 2.4 + (hasBowl ? clock : 0),
        r = Math.sqrt(i) * 0.047
      if (chop) {
        const slice = i % 4
        m.position.set(
          (slice - 1.5) * 0.149 + (slice < b.hits ? -0.05 : 0),
          0.039,
          (Math.floor(i / 4) - 1) * 0.081,
        )
        m.scale.setScalar(slice < b.hits ? 0.884 : 1)
        m.rotation.set(0, slice < b.hits ? 0.12 : 0, 0)
      } else {
        const factor = fry ? 1.62 : 1
        m.position.set(
          Math.cos(a) * r * factor,
          hasBowl ? 0.147 : fry ? 0.047 + 0.008 * Math.sin(clock * 7 + i) : 0.032,
          Math.sin(a) * r * factor,
        )
        m.scale.setScalar(fry ? 1.161 : grind ? 0.72 - b.hits * 0.069 : 0.451)
        m.rotation.set(0, a, b.hits && fry ? Math.PI * this.pulse : 0)
      }
    })
    this.steam.forEach((m, i) => {
      m.visible = b.running || wash
      if (!m.visible) return
      const u = (clock * 0.83 + i * 0.319) % 1
      m.position.set(
        Math.cos(4 * i + u) * 0.198,
        wash ? 0.164 + 0.042 * u : u * 0.657 + 0.064,
        0.146 * Math.sin(i * 2.4),
      )
      m.scale.setScalar(0.037 * (wash ? 0.57 : (1 - u) * (b.temp / 74)))
    })
  }
}
