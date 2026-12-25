import { t, type Mode } from '../core/game'
import type { Station } from '../world/layout'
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
  return names[k]
}
