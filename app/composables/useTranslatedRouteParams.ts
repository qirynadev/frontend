import { findTranslatedSlugRoute } from '~/config/translated-slug-routes'
import { slugRepo } from '~/core/repositories'

/**
 * Annonce à `@nuxtjs/i18n` le slug de la page dans CHAQUE langue.
 *
 * Sans cela, `useLocaleHead` (posé par `app.vue`) reprend le slug de la
 * langue courante pour les deux : `/destinations/chine` se déclarait
 * lui-même comme sa propre version anglaise, et `/en/destinations/china`
 * annonçait `.../destinations/china`, une adresse qui n'existe pas en
 * français. Les deux balises `hreflang` étaient donc fausses, et
 * `switchLocalePath` visait la mauvaise adresse.
 *
 * Appelé une seule fois, depuis `app.vue` : la liste des pages concernées
 * vient de `findTranslatedSlugRoute`, donc une nouvelle famille d'adresses
 * est couverte sans toucher à un seul écran. Les pages sans slug traduisible
 * ne déclenchent aucune requête.
 *
 * Renvoie la promesse pour qu'`app.vue` l'attende AVANT d'appeler
 * `useLocaleHead` : au rendu serveur ce dernier calcule les alternates une
 * fois pour toutes, il doit donc déjà connaître la carte. Côté client il se
 * recalcule et retrouve la bonne valeur de lui-même, mais un robot ne lit
 * que le premier HTML.
 */
export function useTranslatedRouteParams(): Promise<void> {
  const route = useRoute()
  const { locale } = useI18n()
  const setI18nParams = useSetI18nParams()

  const cible = computed(() => findTranslatedSlugRoute(route.path))

  const resultat = useAsyncData(
    // Une clé par couple entité + langue : sans elle, la carte de la page
    // précédente resservirait à la suivante.
    () => `slugs-${locale.value}-${cible.value?.kind ?? ''}-${cible.value?.slug ?? ''}`,
    () => {
      const valeur = cible.value
      if (!valeur) return Promise.resolve<Record<string, string>>({})
      return slugRepo.byLocale(valeur.kind, valeur.slug, locale.value)
        // Une carte indisponible ne doit pas faire tomber la page : on
        // retombe sur le comportement par défaut d'`useLocaleHead`.
        .catch(() => ({}))
    },
    { watch: [cible, locale], default: (): Record<string, string> => ({}) },
  )

  function appliquer(): void {
    const carte = resultat.data.value
    if (!carte || Object.keys(carte).length === 0) return
    setI18nParams(Object.fromEntries(Object.entries(carte).map(([code, slug]) => [code, { slug }])))
  }

  // Navigations côté client : la carte change sans nouveau rendu serveur.
  if (import.meta.client) watch(resultat.data, appliquer, { immediate: true })

  return resultat.then(appliquer)
}
