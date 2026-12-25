import { brand } from '../brand'
import { t } from '../core/game'

export function credits(about: boolean) {
  const { title, developer, credit, copyright, tagline, version } = brand
  const heading = about ? t('Tentang game', 'About Game') : t('Kredit', 'Credits')
  const link = about ? t('Kredit', 'Credits') : t('Tentang game', 'About Game')
  const details = about
    ? `
    <strong>${credit}</strong>
    <p>${t('Kelola Warteg Melati. Belanja di pasar, masak hidangan Indonesia, layani pelanggan dan periksa laba harian.', 'Run Warteg Melati. Shop at the market, cook Indonesian dishes, serve customers and review the day’s profit.')}</p>
    <small>v${version}</small>`
    : `
    <strong>Created &amp; Developed by ${developer}</strong>
    <ul><li>Game Development</li><li>Gameplay Design</li><li>Creative Direction</li></ul>
    <p>Made with Three.js &amp; TypeScript.</p>
    <details>
      <summary>${t('Pustaka, font & lisensi', 'Libraries, fonts & licenses')}</summary>
      <p><a href="./licenses/three.txt" target="_blank" rel="noopener">Three.js · MIT</a><br>© 2010–2025 three.js authors</p>
      <p>TypeScript · Microsoft · Apache 2.0</p>
      <p><a href="./licenses/lilita-one.txt" target="_blank" rel="noopener">Lilita One</a> &amp;
      <a href="./licenses/nunito.txt" target="_blank" rel="noopener">Nunito</a><br>Fontsource · SIL Open Font License 1.1</p>
    </details>`
  return {
    heading,
    body: `<article class="credits">
    <img alt="" src="./bowl.svg" width="98" height="61">
    <h3>${title}</h3><em>${tagline}</em>
    ${details}
    <small>${copyright}</small>
    <button data-do="${about ? 'credits' : 'about'}">${link}</button>
  </article>`,
  }
}
