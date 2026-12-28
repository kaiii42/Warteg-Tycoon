import { recipes, dishes, dishName, type Dish } from '../core/kitchen'

// Each drawing shares the same 32 unit canvas and upper-left key light.
const path = (fill: string, d: string) => `<path fill="#${fill}" d="${d}"/>`
const dot = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#${fill}"/>`
const bowl =
  path('86cabe', 'M2 16Q16 22 30 16L26 25 20 29H12L6 25Z') + path('f7ffea', 'M4 18L8 24 17 27 12 21Z')
const tea = (c: string) =>
  path('c5f3e8', 'M5 7H27L24 30H9Z') +
  path(c, 'M7 11H25L22 28H10Z') +
  path('fff8d6', 'M9 13L15 11 16 16 11 18ZM17 17L22 14 24 20 19 21Z') +
  path('df5133', 'M17 14L21 1H30V4H23L20 14Z')
const cookie = (x: number, y: number) =>
  dot(x, y, 10, 'ba6028') +
  dot(x - 1, y - 2, 9, 'f4ad49') +
  dot(x - 5, y, 2, '612d1e') +
  dot(x, y - 6, 2, '612d1e') +
  dot(x + 4, y + 1, 2, '612d1e')
export const drawings: Record<Dish, string> = {
  nasi:
    path('fff7de', 'M3 18L4 11 8 10 9 6 15 4 19 6 24 6 28 12 29 18Z') +
    path('e2c697', 'M12 17L23 12 22 7 28 12 29 18Z') +
    bowl,
  ayam:
    path('fff6cf', 'M18 20L25 27Q24 32 29 29Q33 24 28 24L22 17Z') +
    path('bd4a16', 'M3 16L4 8 10 3 19 3 24 9 22 19 15 23 7 22Z') +
    path('ffac26', 'M4 14L6 8 12 4 20 6 16 10 11 10 8 16Z'),
  telur:
    path('d97915', 'M2 18L6 11 12 9 17 6 25 9 30 16 27 23 21 24 14 26 7 24Z') +
    path('ffda38', 'M2 17L6 9 12 7 17 5 25 8 30 15 19 20 11 21Z') +
    path('fff28b', 'M6 16L9 10 18 7 12 13Z') +
    dot(19, 11, 2, '528b36') +
    dot(14, 17, 1.5, 'df4b23'),
  tempe: [0, 7, 14]
    .map(
      (y) =>
        `<g transform="translate(0 ${y})">${path('c06d23', 'M2 9L21 2 30 6V10L10 17 2 13Z') + path('ffbd49', 'M2 9L21 2 30 6 10 13Z') + dot(12, 9, 1.6, 'fff2b4') + dot(19, 6, 1.6, 'fff2b4')}</g>`,
    )
    .join(''),
  sambal:
    path('e03216', 'M2 17L6 12 12 12 16 7 21 10 27 10 30 17Z') +
    path('489537', 'M16 10Q14 1 29 3L25 8Z') +
    dot(10, 15, 2, 'ffbb29') +
    dot(20, 14, 1, 'ffbe43') +
    bowl,
  teh: tea('a84e1c'),
  jeruk:
    tea('ffa015') +
    dot(9, 8, 7, 'ff841b') +
    dot(9, 8, 5, 'ffed70') +
    path('40944b', 'M13 6L17 1 24 2 19 6Z'),
  eilla:
    path('b95219', 'M3 20L6 11 14 8 22 10 28 15 29 24 14 28 4 26Z') +
    path('ed8e2f', 'M3 20L7 12 15 9 24 12 28 17 15 23Z') +
    path('fff4c3', 'M7 11L11 5 20 3 27 8 25 14 16 16Z') +
    dot(17, 9, 4, 'ffae17') +
    dot(26, 23, 5, '77ba39') +
    dot(26, 23, 3, 'dded88'),
  annya: cookie(12, 13) + cookie(21, 21),
  ikan:
    path('c66724', 'M1 15Q10 3 23 13L30 6V25L23 19Q9 29 1 15Z') +
    path('ffbf53', 'M2 15Q12 5 23 14L15 17 6 18Z') +
    path('8e4019', 'M15 10L11 19 13 19 17 10ZM20 12L17 19 19 19 22 13Z') +
    dot(7, 14, 2, '392820'),
  kangkung:
    path('48942e', 'M3 19L1 9 7 8 12 14 8 4 16 5 19 12 24 5 30 8 27 17Z') +
    path('a2d74b', 'M5 11L14 17 13 7 18 17 27 8 22 18Z') +
    dot(8, 16, 3, 'f1421a') +
    bowl,
  rendang:
    path('612313', 'M2 18L3 9 10 6 15 10 19 4 28 7 30 18Z') +
    path('a34b24', 'M3 10L10 6 15 10 8 14ZM15 10L19 4 28 7 22 12Z') +
    path('6b9c30', 'M9 17L16 11 25 10 17 16Z') +
    bowl,
}
export function dishLabel(i: Dish) {
  return `<svg class="dish-icon" viewBox="0 0 32 32" aria-hidden="true" stroke="#542912" stroke-width=".85" stroke-linejoin="round">${drawings[recipes[i].icon as Dish]}</svg>${dishName(i)}`
}
export const foodErrors = () =>
  dishes.filter(
    (i) =>
      [recipes[i].icon, recipes[i].id, recipes[i].model].some((id) => id !== i) ||
      !drawings[i] ||
      !recipes[i].en ||
      dishes.some((j) => i !== j && drawings[i] === drawings[j]),
  )
