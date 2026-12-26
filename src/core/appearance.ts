export const jobs = [
  'student',
  'rider',
  'builder',
  'teacher',
  'office',
  'doctor',
  'nurse',
  'fisher',
  'chef',
  'mechanic',
  'vendor',
  'elder',
  'guard',
  'delivery',
  'server',
] as const
export type Job = (typeof jobs)[number]
const uniforms = [
  0xeeeee3, 0x24914e, 0xe17822, 0xb46a81, 0x728fbf, 0xf9f8ee, 0x5eafa8, 0x326a99, 0xf6efd6, 0x576679,
  0xd39146, 0xb79278, 0x36476b, 0xcb4d36, 0x387861,
]
const trousers = [0x353e56, 0x3b524c, 0x493944, 0x75493a, 0x354c6c, 0x7e7356]
export function seedOf(id: string) {
  let n = 23
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) >>> 0
  return n
}
export function appearance(id: string, job: Job) {
  const seed = seedOf(id)
  let n = seed
  const pick = (max: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n % max
  }
  const hat =
    job === 'builder'
      ? 0xffbb24
      : job === 'rider'
        ? 0x228153
        : job === 'chef' || job === 'nurse'
          ? 0xfff8ea
          : job === 'fisher'
            ? 0xc99648
            : job === 'guard' || job === 'delivery'
              ? 0x233351
              : 0
  return {
    id,
    seed,
    job,
    hat,
    shirt: uniforms[jobs.indexOf(job)],
    pants: trousers[pick(6)],
    shoes: pick(3) ? 0x392e2c : 0xe4dbd0,
    skin: [0xc58456, 0xe4a976, 0xb5704c, 0x985532, 0xd99664][pick(5)],
    hair: job === 'elder' ? 0xbfb7a7 : [0x291d19, 0x20191a, 0x513024][pick(3)],
    style: pick(4),
    height: 0.96 + pick(9) * 0.01,
    width: 0.93 + pick(9) * 0.017,
    face: 0.9 + pick(8) * 0.024,
    glasses: job === 'teacher' || job === 'elder' || !pick(5),
    moustache: job !== 'student' && !pick(4),
    brows: 0.07 + pick(4) * 0.009,
    shorts: job === 'fisher' || job === 'student',
    skirt: job === 'teacher' || job === 'nurse',
    apron: job === 'vendor' || job === 'chef' || job === 'server',
    bag: job === 'delivery' || job === 'student' || job === 'rider',
  }
}
export type Look = ReturnType<typeof appearance>
export const guestLooks = [
  'Rini',
  'Dimas',
  'Putri',
  'Fajar',
  'Dewi',
  'Joko',
  'Bagus',
  'Ana',
  'Santi',
  'Edi',
  'Reza',
  'Tika',
  'Iwan',
  'Mira',
  'Bagas',
  'Laras',
  'Agung',
  'Lina',
  'Dian',
  'Hadi',
  'Beni',
  'Siti',
  'Lukman',
  'Nina',
  'Yuni',
  'Dedi',
  'Agus',
  'Desi',
  'Firman',
  'Salma',
  'Indra',
  'Nita',
  'Mega',
  'Hana',
  'Bayu',
  'Gilang',
].map((name, i) => appearance(name, jobs[(i + 4) % jobs.length]))
