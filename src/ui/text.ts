import { t, type Mode } from '../core/game'
import { doorOf, type Station } from '../world/layout'
import { district, isShop } from '../core/district'
export function name(k: Station | Mode) {
  const names = {
    sink: t('Bak cuci', 'Sink'),
    prep: t('Meja potong', 'Cutting board'),
    rice: t('Penanak nasi', 'Rice cooker'),
    stove: t('Kompor', 'Stove'),
    pantry: t('Lemari stok', 'Storage'),
    mortar: t('Cobek', 'Mortar'),
    display: t('Etalase', 'Display case'),
    till: t('Kasir', 'Cashier'),
    market: t('Pasar Melati', 'Melati Market'),
    table1: t('Meja 1', 'Table 1'),
    table2: t('Meja 2', 'Table 2'),
    first: t('Orang pertama', 'First person'),
    close: t('Jarak dekat', 'Over the shoulder'),
    wide: t('Jarak jauh', 'Wide follow'),
    orbit: t('Orbit bebas', 'Free orbit'),
    top: t('Dari atas', 'Overhead'),
  }
  if (k.startsWith('bench')) return names.prep + ' ' + k.slice(5)
  if (isShop(k)) return district[k].title
  const door = doorOf(k)
  if (door) return district[door].title
  return names[k as keyof typeof names] ?? t('Meja ', 'Table ') + k.slice(5)
}
