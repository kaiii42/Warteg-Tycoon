import { author, branding, description, homepage, version } from '../package.json'

const credit = 'Made by Developer ' + author
export const brand = {
  ...branding,
  developer: author,
  version,
  homepage,
  credit,
  copyright: '© ' + branding.year + ' ' + author,
  browserTitle: branding.title + ' | ' + credit,
  description: description + ' ' + credit + '. ' + branding.tagline,
}
