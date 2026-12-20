import { findTranslatedSlugRoute } from '~/config/translated-slug-routes'

/**
 * Changer la langue du site, en tenant compte des slugs traduits.
 *
 * `setLocale` navigue **côté client** : sur `/destinations/chine`, il mène à
 * `/en/destinations/chine`, adresse qui n'existe pas en anglais puisque le
 * back-office traduit le slug (`china`) — c'est le « Page not found » signalé
 * le 2026-12-20. Sur ces adresses-là, et seulement celles-là, on provoque un
 * vrai chargement de page : la requête passe alors par
 * `server/middleware/slug-locale.ts`, qui redirige vers le bon slug.
 *
 * Partout ailleurs (l'immense majorité des écrans), `setLocale` garde la
 * navigation côté client, sans rechargement.
 *
 * Le cookie de langue n'est pas posé à la main : `@nuxtjs/i18n` l'écrit au
 * chargement de la page `/en/**` (`detectBrowserLanguage.useCookie`, et
 * `redirectOn: 'root'` qui lui interdit de renvoyer ailleurs).
 */
export function useLocaleSwitch() {
  const { setLocale } = useI18n()
  const switchLocalePath = useSwitchLocalePath()
  const route = useRoute()

  return async function switchSiteLocale(target: 'fr' | 'en'): Promise<void> {
    if (import.meta.client && findTranslatedSlugRoute(route.path)) {
      const href = switchLocalePath(target)
      if (href) {
        window.location.assign(href)
        return
      }
    }
    await setLocale(target)
  }
}
