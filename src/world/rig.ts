import type { Object3D } from 'three'
import { ball, black, box, cream, cyl, dark, gold, green, group, shadow, steel } from './art'

export function person(root: Object3D, shirt = gold, apron = green, skin = 0xbd6c42) {
  const body = group(root),
    pelvis = group(body, 0, 0.845),
    torso = group(pelvis),
    neck = group(torso, 0, 0.471),
    head = group(neck, 0, 0.19)
  const mount = group(body, 0, 1.02, 0.433)
  shadow(body, 0, 0, 1.02, 0.76)
  ball(pelvis, 0x343645, 0, 0, 0, 0.396, 0.21, 0.308)
  // Cylinder radii are already expressed by the object's scale.
  const tunic = cyl(torso, shirt, 0, 0.213, 0, 0.223, 0.44, 0.89)
  tunic.scale.z *= 0.72
  cyl(neck, skin, 0, -0.03, 0, 0.105, 0.123)
  box(torso, apron, 0, 0.16, 0.135, 0.35, 0.375, 0.062, 0.03)
  box(torso, dark, 0, 0.115, 0.174, 0.221, 0.108, 0.02)
  box(torso, cream, 0, 0.161, 0.188, 0.21, 0.012, 0.013)
  ball(head, skin, 0, 0, 0, 0.54, 0.532, 0.494)
  ball(head, black, 0, 0.131, -0.036, 0.58, 0.373, 0.516)
  ball(head, black, -0.121, 0.126, 0.143, 0.306, 0.165, 0.156).rotation.z = 0.43
  ball(head, skin, 0, -0.037, 0.247, 0.053, 0.058, 0.048)
  const limbs = [-1, 1].map((side) => {
    ball(head, skin, side * 0.248, -0.03, 0, 0.082, 0.117, 0.072)
    ball(head, black, side * 0.094, -0.017, 0.23, 0.047, 0.073, 0.027)
    ball(head, cream, side * 0.101, 0, 0.243, 0.016)
    ball(head, black, side * 0.097, 0.047, 0.223, 0.086, 0.022, 0.029)
    const lip = box(head, 0x752f2a, side * 0.023, -0.11, 0.22, 0.05, 0.014, 0.013)
    lip.rotation.z = side * 0.23
    box(torso, apron, 0.122 * side, 0.37, 0.124, 0.043, 0.146, 0.038)
    const thigh = group(pelvis, 0.103 * side, 0, 0),
      knee = group(thigh, 0, -0.375),
      foot = group(knee, 0, -0.39)
    cyl(thigh, 0x343645, 0, -0.19, 0, 0.097, 0.38, 0.858)
    ball(knee, 0x343645, 0, 0, 0, 0.169)
    cyl(knee, 0x343645, 0, -0.196, 0, 0.083, 0.388, 0.868)
    box(foot, black, 0, -0.011, 0.046, 0.175, 0.137, 0.304, 0.055)
    box(foot, 0x62534b, 0, -0.061, 0.046, 0.179, 0.035, 0.307, 0.012)
    const shoulder = group(torso, 0.228 * side, 0.366, 0),
      upper = group(shoulder),
      elbow = group(upper, 0, -0.263),
      hand = group(elbow, 0, -0.269)
    ball(upper, shirt, 0, 0, 0, 0.16)
    cyl(upper, shirt, 0, -0.063, 0, 0.083, 0.142, 0.986)
    cyl(upper, skin, 0, -0.19, 0, 0.062, 0.138)
    ball(elbow, skin, 0, 0, 0, 0.126)
    cyl(elbow, skin, 0, -0.115, 0, 0.063, 0.23, 0.82)
    ball(hand, skin, 0, 0, 0, 0.128, 0.144, 0.137)
    return { thigh, knee, foot, shoulder, upper, elbow, hand }
  })
  const spoon = group(limbs[0].hand)
  box(spoon, steel, 0, 0.018, 0.049, 0.018, 0.012, 0.179)
  ball(spoon, steel, 0, 0.018, 0.154, 0.065, 0.016, 0.086)
  spoon.visible = false
  body.traverse((o) => (o.castShadow = false))
  return { body, pelvis, torso, neck, head, limbs, mount, spoon, tunic }
}
export type Rig = ReturnType<typeof person>
type Pose = {
  stride?: number
  sit?: number
  hip?: number
  carry?: boolean
  waiting?: boolean
  dine?: boolean
  drink?: boolean
}
export function animate(
  r: Rig,
  t: number,
  {
    stride = 0,
    sit = 0,
    hip = 0.622,
    carry = false,
    waiting = false,
    dine = false,
    drink = false,
  }: Pose = {},
) {
  const phase = Math.sin(t * (stride > 1 ? 13 : 9))
  const breath = Math.sin(t * 3.2)
  const lift = dine ? 0.5 - 0.5 * Math.cos(t * Math.PI * 0.74) : 0
  r.pelvis.position.y = 0.845 + (hip - 0.845) * sit + Math.abs(phase) * stride * 0.02
  r.torso.rotation.x = sit * (0.042 + 0.065 * (1 - lift)) + stride * 0.068
  r.neck.rotation.x =
    0.022 * breath + (dine ? 0.14 - 0.121 * lift : waiting ? 0.062 * Math.sin(t * 6) : 0)
  r.neck.rotation.y = waiting ? 0.1 * Math.sin(t * 1.95) : 0
  r.spoon.visible = dine && !drink
  r.spoon.rotation.y = lift * 1.665
  r.spoon.rotation.x = -0.23 * (1 - lift)
  for (const [i, l] of r.limbs.entries()) {
    const side = i ? 1 : -1,
      swing = phase * side * stride
    const bend = Math.acos(Math.min(1, Math.max(0, (hip - 0.47) / 0.375)))
    l.thigh.rotation.x = -bend * sit + swing * 0.58
    l.knee.rotation.x = bend * sit + Math.max(0, swing) * 0.54
    l.foot.rotation.x = -(l.thigh.rotation.x + l.knee.rotation.x) * 0.82
    const reach = i === 0 && dine
    const moving = carry || sit > 0
    // Solve two-link reach in the shoulder's local plane, keeping the elbow below the wrist.
    const z = carry ? 0.384 : reach ? 0.439 - lift * (drink ? 0.059 : 0.109) : 0.403
    const down = carry ? 0.245 : reach ? 0.006 - lift * 0.194 : 0.02
    const inward = carry ? 0.046 : reach ? 0.071 + 0.096 * lift : 0.016
    const planar = Math.hypot(z, inward)
    const flex = Math.acos(
      Math.max(
        -1,
        Math.min(1, (planar ** 2 + down ** 2 - 0.263 ** 2 - 0.269 ** 2) / (2 * 0.263 * 0.269)),
      ),
    )
    const tilt =
      Math.atan2(planar, down) - Math.atan2(0.269 * Math.sin(flex), 0.263 + 0.269 * Math.cos(flex))
    const weight = carry ? 1 : sit
    l.shoulder.rotation.y = -side * Math.atan2(inward, z) * weight
    l.upper.rotation.z = side * 0.083 * (1 - weight)
    l.upper.rotation.x = (swing * -0.45 + 0.04 * breath) * (1 - weight) - tilt * weight
    l.elbow.rotation.x = -(0.13 + stride * 0.31) * (1 - weight) - flex * weight
    l.hand.rotation.set(moving ? (tilt + flex) * weight - r.torso.rotation.x : 0, 0, 0)
  }
  return lift
}
