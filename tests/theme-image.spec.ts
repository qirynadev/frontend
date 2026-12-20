import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DARK_ICONS } from '../app/config/dark-icons'
import { DARK_IMAGES } from '../app/config/dark-images'
import { toSiteSettings } from '../app/core/adapters/common.adapter'
import { resolveThemeImage } from '../app/utils/theme-image'
import { contrast, darken, parseColor } from '../scripts/generate-dark-icons.mjs'

const HERO = '/img/hero-inscription.webp'
const HERO_DARK = '/img/hero-inscription-dark.webp'

describe('resolveThemeImage', () => {
  it("garde l'image claire quand rien n'existe pour le sombre", () => {
    expect(resolveThemeImage('/img/msg-secure-lock.webp')).toEqual({ light: '/img/msg-secure-lock.webp', dark: null })
  })

  it('emploie la version sombre livrée avec le site', () => {
    expect(resolveThemeImage(HERO)).toEqual({ light: HERO, dark: HERO_DARK })
    expect(resolveThemeImage('/img/icons/ic-bell.svg').dark).toBe('/img/icons-dark/ic-bell.svg')
  })

  it('donne la priorité au back-office', () => {
    const dark = 'https://admin.qiryna.com/storage/photos/site_images/nuit.webp'
    expect(resolveThemeImage(HERO, { [HERO]: { light: null, dark } })).toEqual({ light: HERO, dark })
  })

  it("ne mélange pas une nouvelle image claire avec l'ancienne sombre", () => {
    const light = 'https://admin.qiryna.com/storage/photos/site_images/jour.webp'
    expect(resolveThemeImage(HERO, { [HERO]: { light, dark: null } })).toEqual({ light, dark: null })
  })

  it('vaut aussi pour une image de contenu du back-office', () => {
    const src = 'https://admin.qiryna.com/storage/photos/areas_of_study/droit.png'
    const dark = 'https://admin.qiryna.com/storage/photos/site_images/droit-nuit.png'
    expect(resolveThemeImage(src, { [src]: { light: null, dark } })).toEqual({ light: src, dark })
  })
})

describe('réglages du back-office', () => {
  it('écarte les entrées vides ou inexploitables', () => {
    const { themeImages } = toSiteSettings({
      site: {
        theme_images: {
          a: { light: null, dark: 'https://admin.qiryna.com/a.webp' },
          b: { light: null, dark: null },
          c: { light: '', dark: 'pas une url' },
        },
      },
    })
    expect(themeImages).toEqual({ a: { light: null, dark: 'https://admin.qiryna.com/a.webp' } })
  })

  it("accepte une API qui n'envoie pas encore le champ", () => {
    expect(toSiteSettings({ site: {} }).themeImages).toEqual({})
    expect(toSiteSettings({ site: { theme_images: [] } }).themeImages).toEqual({})
  })
})

describe('pictos sombres', () => {
  it('a un fichier pour chaque entrée', () => {
    const missing = [
      ...[...DARK_ICONS].map((name) => `public/img/icons-dark/${name}`),
      ...Object.values(DARK_IMAGES).map((path) => `public${path}`),
    ].filter((path) => !existsSync(path))
    expect(missing).toEqual([])
  })

  it('est à jour (sinon : npm run icons:dark)', () => {
    expect(() => execFileSync(process.execPath, ['scripts/generate-dark-icons.mjs', '--check'], { stdio: 'pipe' })).not.toThrow()
  })

  // `crispEdges` coupe le lissage : les flèches de l'accueil paraissaient pixelisées.
  it('ne livre aucun picto sans lissage', () => {
    const icons = readdirSync('public/img/icons', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.svg'))
    expect(icons.filter((name) => readFileSync(`public/img/icons/${name}`, 'utf8').includes('crispEdges'))).toEqual([])
  })

  it('assombrit le disque pastel et garde un trait lisible', () => {
    const dark = darken('<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="#E8E1FE"/><path d="M10 22L34 22" stroke="#2C00FE"/></svg>')
    const [, disc] = /circle[^>]*fill="([^"]+)"/.exec(dark)!
    const [, line] = /stroke="([^"]+)"/.exec(dark)!
    expect(contrast(parseColor(disc!)!, parseColor('#141414')!)).toBeLessThan(1.5)
    expect(contrast(parseColor(line!)!, parseColor(disc!)!)).toBeGreaterThanOrEqual(4.5)
  })

  it('laisse un glyphe blanc sur fond de couleur', () => {
    const svg = '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="6" fill="#1DB446"/><path d="M3 6L9 6" stroke="white"/></svg>'
    expect(darken(svg)).toBe(svg)
  })
})
