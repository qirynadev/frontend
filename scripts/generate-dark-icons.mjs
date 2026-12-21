/**
 * Variantes sombres des pictogrammes de `public/img/icons/` (écrans mobiles)
 * et de `public/img/desktop/` (écrans ordinateur), écrites dans
 * `public/img/icons-dark/` et `public/img/desktop-dark/`.
 *
 *   npm run icons:dark            régénère `public/img/icons-dark/` et la liste
 *   npm run icons:dark -- --check échoue si la liste n'est plus à jour
 *
 * Les pictos de la maquette portent leurs couleurs : pensés pour un fond
 * blanc, ils deviennent illisibles (trait noir ou violet foncé) ou éblouissants
 * (disque blanc ou pastel) sur un fond noir. Les redessiner un par un n'est ni
 * utile ni tenable ; on recalcule donc leurs couleurs selon leur rôle :
 *
 * | Dans le fichier clair | En sombre |
 * |---|---|
 * | disque ou tuile blanc, gris clair | gris très foncé |
 * | disque ou tuile pastel | même teinte, très foncée |
 * | trait noir, marine | blanc cassé |
 * | trait de couleur trop foncé | même teinte, éclaircie jusqu'à 4,5:1 |
 * | glyphe blanc sur fond de couleur | inchangé |
 *
 * Seuls les pictos employés par le site sont traités, et seuls ceux qui
 * changent vraiment produisent un fichier. Un dessin sur mesure se pose
 * dans `MANUAL` (le script n'y touche plus) ou se téléverse depuis le
 * back-office (« Images du site »), qui l'emporte toujours.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IMG = path.join(ROOT, 'public/img')
/** Dossier des pictos clairs → dossier de leurs versions sombres. */
const ROOTS = { icons: 'icons-dark', desktop: 'desktop-dark' }
const MANIFEST = path.join(ROOT, 'app/config/dark-icons.ts')

/** Pictos dont la version sombre est dessinée à la main : jamais réécrits. */
const MANUAL = new Set([])
/** Pictos à laisser tels quels : drapeaux, marques, et ceux posés sur une carte de couleur. */
const SKIP = /(^|\/)(flags\/|flag-|ic-(google|facebook|linkedin|apple|whatsapp))|mpl-langue\/next-cal|mpl-creneau\/calendar|^desktop\/legacy\//

/** Surface la plus claire sur laquelle un picto est posé en sombre (`--color-surface-2`). */
const SURFACE = '#1c1c1c'
const INK = '#f5f5f5'
const MIN_CONTRAST = 4.5

// ─── Couleurs ──────────────────────────────────────────────────────
const NAMED = { white: '#ffffff', black: '#000000' }

export function parseColor(value) {
  const raw = value.trim().toLowerCase()
  const hex = NAMED[raw] ?? raw
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(hex)
  if (!m) return null
  const full = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16))
}

function toHsl([r, g, b]) {
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return [(h * 60 + 360) % 360, s, l]
}

function toHex([h, s, l]) {
  const a = s * Math.min(l, 1 - l)
  const f = (n) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Trait ou glyphe : lisible sur `background`, teinte conservée. */
function darkGlyph(rgb, background) {
  const [h, s, l] = toHsl(rgb)
  // Presque blanc : déjà fait pour un fond foncé.
  if (l > 0.93) return null
  // Noirs, ardoises et marine : l'encre du thème sombre.
  if (l < 0.3 && (s < 0.3 || l < 0.18)) return INK
  if (s < 0.2) return l < 0.45 ? INK : l < 0.7 ? '#a3a3a3' : '#4d4d4d'
  const bg = parseColor(background)
  if (contrast(rgb, bg) >= MIN_CONTRAST) return null
  let light = l
  while (light < 0.95 && contrast(parseColor(toHex([h, s, light])), bg) < MIN_CONTRAST) light += 0.01
  return toHex([h, s, light])
}

/** Disque ou tuile de fond. */
function darkBackdrop(rgb) {
  const [h, s, l] = toHsl(rgb)
  if (l > 0.8 && (s < 0.2 || l > 0.985)) return '#262626'
  if (l > 0.8) return toHex([h, Math.min(s, 0.5), 0.15])
  return null
}

// ─── Géométrie : quelle forme sert de fond ? ───────────────────────
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]

/** Emprise d'un tracé aux commandes absolues (export Figma). `null` si relatif. */
function pathBox(d) {
  if (/[a-z]/.test(d.replace(/[zZ]/g, '').replace(/e-?\d+/g, ''))) return null
  const xs = []
  const ys = []
  for (const [, cmd, args] of d.matchAll(/([MLHVCSQTA])([^A-Z]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number)
    if (cmd === 'H') xs.push(...n)
    else if (cmd === 'V') ys.push(...n)
    else if (cmd === 'A') for (let i = 5; i < n.length; i += 7) { xs.push(n[i]); ys.push(n[i + 1]) }
    else n.forEach((v, i) => (i % 2 ? ys : xs).push(v))
  }
  if (!xs.length || !ys.length) return null
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
}

function shapeBox(tag) {
  const n = (name) => Number.parseFloat(attr(tag, name) ?? '0')
  if (tag.startsWith('<circle')) return [2 * n('r'), 2 * n('r')]
  if (tag.startsWith('<ellipse')) return [2 * n('rx'), 2 * n('ry')]
  if (tag.startsWith('<rect')) return [n('width'), n('height')]
  if (tag.startsWith('<path')) return pathBox(attr(tag, 'd') ?? '')
  return null
}

// ─── Transformation d'un fichier ───────────────────────────────────
export function darken(svg) {
  const view = (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 24 24').split(/[\s,]+/).map(Number)
  // Les masques et découpes ne portent pas de couleur visible : intouchés.
  const parts = svg.split(/(<defs>[\s\S]*?<\/defs>|<mask[\s\S]*?<\/mask>|<clipPath[\s\S]*?<\/clipPath>)/)

  let backdrop = null
  let backdropColor = null
  let drawn = 0
  for (const part of parts) {
    if (/^<(defs|mask|clipPath)/.test(part)) continue
    for (const [tag] of part.matchAll(/<(?:path|circle|ellipse|rect)\b[^>]*>/g)) {
      const fill = attr(tag, 'fill')
      const box = shapeBox(tag)
      drawn += 1
      if (backdrop || !fill || fill === 'none' || !box) continue
      const rgb = parseColor(fill)
      if (!rgb) continue
      // Un fond est la première forme pleine presque aussi grande que le dessin ;
      // une forme claire l'est dès la moitié (disque posé au centre du fichier).
      const ratio = toHsl(rgb)[2] > 0.8 ? 0.5 : 0.72
      if (box[0] >= view[2] * ratio && box[1] >= view[3] * ratio) {
        backdrop = tag
        backdropColor = fill
      }
    }
  }
  // Seule forme du fichier : c'est le glyphe lui-même, pas un fond.
  if (drawn < 2) backdrop = null

  const newBackdrop = backdrop ? darkBackdrop(parseColor(backdropColor)) : null
  // Fond de couleur franche (bouton, badge) : son glyphe clair est déjà juste.
  if (backdrop && !newBackdrop) return svg.replaceAll(' shape-rendering="crispEdges"', '')

  const surface = newBackdrop ?? SURFACE
  const recolor = (tag) => tag.replace(/\s(fill|stroke|stop-color)="([^"]+)"/g, (whole, name, value) => {
    const rgb = parseColor(value)
    if (!rgb) return whole
    if (tag === backdrop && name === 'fill') return ` fill="${newBackdrop}"`
    if (newBackdrop && toHsl(rgb)[2] > 0.88) {
      // Clair sur fond clair : intérieur d'un dessin au trait, ou anneau autour du disque.
      if (name === 'fill') return ` fill="${newBackdrop}"`
      const box = shapeBox(tag)
      if (name === 'stroke' && box && box[0] >= view[2] * 0.72) return ' stroke="#3a3a3a"'
    }
    const next = darkGlyph(rgb, surface)
    return next ? ` ${name}="${next}"` : whole
  })

  return parts
    .map((part) => (/^<(defs|mask|clipPath)/.test(part) ? part : part.replace(/<[a-zA-Z][^>]*>/g, recolor)))
    .join('')
    .replaceAll(' shape-rendering="crispEdges"', '')
}

// ─── Pictos employés par le site ───────────────────────────────────
function walk(dir, test, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, test, found)
    else if (test(entry.name)) found.push(full)
  }
  return found
}

function siteSources() {
  return walk(path.join(ROOT, 'app'), (name) => /\.(vue|ts)$/.test(name))
    .filter((file) => !/[\\/]dev[\\/]|dark-icons\.ts/.test(file))
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n')
}

function run() {
  const source = siteSources()
  const names = []
  const outputs = new Map()

  const lights = Object.keys(ROOTS).flatMap((dir) => walk(path.join(IMG, dir), (name) => name.endsWith('.svg')))
  for (const file of lights) {
    const name = path.relative(IMG, file).replaceAll('\\', '/')
    if (SKIP.test(name)) continue
    const base = path.basename(name, '.svg')
    if (!new RegExp(`(?<![\\w-])${base}(?![\\w-])`).test(source)) continue
    if (MANUAL.has(name)) {
      names.push(name)
      continue
    }
    const light = fs.readFileSync(file, 'utf8')
    const dark = darken(light)
    if (dark === light.replaceAll(' shape-rendering="crispEdges"', '')) continue
    names.push(name)
    outputs.set(name, dark)
  }
  names.sort()

  const manifest = `/**
 * Pictos qui ont une version sombre (\`icons/x.svg\` → \`/img/icons-dark/x.svg\`,
 * \`desktop/x.svg\` → \`/img/desktop-dark/x.svg\`).
 * Généré par \`npm run icons:dark\` : ne pas modifier à la main.
 */
export const DARK_ICONS: ReadonlySet<string> = new Set([
${names.map((name) => `  '${name}',`).join('\n')}
])
`

  if (process.argv.includes('--check')) {
    const current = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8').replaceAll('\r\n', '\n') : ''
    if (current !== manifest) {
      console.error('Liste des pictos sombres périmée : lancer `npm run icons:dark`.')
      process.exit(1)
    }
    return
  }

  const darkPath = (name) => {
    const [dir, ...rest] = name.split('/')
    return path.join(IMG, ROOTS[dir], ...rest)
  }
  for (const [dir, out] of Object.entries(ROOTS)) {
    const OUT = path.join(IMG, out)
    if (!fs.existsSync(OUT)) continue
    for (const file of walk(OUT, (name) => name.endsWith('.svg'))) {
      const name = `${dir}/${path.relative(OUT, file).replaceAll('\\', '/')}`
      if (!MANUAL.has(name) && !outputs.has(name)) fs.rmSync(file)
    }
  }
  for (const [name, svg] of outputs) {
    const target = darkPath(name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, svg)
  }
  fs.writeFileSync(MANIFEST, manifest)
  console.log(`${names.length} pictos sombres (${outputs.size} générés).`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run()
