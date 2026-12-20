import type { H3Event } from 'h3'
import type { TranslatedKind } from '~~/app/config/translated-slug-routes'
import { LOCALES } from '~~/app/config/translated-slug-routes'
import type { CatalogSnapshot } from './catalog'

/**
 * Slugs traduits : retrouver une entité quand l'URL porte le slug de l'autre
 * langue.
 *
 * Le back-office traduit les slugs en même temps que les titres
 * (`chine` / `china`, `royaume-uni` / `united-kingdom`, `anglais` / `english`).
 * Une URL française ouverte sous `/en/**` ne désigne donc **rien** dans
 * l'instantané anglais, et inversement : c'est ce qui renvoyait « Page not
 * found » sur `/en/destinations/royaume-uni` (signalé le 2026-12-20). Seuls
 * `france` et `canada` s'en sortaient, leurs deux écritures étant identiques.
 *
 * `server/middleware/slug-locale.ts` s'en sert pour rediriger l'URL entrante
 * (301) vers le slug de la langue demandée : un lien partagé, un favori ou
 * une adresse déjà indexée retombent ainsi sur leurs pieds. Le changement de
 * langue depuis le site ne passe pas par le serveur (navigation côté client)
 * et est traité à part, par `app/composables/useLocaleSwitch.ts`.
 *
 * Rien à changer côté back-office : les deux instantanés sont déjà en cache
 * (5 min, un par langue), la correspondance se fait sur l'identifiant, qui
 * lui ne se traduit pas.
 */

/** Couples `[clé stable entre langues, slug de cette langue]`. */
function entries(snapshot: CatalogSnapshot, kind: TranslatedKind): Array<[string, string]> {
  switch (kind) {
    /**
     * Le créneau `/destinations/{slug}/**` accueille deux choses : un pays, et
     * une **zone MBA** (`afrique` / `africa`), qui vit dans le menu et pas
     * dans la liste des destinations - voir `destinations/[slug]/ecoles`. Les
     * clés sont préfixées pour qu'un identifiant de zone (« 1 », « 2 »…) ne
     * puisse jamais rencontrer celui d'une fiche pays.
     */
    case 'destination':
      return [
        ...snapshot.destinations.map((item): [string, string] => [`pays:${item.id}`, item.slug]),
        ...snapshot.catalog.menu.mba.entries.map((item): [string, string] => [`zone:${item.id}`, item.slug]),
      ]
    case 'course':
      return snapshot.courses.map((item) => [item.id, item.slug])
    /**
     * `/offres/{slug}`, `/logement/{slug}` et `/langues/{slug}` tapent tous
     * dans `offerPages`, qui mélange domaines, langues, logements et
     * orientation : `serviceId` seul peut se répéter d'une famille à l'autre,
     * il est donc préfixé par `kind`.
     */
    case 'offer':
      return snapshot.offerPages.map((item) => [`${item.kind}:${item.serviceId}`, item.slug])
  }
}

/**
 * Slug valide dans `locale` pour une URL qui porte celui d'une autre langue.
 * `null` si le slug est déjà le bon, ou si aucune langue ne le connaît.
 *
 * Ne lève jamais sur l'instantané de l'autre langue : une panne de ce côté-là
 * ne doit pas emporter une page qui, elle, s'est chargée.
 */
export async function translatedSlug(
  event: H3Event,
  kind: TranslatedKind,
  slug: string,
  locale: string,
): Promise<string | null> {
  if (!isPlausibleSlug(slug)) return null

  const here = entries(await getSnapshotFor(event, locale), kind)
  // Déjà bon dans la langue demandée : rien à faire, et surtout pas de
  // chargement de l'instantané de l'autre langue.
  if (here.some(([, value]) => value === slug)) return null

  for (const other of LOCALES) {
    if (other === locale) continue
    const foreign = await lookup(event, kind, other, ([, value]) => value === slug)
    if (!foreign) continue
    const match = here.find(([key]) => key === foreign[0])
    if (match && match[1] !== slug) return match[1]
  }
  return null
}

async function lookup(
  event: H3Event,
  kind: TranslatedKind,
  locale: string,
  predicate: (entry: [string, string]) => boolean,
): Promise<[string, string] | null> {
  try {
    return entries(await getSnapshotFor(event, locale), kind).find(predicate) ?? null
  }
  catch (error) {
    console.warn(`[qiryna:slug-locale] instantané « ${locale} » indisponible`, error)
    return null
  }
}
