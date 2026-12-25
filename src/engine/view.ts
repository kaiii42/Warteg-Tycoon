import * as T from 'three'
import { quality } from './quality'
import { FoodView } from './food'
import { CookingView } from './cooking'
import { Customers } from './customers'
import { Environment } from './environment'
import { batch, box, group, green, cream, cyl } from '../world/art'
import { animate, person } from '../world/rig'
import { portions } from '../core/kitchen'
import { warteg } from '../world/warteg'
import { street } from '../world/street'
import { clear, fixtures, stations, type Station, nearest, interaction } from '../world/layout'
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
  sun = new T.DirectionalLight(0xffe1aa, 2.04)
  player = person(this.scene)
  fan = group(this.scene, 0, 3.088, -3.714)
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
  private frustum = new T.Frustum()
  private clip = new T.Matrix4()
  private opening = new T.Box3(new T.Vector3(-5, -0.2, -0.1), new T.Vector3(5, 3.7, 0.2))
  private food = new FoodView(this.scene)
  private cooking = new CookingView(this.scene)
  private customers = new Customers(this.scene)
  private environment: Environment
  private clock = 0
  private cut = true
  zoom = 1
  get canvas() {
    return this.renderer.domElement
  }
  constructor() {
    const { scene, renderer, sun } = this
    scene.add(this.camera, this.highlight)
    this.highlight.visible = false
    scene.background = new T.Color(0x87d9f4)
    scene.fog = new T.FogExp2(0xfff0d3, 0.019)
    const staticWorld = group(scene)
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
    scene.add(fill)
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
    const [x, z, w, d, h] = fixtures[key]
    const table = key === 'table1' || key === 'table2'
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
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    )
    const target = this.ray.intersectObjects(this.targets, false)[0]
    if (!target) return
    const key = target.object.name as Station,
      p = s.player
    const dx = target.point.x - p.x,
      dz = target.point.z - p.z
    if (Math.hypot(dx, dz) > interaction.reach + 0.02) return
    if (nearest(p, Math.atan2(-dx, -dz)) === key) return key
  }
  draw(s: State | undefined, dt: number, speed = 0, cooking = false) {
    const { camera: c, player: a } = this
    this.clock += dt
    this.fan.rotation.y = this.clock * 3
    a.body.visible = !!s && s.camera !== 'first'
    if (!s) {
      const tall = c.aspect < 1
      const fov = tall ? 63 : Math.max(39, Math.min(54, 76 / c.aspect))
      c.fov = fov
      c.position.set(
        tall ? -3.64 : -5.28,
        2.17 + Math.sin(this.clock * 0.32) * 0.042,
        tall ? 10.8 : 12.373,
      )
      c.lookAt(tall ? -0.73 : -3.256, tall ? 2.81 : 2.476, 0)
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
          !clear(this.dest.x, this.dest.z, 0.13, this.dest.y - 0.172) ||
          this.dest.y < 0.29 ||
          (this.dest.z < 0.2 && this.dest.y > 3.344) ||
          (this.dest.z >= 0.2 && this.dest.z <= 2.27 && this.dest.y > 2.55)
        )
          break
        distance += 0.076
      }
      a.body.visible = !first && distance > 0.553
      this.dest.copy(this.focus).addScaledVector(dir, -distance)
      if (this.cut || first || c.position.distanceTo(this.focus) > distance + 0.28)
        c.position.copy(this.dest)
      else c.position.lerp(this.dest, 1 - Math.exp(-dt * 18))
      c.rotation.set(pitch, theta, 0, 'YXZ')
      c.fov = first ? prefs.fov : overhead ? 83 : 67
      this.cut = false
    }
    if (cooking) {
      a.body.visible = false
      this.cut = true
    }
    this.cooking.update(c, cooking && s ? s.kitchen.batch : null, this.clock, dt)
    c.updateProjectionMatrix()
    this.food.update(s?.kitchen, c, a, s?.business.carrying, cooking)
    this.customers.update(s, c.position, this.config)
    this.environment.update(s, dt, c.position, this.config)
    c.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.clip.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
    )
    this.street.visible = c.position.z > -0.25 || this.frustum.intersectsBox(this.opening)
    this.renderer.render(this.scene, c)
  }
}
