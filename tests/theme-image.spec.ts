import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DARK_ICONS } from '../app/config/dark-icons'
import { DARK_IMAGES } from '../app/config/dark-images'
import { toSiteSettings } from '../app/core/adapters/common.adapter'
import { resolveThemeImage } from '../app/utils/theme-image'
import { contrast as contrastHex, convert, darkValue } from '../scripts/desktop-dark-colors.mjs'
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
    expect(resolveThemeImage('/img/desktop/legacy/app-store.svg').dark).toBeNull()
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
      ...[...DARK_ICONS].map((name) => `public/img/${name.replace(/^(icons|desktop)\//, '$1-dark/')}`),
      ...Object.values(DARK_IMAGES).map((path) => `public${path}`),
    ].filter((path) => !existsSync(path))
    expect(missing).toEqual([])
  })

  it('est à jour (sinon : npm run icons:dark)', () => {
    expect(() => execFileSync(process.execPath, ['scripts/generate-dark-icons.mjs', '--check'], { stdio: 'pipe' })).not.toThrow()
    // Relit tous les pictos : plus de 5 s quand la machine est chargée.
  }, 30_000)

  // `crispEdges` coupe le lissage : les flèches de l'accueil paraissaient pixelisées.
  it('ne livre aucun picto sans lissage', () => {
    const icons = ['icons', 'icons-dark', 'desktop', 'desktop-dark'].flatMap((dir) => readdirSync(`public/img/${dir}`, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.svg'))
      .map((name) => `public/img/${dir}/${name}`))
    expect(icons.filter((file) => readFileSync(file, 'utf8').includes('crispEdges'))).toEqual([])
  })

  it('assombrit le disque pastel et garde un trait lisible', () => {
    const dark = darken('<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="#E8E1FE"/><path d="M10 22L34 22" stroke="#2C00FE"/></svg>')
    const [, disc] = /circle[^>]*fill="([^"]+)"/.exec(dark)!
    const [, line] = /stroke="([^"]+)"/.exec(dark)!
    expect(contrast(parseColor(disc!)!, parseColor('#141414')!)).toBeLessThan(1.5)
    expect(contrast(parseColor(line!)!, parseColor(disc!)!)).toBeGreaterThanOrEqual(4.5)
  })

  it('donne au logo de la barre ordinateur sa version pour fond sombre', () => {
    expect(resolveThemeImage('/img/desktop/logo-nav.png').dark).toBe('/img/desktop/logo-nav-dark.png')
  })

  it('laisse un glyphe blanc sur fond de couleur', () => {
    const svg = '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="6" fill="#1DB446"/><path d="M3 6L9 6" stroke="white"/></svg>'
    expect(darken(svg)).toBe(svg)
  })
})

describe('couleurs des écrans ordinateur', () => {
  it('convertit les couleurs de la maquette en jetons, opacité et variantes comprises', () => {
    expect(convert('text-[#151515] hover:bg-[#F3F4F6]/50 border-t-[#e5e7eb] bg-white text-white bg-white/10'))
      .toBe('text-ink-151515 hover:bg-paint-f3f4f6/50 border-t-line-e5e7eb bg-paint-ffffff text-white bg-white/10')
    expect(convert('border-[rgba(229,232,240,0.85)]')).toBe('border-line-e5e8f0/85')
  })

  it('convertit les fonds et textes passés en style en ligne, pas les barres', () => {
    expect(convert(`iconBg: '#FEF2F2', badge: { bg: "#eff6ff", text: '#ef4444' }, progress: '#ef4444'`))
      .toBe(`iconBg: 'var(--color-paint-fef2f2)', badge: { bg: "var(--color-paint-eff6ff)", text: 'var(--color-ink-ef4444)' }, progress: '#ef4444'`)
  })

  it('laisse intacte une zone à couleurs fixes', () => {
    const fixed = '<!-- couleurs-fixes --><span class="bg-white text-[#273c66]" /><!-- /couleurs-fixes -->'
    expect(convert(`${fixed}<p class="text-[#151515]" />`)).toBe(`${fixed}<p class="text-ink-151515" />`)
  })

  it('rend lisibles sur une carte sombre les encres foncées', () => {
    for (const hex of ['151515', '1a1d2b', '040c3d', '6b7280', '4318ff']) {
      expect(contrastHex(darkValue('ink', hex), '#141414')).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('assombrit les surfaces claires et garde les couleurs franches', () => {
    expect(darkValue('paint', 'ffffff')).toBe('#141414')
    expect(darkValue('paint', 'ff1b40')).toBe('#ff1b40')
    expect(contrastHex(darkValue('paint', 'fef2f2'), '#000000')).toBeLessThan(1.6)
  })

  it("ne laisse aucune couleur en dur sur les écrans (sinon : npm run colors:desktop)", () => {
    expect(() => execFileSync(process.execPath, ['scripts/desktop-dark-colors.mjs', '--check'], { stdio: 'pipe' })).not.toThrow()
  })
})
