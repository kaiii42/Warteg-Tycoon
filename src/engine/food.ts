import * as T from 'three'
import { board, cream, cyl } from '../world/art'
import { layouts } from '../world/layout'
import { preferences } from '../core/game'
import {
  current,
  yieldSize,
  dishes,
  dishName,
  items,
  ingredients,
  recipes,
  type Dish,
  type Kitchen,
} from '../core/kitchen'
import { contents, model, Plate } from './dishes'
import type { Rig } from '../world/rig'

const material = new T.MeshLambertMaterial({ vertexColors: true })
function cabinet(scene: T.Group, id: Dish) {
  const holder = new T.Group()
  scene.add(holder)
  const portions = new T.InstancedMesh(model(id), material, 6)
  holder.add(portions)
  const mat = new T.Matrix4()
  for (let j = 0; j < 6; j++) {
    mat.makeRotationY(j * 0.71).scale(new T.Vector3(0.97, 0.97, 0.97))
    mat.setPosition(((j % 3) - 1) * 0.229, 0.04, j < 3 ? 0.126 : -0.126)
    portions.setMatrixAt(j, mat)
  }
  portions.computeBoundingSphere()
  const ticket = board(holder, 0, 0, 0, 0.724, 0.161, () => {}, 256)
  ticket.rotation.y = Math.PI
  const tex = (ticket.material as T.MeshBasicMaterial).map!
  const canvas = tex.image as HTMLCanvasElement
  const c = canvas.getContext('2d')!
  let last = ''
  return (
    count: number,
    quality: number,
    slot?: { x: number; y: number; z: number; signY: number; signZ: number },
  ) => {
    holder.visible = !!slot
    if (!slot) return
    holder.position.copy(slot)
    ticket.position.set(0, slot.signY - slot.y, slot.signZ - slot.z)
    const signature = preferences.lang + ':' + count + ':' + quality
    if (last === signature) return
    last = signature
    portions.count = Math.min(count, 6)
    portions.visible = count > 0
    for (let j = 0; j < portions.count; j++)
      portions.setColorAt(j, new T.Color(quality < 40 ? 0x74412a : 0xffffff))
    if (portions.instanceColor) portions.instanceColor.needsUpdate = true
    c.fillStyle = count ? '#0d533c' : '#564637'
    c.fillRect(0, 0, 256, canvas.height)
    c.fillStyle = '#fff6d5'
    c.font = '27px "Lilita One",sans-serif'
    const title = dishName(id)
    if (c.measureText(title).width > 183 && title.includes(' ')) {
      const i = title.lastIndexOf(' ')
      c.fillText(title.slice(0, i), 9, 25, 184)
      c.fillText(title.slice(i + 1), 9, 52, 184)
    } else c.fillText(title, 9, 39, 184)
    c.textAlign = 'center'
    c.fillStyle = '#ffce38'
    c.fillText('×' + count, 221, 36, 52)
    c.textAlign = 'left'
    tex.needsUpdate = true
  }
}

export class FoodView {
  private rack = new T.Group()
  private hand = new Plate()
  private kit = new T.Group()
  private trays: ReturnType<typeof cabinet>[]
  private prev = ''
  constructor(scene: T.Scene) {
    scene.add(this.rack)
    this.trays = dishes.map((id) => cabinet(this.rack, id))
  }
  update(k: Kitchen | undefined, camera: T.PerspectiveCamera, rig: Rig, dirty = false, cooking = false) {
    const { slots } = layouts[(k?.tier ?? 1) - 1]
    let slot = 0
    for (let i = 0; i < dishes.length; i++) {
      const f = k?.trays[dishes[i]],
        count = k ? (f?.count ?? 0) : 6
      this.trays[i](count, f?.quality ?? 100, count ? slots[slot++] : undefined)
    }
    const b = k?.batch,
      hand = this.hand.root
    hand.visible = !!k && !cooking && (dirty || !!b || !!Object.keys(k.plate).length)
    if (!k || !hand.visible) {
      this.prev = ''
      return
    }
    const parent = rig.body.visible ? rig.mount : camera
    if (hand.parent !== parent) parent.add(hand)
    if (parent === camera) {
      const h = 0.157 * Math.tan((camera.fov * Math.PI) / 360)
      const fit = Math.min(1, camera.aspect * 1.45)
      hand.position.set(h * Math.min(0.86, camera.aspect * 0.38), -h * 0.6, -0.157)
      hand.rotation.x = 0.41
      hand.scale.setScalar(h * 1.14 * fit)
    } else {
      hand.position.set(0, 0, 0)
      hand.rotation.x = 0
      hand.scale.setScalar(0.854)
    }
    const ids = b ? [] : contents(k.plate)
    const sig = b ? b.dish + '-' + b.index : dirty ? 'dirty' : ids.join()
    if (sig === this.prev) return
    this.prev = sig
    this.kit.removeFromParent()
    if (b && current(b)) {
      this.hand.set([])
      this.kit.clear()
      const list = ingredients.filter((i) => recipes[b.dish].needs[i])
      list.forEach((id, i) => {
        const angle = (i * 2 * Math.PI) / list.length
        const x = 0.123 * Math.cos(angle),
          z = 0.123 * Math.sin(angle)
        cyl(this.kit, cream, x, 0.093, z, 0.077, 0.096, 0.76)
        cyl(this.kit, items[id].color, x, 0.146, z, 0.07, 0.016)
      })
      hand.add(this.kit)
    } else if (b)
      this.hand.set(Array(yieldSize(k, b.dish)).fill(b.dish), Array(yieldSize(k, b.dish)).fill(b.score))
    else
      this.hand.set(
        ids,
        ids.map((id) => k.plate[id]!.quality),
        dirty,
      )
  }
}
