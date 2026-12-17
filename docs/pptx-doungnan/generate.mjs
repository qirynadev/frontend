/**
 * PowerPoint destinée à Doungnan — parcours ordinateur Qiryna.
 * Vert = déjà en desktop · Ambre = temporaire à valider · Rouge = maquette 1728 à concevoir.
 */
import PptxGenJS from 'pptxgenjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dir = path.dirname(fileURLToPath(import.meta.url))
const img = (name) => path.join(dir, name)
const out = path.join(dir, '..', 'Qiryna-maquettes-desktop-Doungnan.pptx')

const NAVY = '040C3D'
const RED = 'FF1B40'
const WHITE = 'FFFFFF'
const MUTED = '6B7280'
const INK = '151515'
const CARD = 'F8F8FC'
const GREEN = '149841'
const GREEN_BG = 'ECFDF3'
const RED_BG = 'FEF2F2'
const AMBER = 'D97706'
const AMBER_BG = 'FFF7ED'
const LINE = 'E5E7EB'

const pptx = new PptxGenJS()
pptx.defineLayout({ name: 'WIDE', width: 13.333, height: 7.5 })
pptx.layout = 'WIDE'
pptx.author = 'Qiryna'
pptx.title = 'Maquette ordinateur — pages à concevoir'
pptx.subject = 'Document pour Doungnan, décembre 2026'

function footer(slide, n, total = 20) {
  slide.addShape(pptx.shapes.RECTANGLE, { x: 0, y: 7.22, w: 13.333, h: 0.28, fill: { color: NAVY } })
  slide.addText('Confidentiel — Qiryna  ·  Décembre 2026', {
    x: 0.4, y: 7.22, w: 8, h: 0.28, fontSize: 10, fontFace: 'Calibri', color: 'C7CBD9', valign: 'middle',
  })
  slide.addText(`${n} / ${total}`, {
    x: 11.4, y: 7.22, w: 1.5, h: 0.28, fontSize: 10, fontFace: 'Calibri', color: WHITE, align: 'right', valign: 'middle',
  })
}

function headerBar(slide, kicker, title) {
  slide.addShape(pptx.shapes.RECTANGLE, { x: 0, y: 0, w: 13.333, h: 1.18, fill: { color: NAVY } })
  slide.addShape(pptx.shapes.RECTANGLE, { x: 0, y: 1.18, w: 13.333, h: 0.06, fill: { color: RED } })
  slide.addText(kicker, {
    x: 0.45, y: 0.12, w: 12.4, h: 0.28, fontSize: 11, fontFace: 'Calibri', color: RED, bold: true,
  })
  slide.addText(title, {
    x: 0.45, y: 0.38, w: 12.4, h: 0.64, fontSize: 24, fontFace: 'Calibri', color: WHITE, bold: true,
  })
}

function legendDot(slide, x, y, color, label) {
  slide.addShape(pptx.shapes.OVAL, { x, y, w: 0.18, h: 0.18, fill: { color } })
  slide.addText(label, {
    x: x + 0.26, y: y - 0.04, w: 2.4, h: 0.26, fontSize: 11, fontFace: 'Calibri', color: INK,
  })
}

function step(slide, x, y, w, h, title, sub, tone) {
  const map = {
    green: { fill: GREEN_BG, line: GREEN, title: '0F7A3A' },
    red: { fill: RED_BG, line: RED, title: 'B91C1C' },
    amber: { fill: AMBER_BG, line: AMBER, title: 'B45309' },
    navy: { fill: WHITE, line: NAVY, title: NAVY },
  }
  const t = map[tone]
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { color: t.fill }, line: { color: t.line, width: 1.25 }, rectRadius: 0.08,
  })
  slide.addText(title, {
    x: x + 0.1, y: y + 0.1, w: w - 0.2, h: 0.42, fontSize: 12, fontFace: 'Calibri', color: t.title, bold: true, align: 'center',
  })
  if (sub) {
    slide.addText(sub, {
      x: x + 0.08, y: y + 0.5, w: w - 0.16, h: h - 0.6, fontSize: 10, fontFace: 'Calibri', color: MUTED, align: 'center',
    })
  }
}

function arrow(slide, x, y) {
  slide.addText('→', {
    x, y, w: 0.32, h: 0.4, fontSize: 16, fontFace: 'Calibri', color: MUTED, align: 'center', valign: 'middle',
  })
}

function phoneShot(slide, file, x, y, h, caption, tone = 'red') {
  const border = tone === 'green' ? GREEN : tone === 'amber' ? AMBER : RED
  slide.addImage({ path: file, x, y, h, w: h * 0.4 })
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x, y, w: h * 0.4, h, fill: { type: 'none' }, line: { color: border, width: 1.5 }, rectRadius: 0.06,
  })
  slide.addText(caption, {
    x: x - 0.15, y: y + h + 0.06, w: h * 0.4 + 0.3, h: 0.42, fontSize: 10, fontFace: 'Calibri', color: MUTED, align: 'center',
  })
}

function deskShot(slide, file, x, y, w, h, caption) {
  slide.addImage({ path: file, x, y, w, h })
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { type: 'none' }, line: { color: GREEN, width: 1.25 }, rectRadius: 0.04,
  })
  if (caption) {
    slide.addText(caption, {
      x, y: y + h + 0.04, w, h: 0.32, fontSize: 10, fontFace: 'Calibri', color: MUTED, align: 'center',
    })
  }
}

function noteBox(slide, x, y, w, h, title, body, tone = 'navy') {
  const fill = tone === 'amber' ? AMBER_BG : tone === 'red' ? RED_BG : CARD
  const accent = tone === 'amber' ? AMBER : tone === 'red' ? RED : NAVY
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { color: fill }, line: { color: LINE, width: 1 }, rectRadius: 0.08,
  })
  slide.addShape(pptx.shapes.RECTANGLE, { x, y, w: 0.08, h, fill: { color: accent } })
  slide.addText(title, {
    x: x + 0.22, y: y + 0.1, w: w - 0.32, h: 0.3, fontSize: 12, fontFace: 'Calibri', color: accent, bold: true,
  })
  slide.addText(body, {
    x: x + 0.22, y: y + 0.4, w: w - 0.32, h: h - 0.52, fontSize: 12, fontFace: 'Calibri', color: INK,
  })
}

// ── 1. Couverture ──────────────────────────────────────────────
{
  const s = pptx.addSlide()
  s.addShape(pptx.shapes.RECTANGLE, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: NAVY } })
  s.addShape(pptx.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: RED } })
  s.addText('DOCUMENT POUR DOUNGNAN', {
    x: 0.7, y: 1.6, w: 11, h: 0.35, fontSize: 13, fontFace: 'Calibri', color: RED, bold: true,
  })
  s.addText('Maquette ordinateur', {
    x: 0.7, y: 2.05, w: 12, h: 0.7, fontSize: 40, fontFace: 'Calibri', color: WHITE, bold: true,
  })
  s.addText('Parcours complets : ce qui existe déjà, ce qu’il reste à concevoir.', {
    x: 0.7, y: 2.8, w: 11, h: 0.5, fontSize: 18, fontFace: 'Calibri', color: 'C7CBD9',
  })
  s.addText('Sur téléphone, le parcours est déjà là.\nSur ordinateur, une partie des écrans n’a pas encore de maquette large (1728 px).\nSans cette maquette, l’utilisateur voit encore le téléphone, posé dans le cadre du site.', {
    x: 0.7, y: 3.55, w: 11.2, h: 1.3, fontSize: 15, fontFace: 'Calibri', color: WHITE,
  })
  s.addText('Décembre 2026  ·  Qiryna  ·  Messages, mes cours et professeurs déjà en ordinateur', {
    x: 0.7, y: 6.55, w: 11, h: 0.3, fontSize: 13, fontFace: 'Calibri', color: '8B93B0',
  })
}

// ── 2. Légende ─────────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'COMMENT LIRE CE DOCUMENT', 'Trois couleurs, un seul message')
  const cards = [
    { x: 0.45, c: GREEN, bg: GREEN_BG, t: 'Déjà en ordinateur', d: 'Une vraie page large existe. Rien à maquetter. Accueil, connexion, fiches pays, langues (landing), logement, Mon projet (vue d’ensemble), Messages, réglages…' },
    { x: 4.7, c: AMBER, bg: AMBER_BG, t: 'Temporaire à valider', d: 'La landing Français (/langues?langue=francais) porte déjà niveaux + formules. Si elle convient, on l’applique aux autres langues. Ce n’est pas encore le modèle définitif.' },
    { x: 8.95, c: RED, bg: RED_BG, t: 'Maquette 1728 à faire', d: 'L’écran téléphone s’affiche encore dans le cadre ordinateur. Il faut une conception large : ce sont les pages listées en rouge dans les parcours.' },
  ]
  for (const card of cards) {
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: card.x, y: 1.55, w: 3.95, h: 3.55, fill: { color: card.bg }, line: { color: card.c, width: 1.25 }, rectRadius: 0.1,
    })
    s.addShape(pptx.shapes.OVAL, { x: card.x + 0.28, y: 1.78, w: 0.28, h: 0.28, fill: { color: card.c } })
    s.addText(card.t, {
      x: card.x + 0.68, y: 1.74, w: 3, h: 0.36, fontSize: 16, fontFace: 'Calibri', color: INK, bold: true,
    })
    s.addText(card.d, {
      x: card.x + 0.28, y: 2.3, w: 3.4, h: 2.5, fontSize: 14, fontFace: 'Calibri', color: INK,
    })
  }
  noteBox(s, 0.45, 5.3, 12.4, 1.6,
    'Ce que l’on vous demande',
    'Valider les parcours ci-dessous, puis commander à Kader les maquettes ordinateur des cases rouges. Les cases vertes n’ont pas besoin d’être redessinées. La landing Français (ambre) est un prototype à valider avant de généraliser.',
  )
  footer(s, 2)
}

// ── 3. Carte des parcours ──────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'VUE D’ENSEMBLE', 'Les 7 portes d’entrée du site')
  const rows = [
    ['Accueil, connexion, inscription', 'Vert — prêt'],
    ['Étudier à l’étranger (pays, écoles)', 'Vert — pays via la navbar, fiches et écoles déjà desktop'],
    ['Apprendre une langue', 'Landing prête · Français à valider (formules sur la page)'],
    ['Orientation', 'Vert — entrée + formules déjà sur /orientation'],
    ['Logement', 'Vert — prêt de bout en bout'],
    ['Mon projet (après achat)', 'Hub, admission, mes cours, professeurs · suivi orientation / logement / créneau encore téléphone'],
    ['Messages, réglages', 'Vert — Messages desktop · FAQ encore téléphone'],
  ]
  rows.forEach((row, i) => {
    const y = 1.5 + i * 0.72
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 0.45, y, w: 12.4, h: 0.64, fill: { color: i % 2 ? WHITE : CARD }, line: { color: LINE, width: 1 }, rectRadius: 0.06,
    })
    s.addText(row[0], {
      x: 0.65, y, w: 5.2, h: 0.64, fontSize: 15, fontFace: 'Calibri', color: NAVY, bold: true, valign: 'middle',
    })
    s.addText(row[1], {
      x: 5.9, y, w: 6.7, h: 0.64, fontSize: 13, fontFace: 'Calibri', color: INK, valign: 'middle',
    })
  })
  footer(s, 3)
}

// ── 4. Accueil ─────────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 1  ·  PORTES D’ENTRÉE', 'Accueil et compte — déjà en ordinateur')
  legendDot(s, 0.5, 1.42, GREEN, 'Rien à maquetter ici')
  s.addImage({ path: img('home-desktop.png'), x: 0.45, y: 1.75, w: 7.6, h: 5.1 })
  s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 8.3, y: 1.75, w: 4.55, h: 5.1, fill: { color: GREEN_BG }, line: { color: GREEN, width: 1 }, rectRadius: 0.1,
  })
  s.addText('Déjà livré', {
    x: 8.55, y: 1.95, w: 4.1, h: 0.35, fontSize: 13, fontFace: 'Calibri', color: GREEN, bold: true,
  })
  s.addText([
    { text: 'Accueil\n', options: { bold: true } },
    { text: 'Connexion\nInscription\nMot de passe oublié\n', options: {} },
    { text: '\nCes écrans ont une maquette large et sont en ligne. Ils servent de référence visuelle pour le reste.', options: {} },
  ], {
    x: 8.55, y: 2.4, w: 4.1, h: 4.1, fontSize: 15, fontFace: 'Calibri', color: INK,
  })
  footer(s, 4)
}

// ── 5. Destinations flow ───────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 2  ·  ÉTUDIER À L’ÉTRANGER', 'Choisir un pays, puis une école')
  const w = 2.55
  const y = 1.7
  step(s, 0.5, y, w, 1.35, 'Accueil', 'déjà desktop', 'green')
  arrow(s, 3.05, y + 0.45)
  step(s, 3.37, y, w, 1.35, 'Fiche pays', 'via la navbar\nFrance, Chine…', 'green')
  arrow(s, 5.92, y + 0.45)
  step(s, 6.24, y, w, 1.35, 'Domaines / écoles', 'déjà desktop', 'green')
  arrow(s, 8.79, y + 0.45)
  step(s, 9.11, y, w, 1.35, 'Fiche école', 'déjà desktop', 'green')

  noteBox(s, 0.5, 3.4, 12.3, 3.4,
    'Pas de page /destinations à concevoir',
    'Sur ordinateur, les pays s’ouvrent depuis le menu (Fiche école / pays). Les fiches pays, la liste des écoles et la fiche d’une école ont déjà une maquette 1728 et sont en ligne.\n\nLa grille téléphone /destinations n’est pas une étape de ce parcours large : on ne commande pas de maquette « liste des pays ».',
    'navy',
  )
  footer(s, 5)
}

// ── 5b. Destinations — maquettes déjà là ───────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 2  ·  MAQUETTES DÉJÀ DESSINÉES', 'Fiche pays, domaines, fiche école — déjà en ligne')
  deskShot(s, img('france-desktop.png'), 0.35, 1.45, 4.1, 2.5, 'Étudier en France')
  deskShot(s, img('domaines-desktop.png'), 4.6, 1.45, 4.1, 2.78, 'Domaines d’études / liste d’écoles')
  deskShot(s, img('fiche-ecole-desktop.png'), 8.85, 1.45, 4.1, 2.11, 'Fiche école')
  noteBox(s, 0.35, 4.5, 12.6, 2.35,
    'Rien à reconcevoir ici',
    'Ces trois écrans ont une maquette 1728 et sont branchés. Tous les pays (pas seulement France / Chine / Canada / UK / US) passent par le même modèle de fiche.\n\nEntrée du parcours = navbar, pas une grille /destinations.',
  )
  footer(s, 6)
}

// ── 6. Langues flow ────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 3  ·  APPRENDRE UNE LANGUE', 'De la vitrine jusqu’au paiement')
  const w = 2.7
  const y = 1.55
  step(s, 0.5, y, w, 1.28, 'Landing langues', '/langues\ndéjà desktop', 'green')
  arrow(s, 3.2, y + 0.42)
  step(s, 3.52, y, w, 1.28, 'Landing Français', 'niveaux + formules\nsur la page', 'amber')
  arrow(s, 6.22, y + 0.42)
  step(s, 6.54, y, w, 1.28, 'Formules', 'déjà sur la landing\npas à dessiner', 'green')
  arrow(s, 9.24, y + 0.42)
  step(s, 9.56, y, w, 1.28, 'Paiement OK', 'déjà desktop', 'green')

  s.addImage({ path: img('langues-desktop.png'), x: 0.4, y: 3.1, w: 6.3, h: 3.42 })
  s.addText('Landing langues générique — déjà en ordinateur.', {
    x: 0.4, y: 6.55, w: 6.3, h: 0.35, fontSize: 11, fontFace: 'Calibri', color: MUTED,
  })
  noteBox(s, 6.95, 3.1, 5.9, 3.55,
    'Pas d’étape « Objectifs » à concevoir',
    'Le picker de niveau / objectif est déjà dans la maquette de la landing Français (carte à droite du bandeau).\n\nLes formules (Zambèze, Ogooué, Volta) sont sur la même page. Rien à dessiner à part valider ce prototype (slide suivante).',
    'navy',
  )
  footer(s, 7)
}

// ── 7. Landing Français ────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 3  ·  PROTOTYPE À VALIDER', 'Landing Français — modèle temporaire')
  s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.4, y: 1.45, w: 12.5, h: 0.42, fill: { color: AMBER_BG }, rectRadius: 0.05,
  })
  s.addText('Adresse :  /langues?langue=francais     ·     Composition calquée sur « Étudier en Chine », avec l’image étudiante.', {
    x: 0.55, y: 1.45, w: 12.2, h: 0.42, fontSize: 13, fontFace: 'Calibri', color: AMBER, bold: true, valign: 'middle',
  })
  s.addImage({ path: img('langues-francais-desktop.png'), x: 0.4, y: 2.02, w: 8.15, h: 4.72 })
  s.addText('Capture réelle  ·  /langues?langue=francais', {
    x: 0.4, y: 6.76, w: 8.15, h: 0.22, fontSize: 11, fontFace: 'Calibri', color: MUTED,
  })
  noteBox(s, 8.75, 2.02, 4.15, 4.72,
    'Pourquoi cette page existe',
    'Essai en ligne : bandeau étudiante, niveaux à droite, formules en bas.\n\nÀ décider :\n• On garde ce modèle pour l’anglais, l’espagnol, l’allemand ?\n• On ajuste bandeau, textes, ordre ?\n\nTant que ce n’est pas validé, on ne duplique pas les autres langues.',
    'amber',
  )
  footer(s, 8)
}

// ── 8. Objectifs + formules ────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 3  ·  FORMULES', 'Déjà sur la landing Français — pas à dessiner')
  deskShot(s, img('langues-francais-desktop.png'), 0.35, 1.42, 8.0, 4.63, 'Même page : niveaux + Zambèze / Ogooué / Volta')
  noteBox(s, 8.55, 1.42, 4.35, 4.63,
    'Pas une maquette à commander',
    'Les formules sont déjà posées sur /langues?langue=francais.\n\nLa frame Figma « Choix de la formule » (Kilimandjaro / Aconcagua / Everest) dit la même chose : à réutiliser si on étend le modèle, pas à redessiner.\n\nLa route téléphone /offres/{langue} reste un vestige tant que les autres langues n’ont pas la landing FR.',
    'navy',
  )
  footer(s, 9)
}

// ── 9. Orientation ─────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 4  ·  ORIENTATION', 'L’entrée porte déjà les formules — rien à dessiner')
  const w = 3.6
  const y = 1.5
  step(s, 0.5, y, w, 1.2, 'Entrée + formules', '/orientation\ndéjà desktop', 'green')
  arrow(s, 4.1, y + 0.38)
  step(s, 4.42, y, w, 1.2, 'Paiement OK', 'déjà desktop', 'green')
  arrow(s, 8.02, y + 0.38)
  step(s, 8.34, y, w, 1.2, 'Mon projet', 'hub desktop', 'green')

  deskShot(s, img('orientation-desktop.png'), 0.4, 2.95, 8.0, 3.7, ' /orientation — formules sur la page, déjà en ligne')
  noteBox(s, 8.6, 2.95, 4.3, 3.7,
    'Pas de page formules à concevoir',
    'Les formules d’orientation sont déjà sur l’écran large. La route téléphone /orientation/formules n’est pas une maquette 1728 à commander.',
    'navy',
  )
  footer(s, 10)
}

// ── 10. Logement ───────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 5  ·  LOGEMENT', 'Prêt de bout en bout — rien à maquetter')
  const w = 2.7
  const y = 2.0
  step(s, 0.5, y, w, 1.25, 'Liste des pays', '/logement', 'green')
  arrow(s, 3.2, y + 0.4)
  step(s, 3.52, y, w, 1.25, 'Pays / formules', '/logement/{pays}', 'green')
  arrow(s, 6.22, y + 0.4)
  step(s, 6.54, y, w, 1.25, 'Découverte', 'type de logement', 'green')
  arrow(s, 9.24, y + 0.4)
  step(s, 9.56, y, w, 1.25, 'Paiement OK', 'déjà desktop', 'green')
  noteBox(s, 0.5, 3.6, 12.3, 3.15,
    'Référence utile',
    'Le logement a été porté en ordinateur sans artboard Figma 1728 : cadre boxed, même chrome que les langues. C’est le modèle déjà utilisé pour Messages, mes cours et les réglages.\n\nPour Doungnan : ce parcours n’est pas dans la commande de maquettes. On peut s’en servir comme exemple de « à quoi ressemble une page large déjà en ligne ».',
    'navy',
  )
  footer(s, 11)
}

// ── 11. Mon projet hub ─────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 6  ·  MON PROJET', 'La vue d’ensemble est prête — le suivi ne l’est pas')
  s.addImage({ path: img('mp-hub-desktop.png'), x: 0.4, y: 1.5, w: 7.5, h: 5.08 })
  s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 8.15, y: 1.5, w: 4.7, h: 5.08, fill: { color: WHITE }, line: { color: LINE, width: 1 }, rectRadius: 0.1,
  })
  s.addText('Les 4 cartes du hub', {
    x: 8.35, y: 1.7, w: 4.3, h: 0.35, fontSize: 14, fontFace: 'Calibri', color: NAVY, bold: true,
  })
  const cards = [
    ['Intégrer une école', 'Admission — déjà desktop', GREEN],
    ['Trouver un logement', 'Ma progression — téléphone', RED],
    ['Apprendre une langue', 'Mes cours — desktop (vide + hub)', GREEN],
    ['Orientation', 'Ma progression — téléphone', RED],
  ]
  cards.forEach((c, i) => {
    const y = 2.2 + i * 1.0
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 8.4, y, w: 4.25, h: 0.88, fill: { color: c[2] === GREEN ? GREEN_BG : RED_BG }, line: { color: c[2], width: 1 }, rectRadius: 0.07,
    })
    s.addText(c[0], {
      x: 8.55, y: y + 0.08, w: 3.95, h: 0.32, fontSize: 13, fontFace: 'Calibri', color: INK, bold: true,
    })
    s.addText(c[1], {
      x: 8.55, y: y + 0.4, w: 3.95, h: 0.36, fontSize: 12, fontFace: 'Calibri', color: MUTED,
    })
  })
  footer(s, 12)
}

// ── 11b. Admission déjà desktop ────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 6  ·  MAQUETTE DÉJÀ DESSINÉE', 'Admission école — déjà en ordinateur')
  deskShot(s, img('admission-desktop.png'), 0.4, 1.42, 8.15, 5.35, 'Mon projet — Admission + documents')
  noteBox(s, 8.75, 1.42, 4.15, 5.35,
    'Carte « Intégrer une école »',
    'Carte école : déjà large.\n\nLangues : mes cours + professeurs viennent d’être portés (boxed, sans artboard 1728 pour le hub ; grille Figma pour les profs).\n\nRestent téléphone : suivi orientation, suivi logement, créneau, certification, visio.',
  )
  footer(s, 13)
}

// ── 12. Mon projet langues ─────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 6  ·  SUIVI DES COURS', 'Mes cours et professeurs sont en ordinateur — le reste non')
  const w = 2.15
  const y = 1.5
  step(s, 0.35, y, w, 1.15, 'Mes cours', 'desktop boxed\n+ état vide', 'green')
  arrow(s, 2.5, y + 0.35)
  step(s, 2.82, y, w, 1.15, 'Professeur', 'grille + vide\nbranchés', 'green')
  arrow(s, 4.97, y + 0.35)
  step(s, 5.29, y, w, 1.15, 'Créneau', 'planifier', 'red')
  arrow(s, 7.44, y + 0.35)
  step(s, 7.76, y, w, 1.15, 'Certification', 'test final', 'red')
  arrow(s, 9.91, y + 0.35)
  step(s, 10.23, y, w, 1.15, 'Visio', 'séance Zoom', 'red')

  noteBox(s, 0.4, 2.95, 6.2, 3.8,
    'Déjà portés (sans tout redessiner)',
    'Mes cours : cadre boxed, vide « Aucun cours de langue », hub si achat.\n\nProfesseurs : vide « Aucun professeur disponible » + grille 5 cartes (Figma 601:2406). Pas de fiche coach 617:662.',
    'navy',
  )
  noteBox(s, 6.85, 2.95, 6.05, 3.8,
    'Encore à concevoir',
    'Créneau (aucun créneau = encore le vide téléphone), certification, visio Zoom.\n\nCe sont les trois écrans large restants du suivi langues.',
    'red',
  )
  footer(s, 14)
}

// ── 12b. Professeurs — maquette déjà là ────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 6  ·  MAQUETTE DÉJÀ DESSINÉE', 'Choix du professeur + profil du coach')
  deskShot(s, img('profs-desktop.png'), 0.3, 1.4, 6.55, 4.78, 'Grille « Nos professeurs »  ·  Figma 1728')
  deskShot(s, img('coach-desktop.png'), 7.05, 1.4, 5.9, 3.68, 'Profil du coach  ·  Figma 1728')
  noteBox(s, 7.05, 5.3, 5.9, 1.5,
    'Grille : branchée  ·  Coach : encore à brancher',
    'La liste professeurs (plein + vide) est en ligne. La fiche coach 617:662 n’a pas de route : on choisit le prof puis on va au créneau.',
  )
  footer(s, 15)
}

// ── 13. Mon projet orientation + logement ──────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 6  ·  LES DEUX AUTRES CARTES', 'Orientation et logement — suivi encore téléphone')
  phoneShot(s, img('mp-orientation-mobile.png'), 0.5, 1.5, 5.15, 'Ma progression orientation\n/mon-projet/orientation', 'red')
  noteBox(s, 3.4, 1.5, 9.4, 2.4,
    'Orientation — /mon-projet/orientation',
    'Bilan, jalons, PDF du test. Aucun artboard ordinateur. C’est ce que voit l’utilisateur après avoir payé une formule d’orientation, en cliquant la carte du hub.',
    'red',
  )
  noteBox(s, 3.4, 4.15, 9.4, 2.5,
    'Logement — /mon-projet/logement',
    'Chronologie + formule achetée (« Ma progression logement »). Aucun artboard ordinateur. Même logique : acheté en large, suivi en téléphone.\n\nLot restant : ces deux suivis + créneau / certification / visio. (Mes cours et professeurs sont faits.)',
    'red',
  )
  footer(s, 16)
}

// ── 14. Messages ───────────────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'PARCOURS 7  ·  MESSAGES', 'Vient d’être porté — pas de maquette Figma 1728')
  const w = 3.6
  step(s, 0.5, 1.6, w, 1.2, 'Mes messages', '/messages  ·  déjà desktop', 'green')
  arrow(s, 4.1, 1.98)
  step(s, 4.42, 1.6, w, 1.2, 'Conversation', 'liste + fil, plus de feuille mobile', 'green')
  arrow(s, 8.02, 1.98)
  step(s, 8.34, 1.6, w, 1.2, 'Répondre', 'formulaire Contact  ·  déjà desktop', 'green')
  noteBox(s, 0.5, 3.15, 12.3, 3.6,
    'Pour information, pas une commande',
    'L’écran ordinateur a été construit sans artboard Figma 1728 (comme le logement et les réglages) : cadre boxed, liste à gauche, conversation à droite, lien dans le menu de l’avatar.\n\nSi vous souhaitez une maquette Figma « officielle » a posteriori, on peut la demander. Ce n’est pas bloquant : la page est déjà utilisable.\n\nFAQ (/pages/faq) : encore le texte CMS dans un cadre téléphone. Basse priorité.',
    'navy',
  )
  footer(s, 17)
}

// ── 14b. États vides encore téléphone ──────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'ÉTATS VIDES', 'Aucun contenu : déjà large, ou encore le téléphone')
  const done = [
    ['Mes cours de langues', 'Aucun cours de langue', '/mon-projet/langues', 'desktop boxed'],
    ['Choix du professeur', 'Aucun professeur disponible', '/mon-projet/langues/…/professeur', 'desktop boxed'],
    ['Messages', 'Sélectionnez une conversation', '/messages', 'desktop boxed'],
  ]
  const todo = [
    ['Suivi orientation', 'Aucune orientation en cours', '/mon-projet/orientation'],
    ['Suivi logement', 'Aucun logement en cours', '/mon-projet/logement'],
    ['Créneau', 'Aucun créneau disponible', '/mon-projet/langues/…/planifier'],
  ]
  s.addText('Déjà un vide ordinateur', {
    x: 0.5, y: 1.4, w: 6, h: 0.32, fontSize: 14, fontFace: 'Calibri', color: GREEN, bold: true,
  })
  done.forEach((row, i) => {
    const y = 1.78 + i * 0.85
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 0.45, y, w: 6.1, h: 0.78, fill: { color: GREEN_BG }, line: { color: GREEN, width: 1 }, rectRadius: 0.06,
    })
    s.addText(row[0], {
      x: 0.6, y: y + 0.06, w: 5.8, h: 0.28, fontSize: 13, fontFace: 'Calibri', color: INK, bold: true,
    })
    s.addText(`${row[1]}   ·   ${row[2]}`, {
      x: 0.6, y: y + 0.36, w: 5.8, h: 0.32, fontSize: 11, fontFace: 'Calibri', color: MUTED,
    })
  })
  s.addText('Encore le QEmptyState téléphone dans le cadre large', {
    x: 6.85, y: 1.4, w: 6.1, h: 0.32, fontSize: 14, fontFace: 'Calibri', color: RED, bold: true,
  })
  todo.forEach((row, i) => {
    const y = 1.78 + i * 0.85
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 6.8, y, w: 6.1, h: 0.78, fill: { color: RED_BG }, line: { color: RED, width: 1 }, rectRadius: 0.06,
    })
    s.addText(row[0], {
      x: 6.95, y: y + 0.06, w: 5.8, h: 0.28, fontSize: 13, fontFace: 'Calibri', color: INK, bold: true,
    })
    s.addText(`${row[1]}   ·   ${row[2]}`, {
      x: 6.95, y: y + 0.36, w: 5.8, h: 0.32, fontSize: 11, fontFace: 'Calibri', color: MUTED,
    })
  })
  noteBox(s, 0.45, 4.5, 12.4, 2.35,
    'Hors commande Doungnan',
    'Pas de vide 1728 à dessiner pour /destinations, /langues/…/objectifs, /orientation/formules ni /offres/{langue} : ces étapes ne font pas partie du parcours ordinateur (navbar, landing FR, formules déjà sur la page).\n\nCertification et visio : tout l’écran est encore téléphone, pas seulement l’état vide.',
    'navy',
  )
  footer(s, 18)
}

// ── 15. Liste à maquetter ──────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'COMMANDE', 'À concevoir  ·  à brancher (maquette déjà là)')
  const items = [
    ['1', 'Landing Français', '/langues?langue=francais', 'Prototype à valider — formules déjà sur la page', 'amber'],
    ['2', 'Mes cours de langues', '/mon-projet/langues', 'Porté (hub + vide) — pas d’artboard 1728', 'green'],
    ['3', 'Choix du professeur', '/mon-projet/langues/…/professeur', 'Grille + vide branchés', 'green'],
    ['4', 'Profil du coach', 'fiche professeur', 'Maquette 1728 à brancher si on veut la fiche', 'green'],
    ['5', 'Choix du créneau', '/mon-projet/langues/…/planifier', 'À concevoir (y compris vide « aucun créneau »)', 'red'],
    ['6', 'Certification + visio', '/mon-projet/langues/…', 'À concevoir', 'red'],
    ['7', 'Suivi orientation', '/mon-projet/orientation', 'À concevoir (y compris vide)', 'red'],
    ['8', 'Suivi logement', '/mon-projet/logement', 'À concevoir (y compris vide)', 'red'],
    ['9', 'FAQ', '/pages/faq', 'Basse priorité — encore téléphone', 'red'],
    ['10', 'Hors commande', '/destinations · objectifs · /orientation/formules', 'Pas à dessiner (navbar / landing)', 'green'],
  ]
  items.forEach((it, i) => {
    const col = i < 5 ? 0 : 1
    const row = i % 5
    const x = 0.4 + col * 6.45
    const y = 1.42 + row * 1.02
    const tone = it[4]
    const fill = tone === 'green' ? GREEN_BG : tone === 'amber' ? AMBER_BG : RED_BG
    const line = tone === 'green' ? GREEN : tone === 'amber' ? AMBER : 'FECACA'
    const badge = tone === 'green' ? GREEN : tone === 'amber' ? AMBER : RED
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x, y, w: 6.25, h: 0.92,
      fill: { color: fill },
      line: { color: line, width: 1 },
      rectRadius: 0.07,
    })
    s.addShape(pptx.shapes.OVAL, {
      x: x + 0.12, y: y + 0.26, w: 0.4, h: 0.4, fill: { color: badge },
    })
    s.addText(it[0], {
      x: x + 0.12, y: y + 0.26, w: 0.4, h: 0.4, fontSize: 11, fontFace: 'Calibri', color: WHITE, align: 'center', valign: 'middle', bold: true,
    })
    s.addText(it[1], {
      x: x + 0.62, y: y + 0.08, w: 5.45, h: 0.36, fontSize: 14, fontFace: 'Calibri', color: INK, bold: true,
    })
    s.addText(`${it[2]}   ·   ${it[3]}`, {
      x: x + 0.62, y: y + 0.44, w: 5.45, h: 0.36, fontSize: 11, fontFace: 'Calibri', color: MUTED,
    })
  })
  footer(s, 19)
}

// ── 16. Décisions + suite ──────────────────────────────────────
{
  const s = pptx.addSlide()
  headerBar(s, 'POUR TRANCHER', 'Trois décisions, puis on enchaîne')
  const qs = [
    { n: 'A', t: 'Landing Français', d: 'On valide /langues?langue=francais (bandeau, niveaux, formules sur la page) pour l’étendre aux autres langues ? Ou on le reprend ?' },
    { n: 'B', t: 'Fiche coach', d: 'On branche la maquette 1728 « Profil du coach », ou on garde le flux actuel (liste → créneau) sans fiche dédiée ?' },
    { n: 'C', t: 'Lot restant Mon projet', d: 'On enchaîne les maquettes créneau, certification, visio, suivi orientation et suivi logement (y compris leurs états vides) ?' },
  ]
  qs.forEach((q, i) => {
    const y = 1.48 + i * 1.35
    s.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 0.45, y, w: 12.4, h: 1.22, fill: { color: WHITE }, line: { color: LINE, width: 1.25 }, rectRadius: 0.08,
    })
    s.addShape(pptx.shapes.OVAL, { x: 0.68, y: y + 0.36, w: 0.5, h: 0.5, fill: { color: NAVY } })
    s.addText(q.n, {
      x: 0.68, y: y + 0.36, w: 0.5, h: 0.5, fontSize: 16, fontFace: 'Calibri', color: WHITE, align: 'center', valign: 'middle', bold: true,
    })
    s.addText(q.t, {
      x: 1.4, y: y + 0.12, w: 11.1, h: 0.36, fontSize: 16, fontFace: 'Calibri', color: NAVY, bold: true,
    })
    s.addText(q.d, {
      x: 1.4, y: y + 0.5, w: 11.1, h: 0.58, fontSize: 14, fontFace: 'Calibri', color: INK,
    })
  })
  s.addText('Pas à dessiner : /destinations, objectifs, formules langues, /orientation/formules. Déjà en ligne : mes cours, professeurs, Messages. Ensuite : créneau, certification, visio, suivi orientation / logement.', {
    x: 0.5, y: 5.6, w: 12.3, h: 1.2, fontSize: 14, fontFace: 'Calibri', color: MUTED,
  })
  footer(s, 20)
}

await pptx.writeFile({ fileName: out })
console.log('Wrote', out)
