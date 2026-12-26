import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
type Obj = T.Object3D
export const cream = 0xffedc0,
  red = 0xe9432c,
  gold = 0xffbf27,
  green = 0x168156,
  mint = 0x76cf8d,
  dark = 0x094239,
  wood = 0xae5b30,
  steel = 0xb8c9cb,
  black = 0x252c33
export const luminous = new T.MeshBasicMaterial({ color: 0x649c98 })
export const asphalt = new T.MeshPhongMaterial({ color: 0x82786b, shininess: 4 })
const geometries = new Map<string, T.BufferGeometry>()
const colors = new Map<number, T.Material>()
export const surface = new T.MeshLambertMaterial()
export function tint(c: number) {
  if (!colors.has(c)) colors.set(c, new T.MeshLambertMaterial({ color: c }))
  return colors.get(c)!
}
function geo(k: string, fn: () => T.BufferGeometry) {
  if (!geometries.has(k)) geometries.set(k, fn())
  return geometries.get(k)!
}
export function group(p: Obj, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
type Paint = number | T.Material
function shape(
  p: Obj,
  geometry: T.BufferGeometry,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const m = new T.Mesh(geometry, typeof c === 'number' ? tint(c) : c)
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  m.castShadow = typeof c === 'number'
  m.receiveShadow = true
  p.add(m)
  return m
}
export function box(
  p: Obj,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return r
    ? shape(
        p,
        geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)),
        c,
        x,
        y,
        z,
        1,
        1,
        1,
      )
    : shape(
        p,
        geo('box', () => new T.BoxGeometry()),
        c,
        x,
        y,
        z,
        w,
        h,
        d,
      )
}
export function foliage(p: Obj, c: number, x: number, y: number, z: number, w: number, h = w, d = w) {
  return shape(
    p,
    geo('leaf', () => new T.IcosahedronGeometry(0.55)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
}
export function ball(p: Obj, c: Paint, x: number, y: number, z: number, w: number, h = w, d = w) {
  return shape(
    p,
    geo('ball', () => new T.SphereGeometry(0.5, 10, 7)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
}
export function cyl(
  p: Obj,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = 1,
  n = 16,
) {
  return shape(
    p,
    geo('c' + b + '-' + n, () => new T.CylinderGeometry(1, b, 1, n)),
    c,
    x,
    y,
    z,
    r,
    h,
    r,
  )
}
export function stick(p: Obj, c: Paint, a: number[], b: number[], r = 0.04, end = 1) {
  const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const m = cyl(p, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, v.length(), end, 8)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return m
}
export function board(
  p: Obj,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, W: number, H: number) => void,
  res = 512,
) {
  const canvas = document.createElement('canvas')
  canvas.width = res
  canvas.height = Math.round((res * h) / w)
  draw(canvas.getContext('2d')!, canvas.width, canvas.height)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const m = shape(
    p,
    geo('plane', () => new T.PlaneGeometry()),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    x,
    y,
    z,
    w,
    h,
    1,
  )
  return m
}
export function label(
  p: Obj,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  txt: string,
  bg: string,
  fg: string,
) {
  return board(p, x, y, z, w, h, (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = fg
    c.font = '' + H * 0.82 + 'px "Lilita One"'
    c.fillText(txt, W * 0.5, H * 0.54, W * 0.91)
  })
}
let seed = 731
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
let shade: T.MeshBasicMaterial | undefined
function makeShade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!,
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(54,24,9,.52)')
  g.addColorStop(0.56, 'rgba(54,24,9,.27)')
  g.addColorStop(1, 'rgba(54,24,9,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
}
export function shadow(p: Obj, x: number, z: number, w: number, d: number, y = 0.012) {
  const m = shape(
    p,
    geo('plane', () => new T.PlaneGeometry()),
    (shade ??= typeof document === 'undefined' ? new T.MeshBasicMaterial() : makeShade()),
    x,
    y,
    z,
    w,
    d,
    1,
  )
  m.rotation.x = -Math.PI / 2
  return m
}
// Bake static local transforms once. Instances share the same lighting material.
export function batch(root: Obj) {
  const sets = new Map<T.BufferGeometry, T.Mesh[]>()
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.castShadow || o instanceof T.InstancedMesh) return
    if (!sets.has(o.geometry)) sets.set(o.geometry, [])
    sets.get(o.geometry)!.push(o)
  })
  const inverse = root.matrixWorld.clone().invert()
  for (const [geometry, list] of sets) {
    if (list.length < 2) continue
    const mesh = new T.InstancedMesh(geometry, surface, list.length)
    list.forEach((o, i) => {
      mesh.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
      mesh.setColorAt(i, (o.material as T.MeshLambertMaterial).color)
      o.removeFromParent()
    })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    root.add(mesh)
  }
}
