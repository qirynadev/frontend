/**
 * Thème sombre des écrans ordinateur : couleurs de la maquette en jetons.
 *
 *   npm run colors:desktop            convertit les fichiers et régénère les jetons
 *   npm run colors:desktop -- --check échoue s'il reste une couleur en dur
 *
 * Les écrans ordinateur reprennent les couleurs exactes de la maquette
 * (`text-[#151515]`, `bg-[#f8f8fc]`…). Une couleur en dur ne peut pas changer
 * avec le thème ; chacune devient donc un jeton qui garde, en clair, la valeur
 * de la maquette au pixel près, et reçoit une valeur sombre selon son rôle :
 *
 * | Classe d'origine | Jeton | En sombre |
 * |---|---|---|
 * | `text-[#151515]` | `text-ink-151515` | encre : clair, lisible sur fond noir |
 * | `bg-[#f8f8fc]`, `bg-white` | `bg-paint-f8f8fc`, `bg-paint-ffffff` | surface : gris très foncé, teinte gardée |
 * | `border-[#f3f4f6]` | `border-line-f3f4f6` | filet : gris foncé, visible sur une carte |
 *
 * Les couleurs franches (rouge de marque, violet, vert) restent identiques ;
 * une encre trop foncée pour un fond noir est éclaircie jusqu'à 4,5:1. Une
 * valeur choisie à la main se pose dans `MANUAL`.
 *
 * Kader livre ses écrans avec les couleurs de la maquette : lancer ce script
 * avant de commiter suffit. Un test vérifie qu'il ne reste rien en dur.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CSS = path.join(ROOT, 'app/assets/css/main.css')

/** Valeurs sombres choisies à la main, prioritaires sur le calcul. */
const MANUAL = {
  // Surfaces : la carte blanche devient la carte sombre du site, les fonds de section passent dessous.
  'paint-ffffff': '#141414',
  'paint-fefefe': '#141414',
  'paint-fdfdfd': '#141414',
  'paint-fbfbfd': '#101010',
  'paint-f8f8fc': '#0c0c0e',
  'paint-f8f7ff': '#110f1a',
  'paint-f2f1f6': '#000000',
  // Encres principales, alignées sur le thème mobile.
  'ink-000000': '#f5f5f5',
  'ink-151515': '#f5f5f5',
  'ink-191919': '#f5f5f5',
  'ink-1a1a1a': '#f5f5f5',
  'ink-111827': '#f5f5f5',
  'ink-1a1d2b': '#ececec',
  'ink-040c3d': '#d9d6f2',
  'ink-6b7280': '#a3a3a3',
  'ink-9ca3af': '#8a8a8a',
}

/** Fichiers des écrans ordinateur. */
function sources() {
  const found = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else found.push(full)
    }
  }
  walk(path.join(ROOT, 'app'))
  return found
    .filter((file) => {
      const rel = path.relative(ROOT, file).replaceAll('\\', '/')
      return /^app\/desktop-pages\/.*\.vue$/.test(rel)
        || /^app\/.*Desktop[A-Za-z]*\.vue$/.test(rel)
        || rel === 'app/layouts/desktop.vue'
        || /^app\/config\/(desktop-[a-z-]+|formation-visual)\.ts$/.test(rel)
    })
    .sort()
}

// ─── Couleurs ──────────────────────────────────────────────────────
function hex6(raw) {
  const h = raw.toLowerCase()
  return h.length === 3 ? [...h].map((c) => c + c).join('') : h
}

const rgbOf = (hex) => [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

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
  const [x, y] = [luminance(rgbOf(a.replace('#', ''))), luminance(rgbOf(b.replace('#', '')))].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Interpolation linéaire par paliers `[x, y]`, `x` croissant. */
function curve(points, x) {
  if (x <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i]
    const [x0, y0] = points[i - 1]
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
  }
  return points.at(-1)[1]
}

const grey = (l) => toHex([0, 0, l])

/** Gris à peine teinté (`#f8f8fc`) : la saturation HSL d'un ton très clair trompe, on mesure l'écart entre canaux. */
const neutral = (rgb) => {
  const spread = Math.max(...rgb) - Math.min(...rgb)
  // Les gris de la maquette tirent souvent vers le bleu (`#e5e8f0`) ; un rose pâle (`#fef2f2`) reste un rose.
  return spread <= 9 || (spread <= 12 && rgb[2] === Math.max(...rgb))
}
const CARD = '#141414'

/** Encre (texte, coche, curseur) : lisible sur une carte sombre, hiérarchie gardée. */
function inkDark(rgb) {
  const [h, s, l] = toHsl(rgb)
  if (l > 0.93) return null // déjà clair : posé sur une couleur franche ou une photo
  if (neutral(rgb) || s < 0.2 || l < 0.12) {
    // Gris et noirs : le plus foncé en clair devient le plus clair en sombre.
    return grey(curve([[0, 0.96], [0.15, 0.92], [0.3, 0.83], [0.45, 0.64], [0.65, 0.54], [0.85, 0.38], [0.93, 0.32]], l))
  }
  if (l < 0.3 && s < 0.6) return toHex([h, Math.min(s, 0.55), 0.86]) // marine, prune : même teinte, éclaircie
  let light = l
  while (light < 0.95 && contrast(toHex([h, s, light]), CARD) < 4.5) light += 0.01
  return light === l ? null : toHex([h, s, light])
}

/** Surface (fond, dégradé) : foncée, la teinte d'un pastel est gardée. */
function paintDark(rgb) {
  const [h, s, l] = toHsl(rgb)
  if (neutral(rgb) || s < 0.2) {
    if (l >= 0.97) return CARD
    if (l > 0.8) return grey(0.12 + (0.97 - l) * 1.2) // puce, piste de progression : au-dessus de la carte
    return null
  }
  if (l > 0.8) return toHex([h, Math.min(s, 0.35), 0.12]) // fond pastel
  return null // couleur franche ou foncée : inchangée
}

/** Filet (bordure, anneau, séparateur) : visible sur une carte sombre. */
function lineDark(rgb) {
  const [h, s, l] = toHsl(rgb)
  if (neutral(rgb) || s < 0.2) {
    if (l > 0.8) return grey(0.14 + (1 - l) * 1.4)
    if (l < 0.3) return grey(0.8)
    return null
  }
  if (l > 0.8) return toHex([h, Math.min(s, 0.3), 0.22])
  return null
}

const DARK = { ink: inkDark, paint: paintDark, line: lineDark }

export function darkValue(kind, hex) {
  const manual = MANUAL[`${kind}-${hex}`]
  if (manual) return manual
  return DARK[kind](rgbOf(hex)) ?? `#${hex}`
}

// ─── Classes ───────────────────────────────────────────────────────
const KIND = {
  text: 'ink', accent: 'ink', caret: 'ink', decoration: 'ink', placeholder: 'ink', fill: 'ink', stroke: 'ink',
  bg: 'paint', from: 'paint', via: 'paint', to: 'paint',
  border: 'line', 'border-t': 'line', 'border-b': 'line', 'border-l': 'line', 'border-r': 'line',
  'border-x': 'line', 'border-y': 'line', ring: 'line', outline: 'line', divide: 'line',
}
const UTILITIES = Object.keys(KIND).sort((a, b) => b.length - a.length).join('|')
/** `hover:bg-[#f3f4f6]/50` : variantes, utilitaire, couleur, opacité. */
const RAW = new RegExp(`(?<![\\w-])((?:[\\w-]+:)*)(${UTILITIES})-\\[#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\](/\\d+)?(?![\\w-])`, 'g')
/** `border-[rgba(229,232,240,0.85)]` : même chose, opacité en modificateur (`/85`). */
const RGBA = new RegExp(`(?<![\\w-])((?:[\\w-]+:)*)(${UTILITIES})-\\[rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)\\](?![\\w-])`, 'g')
const byte = (n) => Number(n).toString(16).padStart(2, '0')
/** Blanc et noir nommés : `bg-white` est une carte, `text-black` une encre. */
const NAMED = /(?<![\w-])((?:[\w-]+:)*)(bg-white|text-black)(?![\w/-])/g
const TOKEN = /(?<![\w-])(?:[\w-]+:)*(?:[a-z]+(?:-[trblxy])?)-(ink|paint|line)-([0-9a-f]{6})(?![\w-])|var\(--color-(ink|paint|line)-([0-9a-f]{6})\)/g

/**
 * Zone dont les couleurs ne changent pas avec le thème (bandeau bleu marine
 * du pied de page) : on l'entoure de `<!-- couleurs-fixes -->` et
 * `<!-- /couleurs-fixes -->`, le script n'y touche pas.
 */
const FIXED = /(<!-- couleurs-fixes\b[\s\S]*?<!-- \/couleurs-fixes -->)/

/**
 * Couleur passée en style en ligne depuis une configuration
 * (`iconBg: '#fef2f2'`, `text: '#ef4444'`) : une clé de fond devient un
 * jeton `paint`, une clé de texte un jeton `ink`. Les autres clés (barres,
 * pastilles de légende) gardent leur couleur franche, lisible dans les deux thèmes.
 */
const QUOTED = /(?<![\w-])(\w*(?:[bB]g|[bB]ackground|[tT]ext|[cC]olor))(\s*:\s*)(['"])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\3/g

export function convert(text) {
  return text
    .split(FIXED)
    .map((part) => (FIXED.test(part)
      ? part
      : part
          .replace(RAW, (whole, variants, utility, hex, alpha = '') => `${variants}${utility}-${KIND[utility]}-${hex6(hex)}${alpha}`)
          .replace(RGBA, (whole, variants, utility, r, g, b, a) => {
            const alpha = a === undefined || Number(a) >= 1 ? '' : `/${Math.round(Number(a) * 100)}`
            return `${variants}${utility}-${KIND[utility]}-${byte(r)}${byte(g)}${byte(b)}${alpha}`
          })
          .replace(NAMED, (whole, variants, name) => `${variants}${name === 'bg-white' ? 'bg-paint-ffffff' : 'text-ink-000000'}`)
          .replace(QUOTED, (whole, key, sep, quote, hex) => `${key}${sep}${quote}var(--color-${/bg|background/i.test(key) ? 'paint' : 'ink'}-${hex6(hex)})${quote}`)))
    .join('')
}

function blocks(tokens) {
  const sorted = [...tokens].sort()
  const light = sorted.map((name) => `  --color-${name}: #${name.slice(-6)};`)
  const dark = sorted.map((name) => {
    const [kind, hex] = name.split('-')
    return `--color-${name}: ${darkValue(kind, hex)};`
  })
  return { light, dark }
}

function writeBlock(css, marker, lines, indent) {
  const re = new RegExp(`([ ]*)/\\* desktop-colors:${marker}:start \\*/[\\s\\S]*?/\\* desktop-colors:${marker}:end \\*/`, 'g')
  return css.replace(re, (whole, pad) => {
    const inner = lines.map((line) => (indent ? pad + line : line))
    return [`${pad}/* desktop-colors:${marker}:start */`, ...inner, `${pad}/* desktop-colors:${marker}:end */`].join('\n')
  })
}

function run() {
  const check = process.argv.includes('--check')
  const tokens = new Set()
  const leftovers = []

  for (const file of sources()) {
    const before = fs.readFileSync(file, 'utf8')
    const after = convert(before)
    if (after !== before) {
      if (check) leftovers.push(path.relative(ROOT, file))
      else fs.writeFileSync(file, after)
    }
    for (const m of after.matchAll(TOKEN)) tokens.add(`${m[1] ?? m[3]}-${m[2] ?? m[4]}`)
  }

  const { light, dark } = blocks(tokens)
  const css = fs.readFileSync(CSS, 'utf8')
  const next = writeBlock(writeBlock(css, 'light', light, false), 'dark', dark, true)

  if (check) {
    if (leftovers.length) console.error(`Couleurs en dur sur les écrans ordinateur (lancer \`npm run colors:desktop\`) :\n  ${leftovers.join('\n  ')}`)
    if (next !== css) console.error('Jetons des écrans ordinateur périmés : lancer `npm run colors:desktop`.')
    if (leftovers.length || next !== css) process.exit(1)
    return
  }
  fs.writeFileSync(CSS, next)
  console.log(`${tokens.size} jetons de couleur pour les écrans ordinateur.`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run()
