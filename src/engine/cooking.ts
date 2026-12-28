import { workspace } from '../world/workspace'
import { clear, type Station } from '../world/layout'
import * as T from 'three'
import { ball, black, box, cream, cyl, gold, group, red, steel, stick, wood } from '../world/art'
import { steps, current, recipes, type Batch } from '../core/kitchen'
import { serving } from './dishes'

/** Station close-ups share the world scene. The simulation owns every cut and turn. */
export class CookingView {
  readonly root: T.Group
  blocked = false
  private pestle: T.Mesh
  private grains = new T.Group()
  private round: T.Mesh[] = []
  private egg: T.Mesh
  private shells = new T.Group()
  private oven = new T.Group()
  private key = ''
  private eye = new T.Vector3()
  private aim = new T.Vector3()
  private zoom = 0
  private tint = new T.Color()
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
    g.add(this.grains, this.shells, this.oven)
    this.egg = cyl(g, gold, 0, 0.012, 0, 0.235, 0.022, 1, 24)
    for (const side of [-1, 1]) {
      ball(this.shells, 0xf0cf95, 0.29, 0.066, side * 0.095, 0.112, 0.132, 0.117)
      box(this.oven, steel, side * 0.446, 0.144, 0, 0.04, 0.34, 0.56)
    }
    box(this.oven, black, 0, 0.145, -0.28, 0.93, 0.34, 0.035)
    box(this.oven, steel, 0, 0.31, 0, 0.93, 0.04, 0.56)
    box(this.oven, steel, 0, -0.042, 0, 0.93, 0.04, 0.56)
    const seed = ball(this.grains, cream, 0, 0, 0, 0.022, 0.011, 0.01)
    this.grains.remove(seed)
    const rice = new T.InstancedMesh(seed.geometry, this.glaze, 230)
    for (let i = 0; i < 230; i++) {
      const a = i * 2.4,
        d = 0.19 * Math.sqrt(i / 230)
      seed.position.set(
        Math.cos(a) * d,
        0.006 + 0.022 * (1 - d / 0.19) + 0.004 * Math.sin(i),
        Math.sin(a) * d,
      )
      seed.rotation.y = a * 3.7
      seed.updateMatrix()
      rice.setMatrixAt(i, seed.matrix)
    }
    this.grains.add(rice)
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
    cyl(this.wok, 0xb65c1c, 0, 0, 0, 0.304, 0.013)
    this.stream = cyl(
      g,
      new T.MeshBasicMaterial({ color: 0x7ad3ff, transparent: true, opacity: 0.64 }),
      0,
      0.308,
      -0.055,
      0.022,
      0.393,
    )
    this.pestle = stick(g, 0x414749, [0, 0, 0], [0.19, 0.34, 0], 0.051, 1.55)
    this.stirrer = stick(g, wood, [0, 0.1, 0], [0.13, 0.43, 0.07], 0.018, 1.53)
    const white = new T.MeshBasicMaterial({
      color: 0xfff9ea,
      opacity: 0.48,
      transparent: true,
      depthWrite: false,
    })
    for (let i = 0; i < 12; i++) {
      this.round.push(ball(g, this.glaze, 0, 0, 0, 0.1))
      this.morsels.push(box(g, this.glaze, 0, 0, 0, 0.152, 0.061, 0.079, 0.022))
      this.steam.push(ball(g, white, 0, 0, 0, 0.037))
    }
    g.traverse((o) => (o.castShadow = false))
  }
  update(
    c: T.PerspectiveCamera,
    b: Batch | null,
    clock: number,
    dt: number,
    tier: number,
    selected?: Station,
  ) {
    const op = b && current(b),
      g = this.root
    g.visible = !!op
    if (!op || !b) {
      this.key = ''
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
    if (baking)
      for (let i = 1; i < this.tray.children.length; i++) {
        const cookie = this.tray.children[i]
        cookie.visible = op !== 'shape' || i <= 2 * (b.hits + 1)
        cookie.scale.y =
          op === 'shape' ? 0.65 : op === 'bake' ? 0.7 + 0.3 * Math.min(1, b.elapsed / 9) : 0.7
      }
    const hasBowl = wash || (steps[op].at === 'prep' && !baking && !chop)
    const at = steps[op].at
    const station = at === 'prep' && selected?.startsWith('bench') ? selected : at
    const bake = op === 'bake'
    const w = workspace(tier, station, bake)
    g.position.set(w.x, w.base, w.z)
    g.updateWorldMatrix(true, false)
    const key = [tier, station, op, b.dish].join('/')
    if (key !== this.key) {
      this.lastHits = b.hits
      this.pulse = 0
      this.zoom = 1.09
      this.key = key
    }
    this.zoom = T.MathUtils.damp(this.zoom, 1, 9, dt)
    const d = Math.min(1.48, Math.max(1, 0.72 / c.aspect)) * this.zoom
    this.eye.set(0, w.cameraHeight * d, w.cameraDepth * d)
    this.aim.set(0, w.target, 0)
    g.localToWorld(this.eye)
    g.localToWorld(this.aim)
    // Sweep outward from the work surface, past the fixture's own collision envelope.
    this.blocked = false
    for (let i = 5; i <= 16; i++) {
      c.position.lerpVectors(this.aim, this.eye, i / 16)
      const { x, y, z } = c.position
      if (y > 3.31 || !clear(x, z, 0.07, y - 0.07, tier)) {
        c.position.lerpVectors(this.aim, this.eye, (i - 1) / 16)
        this.blocked = true
        break
      }
    }
    c.lookAt(this.aim)
    c.fov = horizontal ? 49 : Math.min(83, Math.max(52, 32 / c.aspect))
    this.tray.position.y = bake ? 0 : 0.023
    this.oven.visible = bake
    this.wok.scale.setScalar(w.radius / 0.32)
    this.stream.position.set(0, 0.287, 0)
    this.stream.scale.y = 0.299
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
    this.pestle.visible = grind
    this.pestle.position.set(
      0.085 * Math.cos(clock * 4),
      0.19 + 0.055 * this.pulse,
      0.085 * Math.sin(clock * 4),
    )
    this.cleaver.visible = chop
    this.cleaver.position.set(-0.221 + b.hits * 0.147, 0.014 + 0.135 * Math.abs(1 - 2 * this.pulse), 0)
    this.cleaver.rotation.x = 0
    this.wok.visible = fry && op !== 'heatWok'
    this.egg.visible = fry && b.dish === 'telur'
    this.egg.rotation.x = Math.PI * this.pulse
    this.egg.position.y = 0.018 + 0.247 * Math.sin(Math.PI * this.pulse)
    this.shells.visible = op === 'mix' && !b.hits
    this.grains.visible = wash || steam || op === 'toss' || op === 'finish'
    this.grains.position.y = wash ? 0.143 : steam ? 0.005 : 0.014
    this.grains.scale.setScalar(wash ? 1 : 1.37)
    this.bowl.visible = hasBowl || brew
    this.stream.visible = wash
    this.stirrer.visible =
      (hasBowl && op !== 'measure' && !wash) || op === 'toss' || op === 'finish' || op === 'scramble'
    this.stirrer.position.y = hasBowl ? 0.29 : 0.18
    this.stirrer.position.x = 0.057 + Math.cos(clock * 4) * 0.037
    this.stirrer.position.z = Math.sin(clock * 4) * 0.063
    this.liquid.color.setHex(
      wash
        ? 0x8edbe6
        : op === 'mix'
          ? gold
          : op === 'squeeze'
            ? 0xff9911
            : op === 'measure'
              ? cream
              : b.dish === 'annya'
                ? 0xe6af71
                : 0x993c12,
    )
    const raw = {
      nasi: cream,
      ayam: 0xf2a27f,
      ikan: 0x89aabb,
      telur: gold,
      tempe: 0xfad493,
      kangkung: 0x559c32,
      jeruk: 0xff8811,
      sambal: red,
      rendang: 0xac3720,
      teh: 0xbbeefa,
      annya: 0x532513,
      eilla: red,
    }
    this.glaze.color.setHex(this.grains.visible ? cream : op === 'scramble' ? gold : raw[b.dish])
    if (fry) this.glaze.color.lerp(this.tint.setHex(recipes[b.dish].color), Math.min(1, b.elapsed / 6))
    if (op === 'finish') this.glaze.color.setHex(recipes.eilla.color)
    this.morsels.forEach((block, i) => {
      const oval = this.round[i]
      block.visible = oval.visible = false
      if (
        this.grains.visible ||
        baking ||
        brew ||
        this.egg.visible ||
        ['heatWok', 'oil', 'measure', 'dough', 'mix'].includes(op)
      )
        return
      const square = b.dish === 'tempe' || op === 'pour'
      const m = square ? block : oval
      m.visible = true
      const a = i * 2.4 + (hasBowl ? clock : 0),
        r = Math.sqrt(i) * (fry ? 0.061 : 0.043)
      const slice = i % 4
      if (chop) {
        const cut = slice < b.hits
        m.position.set(
          (slice - 1.5) * 0.149 + (cut ? -0.035 : 0),
          0.031,
          (Math.floor(i / 4) - 1) * 0.096,
        )
        m.rotation.set(0, cut ? 0.19 : 0, 0)
        if (square) m.scale.setScalar(cut ? 0.8 : 0.94)
        else m.scale.set(cut ? 0.105 : 0.145, 0.062, b.dish === 'kangkung' ? 0.042 : 0.083)
      } else {
        const size = op === 'chips' ? 0.025 : hasBowl ? 0.06 : grind ? 0.07 - 0.008 * b.hits : 0.089
        m.position.set(
          Math.cos(a) * r,
          hasBowl ? 0.147 : fry ? 0.042 + 0.055 * Math.sin(Math.PI * this.pulse) : 0.044,
          Math.sin(a) * r,
        )
        if (square) m.scale.setScalar(fry ? 0.84 : 0.4)
        else m.scale.set(size, size * 0.64, size * 0.85)
        m.rotation.set(0, a, fry ? Math.PI * this.pulse : 0)
      }
    })
    this.steam.forEach((m, i) => {
      m.visible = (b.running && !bake && (fry || steam || brew)) || wash
      if (!m.visible) return
      const u = (clock * 0.83 + i * 0.319) % 1
      m.position.set(
        Math.cos(4 * i + u) * 0.14,
        wash ? 0.164 + 0.042 * u : u * 0.657 + 0.064,
        0.146 * Math.sin(i * 2.4),
      )
      m.scale.setScalar(0.037 * (wash ? 0.57 : (1 - u) * (b.temp / 74)))
    })
  }
}
