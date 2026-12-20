import { resolveDestinationApiSlug } from '~~/app/config/destination-slugs'
import { findTranslatedSlugRoute, translatedTarget } from '~~/app/config/translated-slug-routes'

/**
 * Une adresse qui porte le slug de l'autre langue est redirigée (301) vers
 * celui de la langue demandée - voir `server/utils/slug-locale.ts` pour le
 * pourquoi, et `app/config/translated-slug-routes.ts` pour les familles
 * d'adresses concernées.
 *
 * Ici plutôt que dans les pages : un seul endroit couvre `/destinations/**`,
 * `/offres/**`, `/logement/**` et `/langues/**` quelle que soit la
 * profondeur, et vaut aussi bien pour un lien partagé que pour une adresse
 * déjà indexée.
 *
 * Le filtre `?domaine=` est traduit dans la même foulée : il est traduit lui
 * aussi (`ingenierie` / `engineering`), et un seul 301 remet le chemin ET le
 * filtre d'aplomb.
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

  const domaine = new URLSearchParams(search).get('domaine') ?? ''

  let traduit: string | null = null
  let domaineTraduit: string | null = null
  try {
    traduit = await translatedSlug(event, cible.kind, recherche, cible.locale)
    if (domaine !== '' && cible.kind === 'destination') {
      // Le domaine se lit sous la destination : prendre celle d'arrivée,
      // sinon on chercherait les domaines d'un pays qui n'existe pas dans
      // cette langue.
      domaineTraduit = await translatedAreaSlug(event, traduit ?? recherche, domaine, cible.locale)
    }
  }
  catch (error) {
    // Une panne de l'API ne doit pas transformer une page en redirection
    // hasardeuse : on laisse la page se charger, ou afficher son propre 404.
    console.warn('[qiryna:slug-locale] résolution impossible', rawPath, error)
    return
  }

  const destination = translatedTarget(cible, search, traduit, domaineTraduit)
  if (!destination) return

  return sendRedirect(event, destination, 301)
})
