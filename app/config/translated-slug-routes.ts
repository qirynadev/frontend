/**
 * Les adresses dont un segment est un slug **traduit** par le back-office.
 *
 * `chine` / `china`, `royaume-uni` / `united-kingdom`, `anglais` / `english` :
 * le back-office traduit le slug en même temps que le titre. Une adresse
 * française ouverte sous `/en/**` ne désigne donc rien côté anglais, d'où le
 * « Page not found » de `/en/destinations/royaume-uni` (2026-12-20) - seuls
 * `france` et `canada`, identiques dans les deux langues, s'en sortaient.
 *
 * Cette table est lue des deux côtés :
 * - `server/middleware/slug-locale.ts` redirige l'adresse entrante (301) ;
 * - `app/composables/useLocaleSwitch.ts` force un vrai chargement de page au
 *   changement de langue sur ces adresses, pour que la redirection s'applique
 *   - une navigation côté client ne passerait pas par le serveur.
 *
 * Y ajouter une famille, c'est couvrir les deux d'un coup.
 */

/** Les langues du site - `i18n.locales` dans `nuxt.config.ts`. */
export const LOCALES = ['fr', 'en'] as const

/** Langue sans préfixe d'URL - `i18n.defaultLocale` dans `nuxt.config.ts`. */
export const DEFAULT_LOCALE = 'fr'

/** Entités dont le slug apparaît dans une URL publique et change avec la langue. */
export type TranslatedKind = 'destination' | 'course' | 'offer'

/**
 * Premier segment d'URL → entité dont le **deuxième** segment porte le slug.
 *
 * `/langues/{langue}/objectifs` lit `courses` ; `/offres/{slug}` et
 * `/logement/{pays}/**` lisent `offerPages`, qui reprend les mêmes slugs de
 * langue : les deux familles restent cohérentes.
 *
 * Les écoles n'y sont pas : leur slug vient d'un nom propre
 * (`tsinghua-university-school-of-law`), identique dans les deux langues -
 * vérifié sur le catalogue le 2026-12-20. Seul le pays qui les précède dans
 * l'URL se traduit, et il est déjà couvert par `destinations`.
 */
export const TRANSLATED_SLUG_FAMILIES: Record<string, TranslatedKind> = {
  destinations: 'destination',
  langues: 'course',
  offres: 'offer',
  logement: 'offer',
}

export interface TranslatedSlugRoute {
  /** Langue déduite du préfixe d'URL. */
  locale: string
  /** Segments **sans** le préfixe de langue. */
  segments: string[]
  /** Position du slug traduisible dans `segments`. */
  index: number
  slug: string
  kind: TranslatedKind
}

/**
 * Décompose un chemin quand il porte un slug traduisible. `null` sinon - y
 * compris pour le BFF, les ressources de build et les fichiers de `public/`.
 */
export function findTranslatedSlugRoute(path: string): TranslatedSlugRoute | null {
  if (path.startsWith('/api/') || path.startsWith('/_') || path.includes('.')) return null

  const segments = path.split('/').filter((segment) => segment !== '')
  const locale = (LOCALES as readonly string[]).includes(segments[0] ?? '') ? segments.shift()! : DEFAULT_LOCALE

  const kind = TRANSLATED_SLUG_FAMILIES[segments[0] ?? '']
  const slug = segments[1]
  if (!kind || !slug) return null

  return { locale, segments, index: 1, slug, kind }
}

/**
 * Adresse de remplacement quand le slug du chemin, le filtre `?domaine=`, ou
 * les deux, portent la traduction de l'autre langue. `null` quand il n'y a
 * rien à corriger : la page est alors servie telle quelle, sans redirection.
 *
 * Le reste de la requête est conservé mot pour mot : la pagination et les
 * filtres secondaires survivent au changement de langue.
 */
export function translatedTarget(
  route: TranslatedSlugRoute,
  search: string,
  slug: string | null,
  domaine: string | null,
): string | null {
  if (!slug && !domaine) return null

  const segments = [...route.segments]
  if (slug) segments[route.index] = slug

  const parametres = new URLSearchParams(search)
  if (domaine) parametres.set('domaine', domaine)

  const prefixe = route.locale === DEFAULT_LOCALE ? '' : `/${route.locale}`
  const query = parametres.toString()

  return `${prefixe}/${segments.join('/')}${query === '' ? '' : `?${query}`}`
}
