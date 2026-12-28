import { Residents } from './residents'
import * as T from 'three'
import { quality } from './quality'
import { FoodView } from './food'
import { CookingView } from './cooking'
import { Customers } from './customers'
import { Environment } from './environment'
import { batch, box, group, green, cream, cyl, label } from '../world/art'
import { animate, person } from '../world/rig'
import { portions } from '../core/kitchen'
import { warteg } from '../world/warteg'
import { Commerce } from '../world/commerce'
import { threshold, layouts, nearby } from '../world/layout'
import { Crowd, actor, turn } from './crowd'
import { intensity } from '../core/weather'
import { neighbors, schedule, simulationDistance } from '../core/neighbors'
import { street } from '../world/street'
import { trading } from '../core/day'
import {
  clear,
  floor,
  fixtures,
  stationTier,
  stations,
  type Station,
  nearest,
  interaction,
} from '../world/layout'
import { preferences as prefs, type State } from '../core/game'
export class View {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(53, 1, 0.034, 90)
  config = quality()
  renderer = new T.WebGLRenderer({
    antialias: !!this.config.aa,
    powerPreference: this.config.fps === 30 ? 'low-power' : 'high-performance',
  })
  private detail = { near: new T.Group(), far: new T.Group(), trim: new T.Group(), fine: new T.Group() }
  private direction = new T.Vector3()
  private textures = new Set<T.Texture>()
  private streetLight = new T.PointLight(0xffcf7f, 0, 11, 1.55)
  sun = new T.DirectionalLight(0xffe1aa, 2.04)
  player = person(this.scene)
  fan = group(this.scene, 0, 3.088, -3.714)
  private pointer = new T.Vector2()
  private ray = new T.Raycaster()
  private highlight = new T.LineSegments(
    new T.EdgesGeometry(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    new T.LineBasicMaterial({ color: 0xffec83, transparent: true, opacity: 0.78 }),
  )
  private currentTarget?: Station
  private targets: T.Mesh[] = []
  private dest = new T.Vector3()
  private focus = new T.Vector3()
  private street = group(this.scene)
  private building = group(this.scene)
  private openSign = label(this.scene, 4.23, 2.09, 0.25, 1.12, 0.34, 'BUKA', '#176346', '#ffefc2')
  private shutSign = label(this.scene, 4.23, 2.09, 0.25, 1.12, 0.34, 'TUTUP', '#922e22', '#ffefc2')
  get bounds() {
    return this.frustum
  }
  get currentTier() {
    return this.tier
  }
  get rainCount() {
    return this.environment.count
  }
  private tier = 1
  private signature = '1:'
  commerce = new Commerce(this.scene)
  crowd = new Crowd(this.scene)
  residents = new Residents(this.scene)
  private locals = neighbors.map((n) => ({
    actor: actor(this.scene, n.look),
    last: -1,
    from: undefined as ReturnType<typeof schedule>,
    to: undefined as ReturnType<typeof schedule>,
    next: -1,
  }))
  pedestrians = 0
  extras?: (view: View, dt: number) => void
  metrics = { animationMs: 0, weatherMs: 0, submitMs: 0, simulated: 0 }
  scale = 1
  private seconds = 0
  private samples = 0
  private cpuSeconds = 0
  private recoverAt = 0
  private storyTime = 0
  private remodel(s?: State) {
    const tier = s?.estate.tier ?? 1,
      kit = s?.kitchen.gear ?? [],
      sig = tier + ':' + kit.join()
    if (this.signature === sig) return
    this.signature = sig
    this.building.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose()
      if (o instanceof T.Mesh && o.material.map && o.material.map.image.width !== 128) {
        this.textures.delete(o.material.map)
        o.material.map.dispose()
        o.material.dispose()
      }
    })
    this.building.clear()
    warteg(this.building, tier, kit)
    batch(this.building)
    this.tier = tier
    for (const sign of [this.openSign, this.shutSign]) {
      sign.position.set(tier === 1 ? 4.23 : 1.236, tier === 1 ? 2.09 : 1.87, 0.25)
      sign.scale.x = tier === 1 ? 1.12 : 0.761
      sign.rotation.z = tier === 1 ? 0 : 0.079
    }
    this.currentTarget = undefined
    this.highlight.visible = false
    for (const m of this.targets) {
      const [x, z, w, d, h] = floor(tier)[m.name as Station],
        height = Math.max(1.59, h + 0.22)
      m.position.set(x, height / 2, z)
      m.scale.set(w, height, d)
    }
    this.sun.shadow.needsUpdate = true
  }
  private adapt(dt: number) {
    const q = this.config
    if (!prefs.dynamic || dt <= 0 || dt >= 0.23) return
    this.cpuSeconds += this.metrics.submitMs / 1000
    this.seconds += dt
    this.samples++
    if (this.seconds < 2) return
    const ratio = this.samples / (this.seconds * (q.fps > 0 ? q.fps : 60))
    const limited = this.cpuSeconds > this.seconds * 0.68
    this.cpuSeconds = this.seconds = this.samples = 0
    const scale = Math.min(
      1,
      Math.max(
        0.7,
        this.scale +
          (ratio < 0.85 && !limited ? -0.05 : ratio > 0.982 && this.clock >= this.recoverAt ? 0.025 : 0),
      ),
    )
    if (scale !== this.scale) {
      if (scale < this.scale) this.recoverAt = this.clock + 8
      this.scale = scale
      this.renderer.setPixelRatio(((Math.min(devicePixelRatio, q.dpr) * q.scale) / 100) * scale)
    }
  }
  private frustum = new T.Frustum()
  private clip = new T.Matrix4()
  private food = new FoodView(this.scene)
  readonly cooking = new CookingView(this.scene)
  private customers = new Customers(this.scene)
  private environment: Environment
  private clock = 0
  private followDistance = 0
  cameraBlocked = false
  private cut = true
  zoom = 1
  get customersVisible() {
    return this.customers.visible
  }
  get canvas() {
    return this.renderer.domElement
  }
  constructor() {
    const { scene, renderer, sun } = this
    scene.add(this.camera, this.highlight)
    this.highlight.visible = false
    scene.background = new T.Color(0x87d9f4)
    scene.fog = new T.FogExp2(0xfff0d3, 0.019)
    const staticWorld = this.building
    street(this.street, this.detail)
    batch(this.street)
    for (const layer of Object.values(this.detail)) {
      batch(layer)
      this.street.add(layer)
    }
    warteg(staticWorld)
    batch(staticWorld)
    const ambient = new T.HemisphereLight(0xfff6e5, 0xffe2cf, 1.64)
    scene.add(sun, ambient)
    this.environment = new Environment(scene, sun, ambient)
    sun.position.set(8, 13, 8.8)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { near: 0.5, far: 42, left: -13, right: 13, top: 13, bottom: -13 })
    sun.shadow.bias = -0.00025
    sun.shadow.normalBias = 0.027
    sun.shadow.radius = 3
    sun.shadow.autoUpdate = false
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const fill = new T.PointLight(0xffe3aa, 11.4, 8, 1.5)
    fill.position.set(0, 2.79, -4.43)
    this.streetLight.position.set(7.43, 4.45, 2.3)
    scene.add(fill, this.streetLight)
    for (let i = 0; i < 3; i++)
      box(this.fan, green, 0, 0, 0, 1.828, 0.031, 0.134).rotation.y = (i * Math.PI) / 3
    cyl(this.fan, cream, 0, 0.197, 0, 0.092, 0.467)
    cyl(this.fan, cream, 0, 0, 0, 0.215, 0.143)
    this.player.body.traverse((m) => (m.castShadow = false))
    this.fan.traverse((m) => (m.castShadow = false))
    const mask = new T.MeshBasicMaterial({ visible: false })
    for (const key of stations) {
      const [x, z, w, d, h] = fixtures[key]
      const height = Math.max(1.59, h + 0.22)
      const target = box(scene, mask, x, height / 2, z, w, height, d)
      target.name = key
      this.targets.push(target)
    }
    scene.traverse((o) => {
      if (o instanceof T.Mesh && o.material.map) this.textures.add(o.material.map)
    })
    this.configure()
  }
  configure() {
    const q = (this.config = quality())
    this.streetLight.visible = !!q.lighting
    this.scale = 1
    this.seconds = this.samples = this.cpuSeconds = this.recoverAt = 0
    this.renderer.setPixelRatio((Math.min(devicePixelRatio, q.dpr) * q.scale) / 100)
    this.renderer.shadowMap.enabled = !!q.shadows
    const shadow = this.sun.shadow
    shadow.mapSize.setScalar(q.shadows || 512)
    Object.assign(shadow.camera, { left: -q.radius, right: q.radius, top: q.radius, bottom: -q.radius })
    shadow.camera.updateProjectionMatrix()
    shadow.map?.dispose()
    shadow.map = null
    shadow.needsUpdate = true
    this.detail.near.visible = q.trees > 0
    this.detail.far.visible = q.trees > 1
    this.detail.trim.visible = q.detail > 0
    this.detail.fine.visible = q.detail > 1
    for (const map of this.textures) {
      const filter = Math.min(q.textures, this.renderer.capabilities.getMaxAnisotropy())
      if (map.anisotropy !== filter) {
        map.anisotropy = filter
        map.needsUpdate = true
      }
    }
    this.resize()
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.renderer.setSize(innerWidth, innerHeight)
    this.camera.updateProjectionMatrix()
    this.cut = true
  }
  mark(key?: Station) {
    if (this.currentTarget === key) return
    this.currentTarget = key
    this.highlight.visible = !!key
    if (!key) return
    const [x, z, w, d, h] = floor(this.tier)[key]
    const table = key.startsWith('table')
    const level = table
      ? 0.903
      : key === 'display'
        ? 1.021
        : key === 'market'
          ? 1.22
          : Math.min(h, 0.965)
    this.highlight.position.set(x, level, z)
    this.highlight.scale.set(table ? 1.399 : w + 0.018, 1, table ? 1.115 : d + 0.018)
  }
  aimed(s: State, x = innerWidth / 2, y = innerHeight / 2): Station | undefined {
    this.ray.setFromCamera(
      this.pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    )
    const keys = nearby(s.player)
    const target = this.ray.intersectObjects(
      this.targets.filter(
        (m) => keys.includes(m.name as Station) && stationTier(m.name as Station) <= s.estate.tier,
      ),
      false,
    )[0]
    if (!target) return
    const key = target.object.name as Station,
      p = s.player
    const dx = target.point.x - p.x,
      dz = target.point.z - p.z
    if (Math.hypot(dx, dz) > interaction.reach + 0.02) return
    if (nearest(p, Math.atan2(-dx, -dz), -0.14, interaction.reach, s.estate.tier) === key) return key
  }
  draw(
    s: State | undefined,
    dt: number,
    speed = 0,
    cooking = false,
    story = false,
    offset = 0,
    station?: Station,
  ) {
    const frameStart = performance.now()
    this.cameraBlocked = false
    this.remodel(s)
    this.openSign.visible = !s || trading(s)
    this.shutSign.visible = !this.openSign.visible
    if (s && !story) this.adapt(dt)
    this.storyTime = story ? this.storyTime + dt : 0
    const { camera: c, player: a } = this
    this.clock += dt
    this.fan.position.x = this.tier === 1 ? 1.99 : 0
    this.fan.rotation.y = this.clock * 3
    a.body.visible = !!s && s.camera !== 'first'
    if (!s) {
      const tall = c.aspect < 1
      const fov = tall ? 63 : Math.max(39, Math.min(54, 76 / c.aspect))
      c.fov = fov
      c.position.set(tall ? 0.5 : -1.3, 2.17 + Math.sin(this.clock * 0.32) * 0.042, tall ? 10.8 : 12.373)
      c.lookAt(tall ? 1.65 : 0.22, tall ? 2.81 : 2.476, 0)
      this.cut = true
    } else {
      const p = s.player,
        m = s.camera
      a.body.position.set(p.x, 0, p.z)
      a.body.rotation.y = p.heading
      animate(a, this.clock, {
        stride: Math.min(1.27, speed * 0.32),
        carry: s.business.carrying || !!s.kitchen.batch || !!portions(s.kitchen.plate),
      })
      const first = m === 'first',
        overhead = m === 'top'
      const theta = p.yaw,
        pitch = first ? p.pitch : overhead ? -1.404 : Math.max(-1.22, Math.min(0.19, p.pitch - 0.216))
      const dir = this.direction.set(
        -Math.sin(theta) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(theta) * Math.cos(pitch),
      )
      this.focus.set(p.x, first ? 1.567 : 1.242, p.z)
      const range = first
        ? 0
        : (m === 'close' ? 1.979 : m === 'wide' ? 3.797 : overhead ? 6.8 : 4.748) * this.zoom
      let distance = 0
      while (distance + 0.076 < range) {
        this.dest.copy(this.focus).addScaledVector(dir, -(distance + 0.076))
        if (
          Math.abs(this.dest.z - threshold) < 0.27 ||
          !clear(this.dest.x, this.dest.z, 0.19, this.dest.y - 0.2, s.estate.tier, s.minutes) ||
          (this.dest.z >= 13.05 && this.dest.y > 2.36) ||
          this.dest.y < 0.29 ||
          (this.dest.z < 0.2 && this.dest.y > 3.344) ||
          (this.dest.z >= 0.2 && this.dest.z <= 2.27 && this.dest.y > 2.55)
        )
          break
        distance += 0.076
      }
      // Dampen extension along the tested ray. Lateral interpolation can cut through corners.
      distance = this.crowd.cameraLimit(this.focus, dir, distance)
      this.cameraBlocked = distance + 0.076 < range
      this.followDistance = this.cut
        ? distance
        : Math.min(distance, T.MathUtils.damp(this.followDistance, distance, 13, dt))
      a.body.visible = !first && this.followDistance > 0.63
      c.position.copy(this.focus).addScaledVector(dir, -this.followDistance)
      c.rotation.set(pitch, theta, 0, 'YXZ')
      c.fov = first ? prefs.fov : overhead ? 83 : 67
      this.cut = false
    }
    if (story && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const n = this.storyTime
      c.fov = 62
      if (n < 6) {
        c.position.set(2.25 - n * 0.57, 2.85 - n * 0.11, 10.67 - n * 0.47)
        c.lookAt(1.6, 2.17, 0)
        a.body.visible = true
        a.body.position.set(2.52, 0, 5 - Math.min(4, n * 0.9))
        a.body.rotation.y = Math.PI
        animate(a, n, { stride: n < 4.45 ? 0.7 : 0 })
      } else {
        a.body.visible = false
        c.position.set(2.67, 1.78, -0.74 - Math.min(n - 6, 6) * 0.26)
        c.lookAt(3.85 - Math.min(6, n - 6) * 0.88, 1.39, -5.41)
      }
    }
    if (cooking) {
      a.body.visible = false
      this.cut = true
    }
    this.cooking.update(c, cooking && s ? s.kitchen.batch : null, this.clock, dt, this.tier, station)
    if (cooking) this.cameraBlocked = this.cooking.blocked
    c.updateProjectionMatrix()
    this.food.update(s?.kitchen, c, a, s?.business.carrying, cooking)
    const weatherStart = performance.now()
    this.environment.update(s, dt, c.position, this.config)
    this.streetLight.intensity = 16 * this.environment.darkness
    this.metrics.weatherMs = performance.now() - weatherStart
    c.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.clip.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
    )
    const eye = c.position
    this.street.visible = this.building.visible = !s || s.player.z < threshold
    this.commerce.update(
      eye,
      s?.player ?? eye,
      s?.minutes ?? 480,
      this.frustum,
      dt,
      this.config.distance,
    )
    const animationStart = performance.now()
    this.crowd.begin()
    this.customers.update(
      s,
      eye,
      this.config,
      this.crowd,
      this.frustum,
      offset,
      s && s.timeScale > 0 ? dt : 0,
    )
    this.pedestrians = 0
    const minute = s ? s.minutes + s.timeScale * offset : 0,
      wet = s ? intensity(s.weather, 1) : 0
    this.metrics.simulated = s?.business.queue.length ?? 0
    for (const [i, v] of this.locals.entries()) {
      const a = v.actor,
        rig = a.rig,
        body = rig.body
      const rate = body.position.distanceToSquared(eye) > simulationDistance ** 2 ? 0.34 : 0.065
      if (minute >= v.next || minute < v.last || (!v.from && minute === 0)) {
        v.last = minute
        v.next = minute + rate + i * 0.003
        v.from = schedule(i, minute, wet)
        v.to = schedule(i, v.next, wet)
      }
      const p = v.from
      if (!p) {
        body.visible = false
        continue
      }
      this.metrics.simulated++
      const target = v.to ?? p,
        t = (minute - v.last) / (v.next - v.last)
      body.position.set(p.x + (target.x - p.x) * t, 0, p.z + (target.z - p.z) * t)
      if (!this.crowd.visible(a, eye, this.frustum, this.config.distance)) continue
      this.pedestrians++
      turn(rig, p.yaw, dt)
      const distance = p.travel + (target.travel - p.travel) * t
      animate(rig, this.clock + i, {
        sampleHz: a.lod ? this.config.animation : 0,
        stride: Math.min(1, p.speed),
        travel: distance,
        waiting: p.speed < 0.25,
      })
      this.crowd.submit(a)
    }
    const locals = this.residents.update(
      s?.day ?? 1,
      minute,
      wet,
      dt,
      this.clock,
      this.crowd,
      eye,
      this.frustum,
      this.config,
      layouts[this.tier - 1],
    )
    this.pedestrians += locals.visible
    this.metrics.simulated += locals.active
    if (import.meta.env.DEV && s?.slot === 'dev') this.extras?.(this, dt)
    this.crowd.finish()
    this.metrics.animationMs = performance.now() - animationStart
    this.renderer.render(this.scene, c)
    this.metrics.submitMs = performance.now() - frameStart
  }
}
