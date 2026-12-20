import type { TranslatedKind } from '~/config/translated-slug-routes'
import { bffFetch } from '../http/client'

/**
 * Slugs d'une même entité dans chaque langue, calculés par le BFF, qui seul
 * tient les deux instantanés du catalogue.
 *
 * Alimente `useTranslatedRouteParams()` : balises `hreflang` justes, et
 * sélecteur de langue qui vise la bonne adresse du premier coup.
 */
export const slugRepo = {
  byLocale(kind: TranslatedKind, slug: string, locale?: string): Promise<Record<string, string>> {
    return bffFetch<Record<string, string>>('/slugs', { query: { kind, slug }, locale })
  },
}
