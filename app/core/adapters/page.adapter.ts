import type { FaqEntry, Page } from '../contracts'
import { toSeo } from './common.adapter'
import { asArray, asRecord, dedupeBySlug, html, str } from './primitives'

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * La FAQ n'est pas du HTML : l'éditeur dédié du back-office
 * (`PageController::updateFaq`) l'enregistre en JSON
 * `[{ "question": "…", "answer": "<p>…</p>" }]`. Liste vide si le contenu
 * n'a pas cette forme : il est alors traité comme du HTML ordinaire.
 *
 * Le numéro saisi devant la question (« 3. Comment… ») est retiré : la liste se
 * filtre, il n'aurait plus de suite.
 */
function toFaq(content: string): FaqEntry[] {
  const trimmed = content.trim()
  if (!trimmed.startsWith('[')) return []
  let items: unknown
  try {
    items = JSON.parse(trimmed)
  }
  catch {
    return []
  }
  return asArray(items)
    .map((item) => ({
      question: str(item, 'question').replace(/^\d+\s*[.)]\s*/, ''),
      answer: html(item, 'answer'),
    }))
    .filter((entry) => entry.question !== '')
}

export function toPage(raw: unknown): Page {
  const source = asRecord(raw)
  const title = str(source, 'title')
  const faq = toFaq(str(source, 'content'))
  // Les mêmes questions en HTML, pour la description de référencement.
  const content = faq.length > 0
    ? faq.map((entry) => `<h2>${escapeText(entry.question)}</h2>${entry.answer}`).join('')
    : html(source, 'content')

  return {
    id: str(source, 'id'),
    slug: str(source, 'slug'),
    title,
    content,
    faq,
    seo: toSeo(source, title, content),
  }
}

export function toPageList(raw: unknown): Page[] {
  const pages = (Array.isArray(raw) ? raw : [])
    .map(toPage)
    .filter((page) => page.id !== '' && page.slug !== '')

  return dedupeBySlug(pages, 'pages éditoriales')
}
