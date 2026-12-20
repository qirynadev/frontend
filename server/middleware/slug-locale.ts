import { resolveDestinationApiSlug } from '~~/app/config/destination-slugs'
import { DEFAULT_LOCALE, findTranslatedSlugRoute } from '~~/app/config/translated-slug-routes'

/**
 * Une adresse qui porte le slug de l'autre langue est redirigée (301) vers
 * celui de la langue demandée — voir `server/utils/slug-locale.ts` pour le
 * pourquoi, et `app/config/translated-slug-routes.ts` pour les familles
 * d'adresses concernées.
 *
 * Ici plutôt que dans les pages : un seul endroit couvre `/destinations/**`,
 * `/offres/**`, `/logement/**` et `/langues/**` quelle que soit la
 * profondeur, et vaut aussi bien pour un lien partagé que pour une adresse
 * déjà indexée.
 *
 * 301 plutôt que 302 : la traduction d'un slug est définitive, et une seule
 * adresse par langue doit rester indexée.
 */
export default defineEventHandler(async (event) => {
  if (isInternalRequest(event.node.req)) return
  if (event.method !== 'GET' && event.method !== 'HEAD') return

  const [rawPath = '/', search = ''] = event.path.split('?')
  const cible = findTranslatedSlugRoute(rawPath)
  if (!cible) return

  /**
   * Les alias de maquette (`angleterre`, `usa`) ne sont dans aucun
   * instantané : sans cette résolution, `/en/destinations/angleterre` ne
   * serait reconnu par personne et finirait en 404, là où sa version
   * française s'affiche. Résolu pour **chercher** seulement : un alias déjà
   * valide dans sa langue reste une adresse acceptée, comme avant.
   */
  const recherche = cible.kind === 'destination' ? resolveDestinationApiSlug(cible.slug) : cible.slug

  let traduit: string | null = null
  try {
    traduit = await translatedSlug(event, cible.kind, recherche, cible.locale)
  }
  catch (error) {
    // Une panne de l'API ne doit pas transformer une page en redirection
    // hasardeuse : on laisse la page se charger, ou afficher son propre 404.
    console.warn('[qiryna:slug-locale] résolution impossible', rawPath, error)
    return
  }
  if (!traduit) return

  const segments = [...cible.segments]
  segments[cible.index] = traduit
  const prefixe = cible.locale === DEFAULT_LOCALE ? '' : `/${cible.locale}`

  return sendRedirect(event, `${prefixe}/${segments.join('/')}${search ? `?${search}` : ''}`, 301)
})
