import { t, rp, type State } from '../core/game'
import { save, backups, importSave } from '../save/store'
import { act } from './kitchen'

export function transfers(
  dialog: (title: string, body: string) => void,
  notify: (text: string) => void,
  refresh: () => Promise<void>,
) {
  let pending: State | undefined
  let available: State[] = []
  let archive: State[] = []
  const describe = (s: State) =>
    (s.slot === 'career' ? t('Karier', 'Career') : 'Sandbox') +
    ' · ' +
    t('Hari ', 'Day ') +
    s.day +
    ' · ' +
    rp(s.balance)
  function review(s: State) {
    pending = s
    dialog(
      t('Pulihkan simpanan?', 'Restore save?'),
      '<p>' +
        describe(s) +
        '</p><p>' +
        t(
          'Simpanan di slot ini akan diganti. Simpan cadangan terlebih dahulu.',
          'This replaces the current slot. Export a copy first.',
        ) +
        '</p>' +
        act('restore', t('Ganti simpanan', 'Replace save'), true),
    )
  }
  return async (id: string, slots: State[]) => {
    try {
      if (id === 'transfers') {
        available = slots.slice()
        archive = await backups()
        dialog(
          t('Data permainan', 'Game data'),
          '<p>' +
            t(
              'Simpanan hanya di perangkat dan browser ini. Ekspor sebelum pindah perangkat atau memasang aplikasi.',
              'Saves are local to this browser and device. Export before moving devices or installing.',
            ) +
            '</p>' +
            available
              .map((s, i) => act('export-' + i, t('Ekspor', 'Export') + ' · ' + describe(s)))
              .join('') +
            act('import', t('Impor berkas JSON', 'Import JSON file'), true) +
            (archive.length ? '<h3>' + t('Cadangan sebelumnya', 'Previous backups') + '</h3>' : '') +
            archive
              .map((s, i) =>
                act('recover-' + i, describe(s) + ' · ' + new Date(s.updated).toLocaleString()),
              )
              .join(''),
        )
      } else if (id.startsWith('export-')) {
        const s = available[Number(id.slice(7))]
        const href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
        const a = document.createElement('a')
        a.href = href
        a.download = 'warteg-save-' + s.slot + '-' + s.updated + '.json'
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(href), 30000)
      } else if (id === 'import') {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json,application/json'
        input.onchange = async () => {
          const f = input.files?.[0]
          if (!f) return
          try {
            if (f.size > 16 * 1024 * 1024) throw Error('size')
            review(importSave(await f.text()))
          } catch {
            notify(t('Berkas tidak valid atau terlalu besar', 'Invalid or oversized save'))
          }
        }
        input.click()
      } else if (id.startsWith('recover-')) review(archive[Number(id.slice(8))])
      else if (id === 'restore' && pending) {
        await save(pending)
        pending = undefined
        await refresh()
        notify(t('Simpanan dipulihkan', 'Save restored'))
      }
    } catch {
      notify(t('Data tidak tersedia', 'Storage unavailable'))
    }
  }
}
