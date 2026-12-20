import type { TranslatedKind } from '~~/app/config/translated-slug-routes'
import { TRANSLATED_SLUG_FAMILIES } from '~~/app/config/translated-slug-routes'

/**
 * Slugs d'une même entité dans chaque langue : `{ fr: 'chine', en: 'china' }`.
 *
 * Sert à `useTranslatedRouteParams()`, donc aux balises `hreflang` et au
 * sélecteur de langue. Rien d'autre ne peut le calculer : le back-office ne
 * sert qu'une langue à la fois, et seul le BFF tient les deux instantanés.
 *
 * Objet vide quand l'entité est inconnue - la page garde alors le
 * comportement par défaut d'`useLocaleHead`, qui reprend le slug tel quel.
 * Une réponse plutôt qu'un 404 : l'appel est systématique sur ces pages, un
 * 404 remplirait les journaux pour une absence parfaitement normale.
 */
export default defineEventHandler(async (event): Promise<Record<string, string>> => {
  const query = getQuery(event)
  const slug = typeof query.slug === 'string' ? query.slug : ''
  const kind = typeof query.kind === 'string' ? query.kind : ''

  const connus = new Set<string>(Object.values(TRANSLATED_SLUG_FAMILIES))
  if (!connus.has(kind) || !isPlausibleSlug(slug)) return {}

  setResponseHeader(event, 'cache-control', PUBLIC_CONTENT_CACHE)
  return (await slugsByLocale(event, kind as TranslatedKind, slug, readLocale(event))) ?? {}
})
