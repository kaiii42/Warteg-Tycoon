export const neighbors = [
  {
    name: 'Ayu · Pelajar',
    color: 0x46679d,
    start: 7,
    end: 14,
    from: -13,
    to: 4,
    hello: 'Bu Sari punya jeruk manis hari ini!',
  },
  {
    name: 'Ujang · Ojek',
    color: 0x269144,
    start: 6,
    end: 21,
    from: 15,
    to: -7,
    hello: 'Mau cari gas? Pak Agus di ujung timur.',
  },
  {
    name: 'Eko · Mandor',
    color: 0xe98831,
    start: 8,
    end: 17,
    from: 7,
    to: -15,
    hello: 'Pak Joko yang dulu memasang atap warteg Kakek.',
  },
  {
    name: 'Ratih · Guru',
    color: 0xac5284,
    start: 13,
    end: 18,
    from: -10,
    to: 11,
    hello: 'Sepulang sekolah, saya suka mampir untuk es teh.',
  },
]
export function schedule(i: number, minutes: number) {
  const n = neighbors[i]
  if (minutes < n.start * 60 || minutes >= n.end * 60) return
  const t = ((minutes - n.start * 60) * 0.14 + i * 0.37) % 2
  return {
    x: n.from + (n.to - n.from) * (t < 1 ? t : 2 - t),
    z: 11 + i * 0.54,
    yaw: (Math.sign(n.to - n.from) * (t < 1 ? 1 : -1) * Math.PI) / 2,
  }
}
