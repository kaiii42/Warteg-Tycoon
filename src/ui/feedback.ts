import { brand } from '../brand'
import { preferences, t } from '../core/game'
import { msg } from './locale'
import { act } from './kitchen'

// Configure only after confirming the public listing. A TWA has no native ReviewManager bridge.
export function listing(id: string | undefined = import.meta.env.VITE_VERIFIED_PLAY_ID) {
  return id && /^[a-z][\w]*(?:\.[a-z][\w]*){2,}$/.test(id)
    ? 'https://play.google.com/store/apps/details?id=' + id
    : ''
}
export function feedback() {
  const categories = [
    t('Laporan bug', 'Bug report'),
    t('Saran permainan', 'Gameplay suggestion'),
    t('Kinerja', 'Performance issue'),
    t('Terjemahan', 'Translation issue'),
    t('Umum', 'General feedback'),
  ]
  return (
    `<div class="feedback"><img width="66" src="./bowl.svg" alt=""><h3>${brand.title}</h3>
${listing() ? act('store-review', t('Beri nilai di Google Play', 'Rate on Google Play'), true) : ''}
<p>${t('Nilai dan catatan hanya diunduh ke perangkat. Tidak ada yang dikirim. Jangan cantumkan data pribadi.', 'Your rating and notes download to this device only. Nothing is sent. Leave out personal information.')}</p>
<fieldset><legend>${msg('rate')} · ${t('opsional', 'optional')}</legend>${[1, 2, 3, 4, 5].map((n) => `<button data-do="star-${n}" aria-pressed="false" aria-label="${n} / 5">☆</button>`).join('')}</fieldset>
<label>${msg('feedback')}<select id="category">${categories.map((c) => '<option>' + c + '</option>').join('')}</select></label>
<textarea maxlength="2000" rows="4" aria-label="${msg('feedback')}" placeholder="${t('Apa yang bisa diperbaiki?', 'What could we improve?')}"></textarea></div>` +
    act('download-notes', msg('export'), true) +
    act('later', msg('later'))
  )
}
export function stars(n: number) {
  document.querySelectorAll<HTMLButtonElement>('.feedback fieldset button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === n - 1))
    button.textContent = i < n ? '★' : '☆'
  })
}
export function exportNotes() {
  const rating = document
    .querySelector<HTMLElement>('.feedback [aria-pressed=true]')
    ?.getAttribute('aria-label')
  const file = new Blob(
    [
      JSON.stringify(
        {
          version: brand.version,
          language: preferences.lang,
          rating,
          category: document.querySelector<HTMLSelectElement>('#category')!.value,
          notes: document.querySelector<HTMLTextAreaElement>('.feedback textarea')!.value,
        },
        null,
        2,
      ),
    ],
    { type: 'application/json' },
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = 'warteg-feedback.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
