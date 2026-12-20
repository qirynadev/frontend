import type { H3Event } from 'h3'
import type { Article, Catalog, Course, Destination, LegalNoticeTexts, LivingDestination, Offer, OfferPage, Orientation, Page, SchoolSummary } from '~~/app/core/contracts'
import { createApiClient } from '~~/app/core/http/api-client'
import {
  toArticleList,
  toBannerList,
  toCourseList,
  toDestinationList,
  toDomainOfferPage,
  toHomeContent,
  toLanguageOfferPage,
  toLegalNoticeTexts,
  toLivingDestination,
  toLivingOfferPage,
  toMenu,
  toOfferList,
  toOrientation,
  toOrientationOfferPage,
  toPageList,
  toPartnerList,
  toSchoolSummary,
  toSiteSettings,
} from '~~/app/core/adapters'
import { ApiError } from '~~/app/core/http/errors'

/**
 * Source de données du BFF.
 *
 * **C'est le seul fichier à modifier quand l'API sera découpée.** Aujourd'hui il
 * télécharge `/all-data?lite=1` plus quatre endpoints annexes, adapte le tout
 * une fois, et garde le résultat en cache Nitro. Demain, `loadSnapshot`
 * appellera `/bootstrap`, `/destinations/{slug}` et `/pages/{slug}` — ni les
 * repositories, ni les pages ne bougeront.
 *
 * Endpoints réellement consommés aujourd'hui :
 *
 * | Endpoint            | Sert à                                     | Constat |
 * |---------------------|--------------------------------------------|---------|
 * | `/all-data?lite=1`  | menu, accueil, destinations, écoles, pages | ~1,1 Mo |
 * | `/courses`    | langues étrangères + paliers tarifaires    | 27 Ko   |
 * | `/livings`    | destinations logement + paliers tarifaires | -       |
 * | `/profilage`  | offre d'orientation                        | 5 Ko    |
 * | `/articles`   | actualités de l'accueil                    | vide    |
 *
 * Servis à l'unité depuis le 2026-09-11 (§21), en dehors de l'instantané — voir
 * la fin de ce fichier :
 *
 * | Endpoint                               | Sert à                    | Poids   |
 * |----------------------------------------|---------------------------|---------|
 * | `/schools/by-slug/{slug}`              | fiche école               | ~10 Ko  |
 * | `/schools/{id}/formations`             | onglet « Formations »     | ~5 Ko   |
 * | `/areas-of-studies/offer/by-slug/{slug}` | page d'offre de domaine | ~65 Ko  |
 *
 * Le dump reste nécessaire au menu, à l'accueil, aux listes de destinations et
 * d'écoles : les fiches en sont sorties, pas encore le reste.
 *
 * **Variante allégée (`?lite=1`, 2026-10-04)** : la variante complète pesait
 * 6,3 Mo pour 606 écoles, dont 82 % rien que pour `presentation`,
 * `points_forts`, `formations` et `details` de chaque école, que plus aucun
 * écran ne lit ici (fiche et formations passent par les routes à l'unité
 * ci-dessus). L'allégée les remplace par `excerpt` et `formation_count`, seuls
 * besoins des listes. Chaque processus Nitro et chaque langue la retéléchargent
 * et l'analysent toutes les 5 min : le gain se multiplie d'autant. Un
 * back-office qui ignorerait l'option renvoie la variante complète, que
 * `toSchoolSummary` sait lire aussi.
 * `/areas-of-studies/{id}` répond **500** : le rattachement école ↔ domaine
 * d'étude est donc indisponible (cf. LOT-4.md § Limites).
 */

export interface CatalogSnapshot {
  catalog: Catalog
  destinations: Destination[]
  /** Écoles en version liste. La fiche complète passe par `/schools/by-slug/{slug}`. */
  schools: SchoolSummary[]
  offers: Offer[]
  pages: Page[]
  courses: Course[]
  /** Destinations logement disponibles — voir `server/api/bff/livings/index.get.ts`. */
  livings: LivingDestination[]
  offerPages: OfferPage[]
  orientation: Orientation | null
  articles: Article[]
  legalNotice: LegalNoticeTexts
}

function apiClient(event: H3Event, locale: string) {
  const config = useRuntimeConfig(event)
  return createApiClient({
    baseUrl: config.apiBaseUrl,
    timeoutMs: config.apiTimeout,
    locale,
  })
}

async function loadSnapshot(event: H3Event, locale: string): Promise<CatalogSnapshot> {
  const client = apiClient(event, locale)
  const flagBase = useRuntimeConfig(event).apiBaseUrl

  // AUJOURD'HUI : un dump monolithique plus cinq appels annexes.
  // DEMAIN : `client.request('/bootstrap')` seul.
  const [raw, rawCourses, rawLivings, rawOrientation, rawOrientationFormulas, rawArticles, rawLegalNotice] = await Promise.all([
    client.request<Record<string, unknown>>('/all-data', { query: { lite: 1 } }),
    // Ceux-là ne doivent pas faire tomber la page d'accueil s'ils échouent :
    // le catalogue principal suffit à rendre l'essentiel du site.
    client.request<unknown>('/courses').catch(() => []),
    client.request<unknown>('/livings').catch(() => []),
    client.request<unknown>('/profilage').catch(() => null),
    // Paliers tarifaires de l'orientation — endpoint séparé, contrairement aux
    // langues/logements où les formules vivent déjà sous `/profilage`.
    client.request<unknown>('/profilage/formulas').catch(() => []),
    client.request<unknown>('/articles').catch(() => []),
    client.request<unknown>('/legal-notice').catch(() => null),
  ])

  const destinations = toDestinationList(raw.schoolSheets, flagBase)
  const offers = toOfferList(raw.offers)
  const pages = toPageList(raw.pages)
  const courses = toCourseList(rawCourses)
  const livings: LivingDestination[] = (Array.isArray(rawLivings) ? rawLivings.map(toLivingDestination) : [])
    .filter((destination) => destination.slug !== '')

  // Les quatre formes tarifaires de l'API convergent vers un seul contrat.
  const offerPages: OfferPage[] = [
    ...(Array.isArray(rawCourses) ? rawCourses.map(toLanguageOfferPage) : []),
    ...(Array.isArray(raw.offers) ? raw.offers.map(toDomainOfferPage) : []),
    ...(Array.isArray(rawLivings) ? rawLivings.map(toLivingOfferPage) : []),
    ...(rawOrientation ? [toOrientationOfferPage(rawOrientation, rawOrientationFormulas)] : []),
  ].filter((page) => page.slug !== '' && page.tiers.length > 0)

  const schools: SchoolSummary[] = []
  for (const sheet of Array.isArray(raw.schoolSheets) ? raw.schoolSheets : []) {
    const sheetRecord = (sheet ?? {}) as Record<string, unknown>
    const destinationSlug = typeof sheetRecord.slug === 'string' ? sheetRecord.slug : ''
    for (const school of Array.isArray(sheetRecord.schools) ? sheetRecord.schools : []) {
      const adapted = toSchoolSummary(school, destinationSlug, flagBase)
      if (adapted.id !== '' && adapted.slug !== '') schools.push(adapted)
    }
  }

  const catalog: Catalog = {
    menu: toMenu(raw.menu),
    settings: toSiteSettings(raw.settings),
    home: toHomeContent(raw.homeData),
    banners: toBannerList(raw.banners),
    partners: toPartnerList(raw.partners),
    // Le catalogue d'amorçage ne transporte que les résumés : pas d'écoles.
    destinations: destinations.map(({ schools: _s, description: _d, seo: _seo, stats: _st, ...summary }) => summary),
    offers: offers.map(({ id, slug, title, heroTitle, badgeLabel, icon, price }) => ({
      id,
      slug,
      title,
      heroTitle,
      badgeLabel,
      icon,
      price,
    })),
    pages: pages.map(({ id, slug, title }) => ({ id, slug, title })),
    courses: courses.map(({ description: _d, levels: _l, seo: _seo, ...summary }) => summary),
  }

  return { catalog, destinations, schools, offers, pages, courses, livings, offerPages, orientation: toOrientation(rawOrientation), articles: toArticleList(rawArticles), legalNotice: toLegalNoticeTexts(rawLegalNotice) }
}

/**
 * Version mise en cache.
 *
 * Sans elle, chaque rendu de page retéléchargerait le dump. La clé inclut la
 * langue : le back-office sert un contenu différent selon l'en-tête `lang`.
 */
export const cachedSnapshot = defineCachedFunction(loadSnapshot, {
  name: 'qiryna',
  group: 'catalog',
  getKey: (_event: H3Event, locale: string) => locale,
  // Sert la version périmée pendant qu'on la rafraîchit : une lenteur de l'API
  // ne se transforme pas en page blanche.
  swr: true,
  maxAge: 300,
  staleMaxAge: 3600,
})

export async function getSnapshot(event: H3Event): Promise<CatalogSnapshot> {
  return getSnapshotFor(event, readLocale(event))
}

/**
 * Instantané d'une langue **explicite**, pas celle de la requête.
 *
 * Sert à `server/utils/slug-locale.ts`, qui doit comparer les deux langues
 * pour retrouver une entité dont l'URL porte le slug de l'autre : le
 * back-office traduit les slugs (`chine` / `china`), un lien français ouvert
 * sous `/en/**` ne désigne donc rien dans l'instantané anglais.
 */
export async function getSnapshotFor(event: H3Event, locale: string): Promise<CatalogSnapshot> {
  try {
    return await cachedSnapshot(event, locale)
  }
  catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (!/malformed data/i.test(message)) throw error
    console.warn('[qiryna:catalog] cache corrompu, rechargement', locale)
    try {
      const storage = useStorage('cache')
      const keys = await storage.getKeys()
      await Promise.all(
        keys
          .filter(key => key.includes('catalog') || key.includes('qiryna'))
          .map(key => storage.removeItem(key)),
      )
    }
    catch {
      /* le rechargement ci-dessous suffit si la purge échoue */
    }
    return loadSnapshot(event, locale)
  }
}

/** Langue demandée : `?lang=`, puis l'en-tête `lang`, puis le français. */
export function readLocale(event: H3Event): string {
  const query = getQuery(event).lang
  if (typeof query === 'string' && /^[a-z]{2}$/i.test(query)) return query.toLowerCase()
  const header = getHeader(event, 'lang')
  if (typeof header === 'string' && /^[a-z]{2}$/i.test(header)) return header.toLowerCase()
  return 'fr'
}

/**
 * Entités servies à l'unité — directives-backend §21, sorties de `/all-data`.
 *
 * Même politique de cache que le dump (5 min, périmé servi jusqu'à 1 h pendant
 * le rafraîchissement) : sans elle, chaque fiche paierait l'aller-retour vers
 * l'API — 0,5 à 0,9 s mesurés depuis la recette le 2026-09-11 — là où le dump
 * répondait depuis la mémoire.
 *
 * Un 404 est mis en cache comme n'importe quelle réponse (`null`) : une URL
 * inexistante rappelée en boucle ne retape pas l'API. Une panne, elle, n'est
 * jamais mise en cache : elle remonte à la route appelante, qui décide d'un
 * repli (l'offre de domaine retombe sur le dump en cache ; la fiche école ne
 * le peut plus depuis la variante allégée, qui n'en porte pas le contenu).
 */

/** Forme d'un slug produit par `str()->slug()` côté Laravel. Filtre les URL fantaisistes avant tout appel réseau. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isPlausibleSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 150 && SLUG_PATTERN.test(slug)
}

async function requestOrNull<T>(event: H3Event, locale: string, path: string, query?: Record<string, string>): Promise<T | null> {
  try {
    return await apiClient(event, locale).request<T>(path, query ? { query } : {})
  }
  catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

const UNIT_CACHE = { name: 'qiryna', swr: true, maxAge: 300, staleMaxAge: 3600 } as const

/**
 * Fiche école brute : `GET /schools/by-slug/{slug}`, même forme qu'une entrée de `schoolSheets[*].schools[*]`.
 *
 * Une école enseignée dans deux domaines a deux fiches de même titre, donc de
 * même slug (plan IA, lot 7, back-office 2026-10-19). `destination` (slug du
 * pays) et `domaine` (slug du titre du domaine) désignent la bonne : l'API
 * ignore un critère sans correspondance, et sans critère renvoie la fiche
 * d'avant. Les deux entrent dans la clé de cache : sans eux, la première fiche
 * mise en cache serait servie pour tous les domaines.
 */
export const cachedSchoolBySlug = defineCachedFunction(
  (event: H3Event, locale: string, slug: string, destination = '', domaine = '') =>
    requestOrNull<Record<string, unknown>>(
      event,
      locale,
      `/schools/by-slug/${encodeURIComponent(slug)}`,
      schoolBySlugQuery(destination, domaine),
    ),
  {
    ...UNIT_CACHE,
    group: 'school',
    getKey: (_event: H3Event, locale: string, slug: string, destination = '', domaine = '') =>
      `${locale}:${slug}:${destination}:${domaine}`,
  },
)

/** Paramètres de `GET /schools/by-slug/{slug}`, sans les critères vides. */
export function schoolBySlugQuery(destination: string, domaine: string): Record<string, string> | undefined {
  const query: Record<string, string> = {}
  if (destination !== '') query.destination = destination
  if (domaine !== '') query.domaine = domaine
  return Object.keys(query).length > 0 ? query : undefined
}

/** Formations brutes d'une école — `GET /schools/{id}/formations` (§12). */
export const cachedSchoolFormations = defineCachedFunction(
  (event: H3Event, locale: string, schoolId: string) =>
    requestOrNull<unknown>(event, locale, `/schools/${encodeURIComponent(schoolId)}/formations`),
  { ...UNIT_CACHE, group: 'formations', getKey: (_event: H3Event, locale: string, schoolId: string) => `${locale}:${schoolId}` },
)

/**
 * Domaines d'étude bruts d'une destination - `GET /areas-of-studies/by-country/{schoolFileId}`.
 *
 * Mis en cache comme les autres entités à l'unité, pour deux raisons : la
 * route `destinations/{slug}/areas` le rappelait à chaque requête, et
 * `server/utils/slug-locale.ts` a besoin de la liste de l'AUTRE langue pour
 * traduire `?domaine=` - sans cache, cette traduction coûterait un
 * aller-retour vers l'API sur chaque liste d'écoles.
 *
 * Seuls `id` et `slug` servent à la traduction ; le décompte d'écoles, lui,
 * reste calculé par la route, qui interroge un endpoint différent.
 */
export const cachedAreasByCountry = defineCachedFunction(
  (event: H3Event, locale: string, schoolFileId: string) =>
    requestOrNull<unknown>(
      event,
      locale,
      `/areas-of-studies/by-country/${encodeURIComponent(schoolFileId)}`,
      { include_mba: '1' },
    ),
  { ...UNIT_CACHE, group: 'areas', getKey: (_event: H3Event, locale: string, schoolFileId: string) => `${locale}:${schoolFileId}` },
)

/** Offre de domaine brute — `GET /areas-of-studies/offer/by-slug/{slug}`, même forme qu'une entrée de `offers[*]`. */
export const cachedDomainOfferBySlug = defineCachedFunction(
  (event: H3Event, locale: string, slug: string) =>
    requestOrNull<Record<string, unknown>>(event, locale, `/areas-of-studies/offer/by-slug/${encodeURIComponent(slug)}`),
  { ...UNIT_CACHE, group: 'offer', getKey: (_event: H3Event, locale: string, slug: string) => `${locale}:${slug}` },
)

/** Base des drapeaux et médias, telle que la passe `loadSnapshot` aux adapters. */
export function mediaBase(event: H3Event): string {
  return useRuntimeConfig(event).apiBaseUrl
}
