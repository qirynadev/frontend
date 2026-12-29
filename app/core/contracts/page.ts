import type { SeoMeta } from './common'

/** Page éditoriale (CGU, cookies, FAQ, politique de confidentialité). */
export interface PageSummary {
  id: string
  slug: string
  title: string
}

export interface FaqEntry {
  question: string
  /** HTML administré, assaini. */
  answer: string
}

export interface Page extends PageSummary {
  /** HTML administré côté back-office. */
  content: string
  /** Questions de la page FAQ, dans l'ordre du back-office ; vide pour les autres pages. */
  faq: FaqEntry[]
  seo: SeoMeta
}
