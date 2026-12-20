import { defineStore } from 'pinia'
import type { Catalog } from '../contracts'
import { catalogRepo } from '../repositories'
import { ApiError } from '../http/errors'

/**
 * Amorçage partagé par toute l'application.
 *
 * Chargé une fois au rendu serveur, transporté dans la charge utile Nuxt, puis
 * réutilisé lors des navigations client : le catalogue n'est jamais rechargé
 * pour rien.
 *
 * Le store ne connaît **ni URL, ni forme de l'API** : il ne parle qu'au
 * repository, qui ne parle qu'au BFF.
 */
export const useCatalogStore = defineStore('catalog', () => {
  const catalog = ref<Catalog | null>(null)
  const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const error = ref<ApiError | null>(null)

  /**
   * Langue du catalogue en mémoire.
   *
   * `catalogRepo.load()` était appelé **sans langue** : le BFF retombait alors
   * sur le français, et tout le site anglais affichait le menu, les réglages
   * et les résumés en français - y compris les **slugs** du menu, qui sont
   * traduits par le back-office (`chine` / `china`). Chaque lien du menu
   * menait donc à un 404 sous `/en/**`, et seul un rechargement de la page
   * le rattrapait, par la redirection de `server/middleware/slug-locale.ts`
   * (signalé par Victor le 2026-12-20).
   *
   * Lue via `$i18n` du contexte Nuxt plutôt que par `useI18n()` : le store
   * est instancié depuis des endroits variés où l'injection de vue-i18n
   * n'est pas garantie, alors que le contexte Nuxt, lui, l'est.
   */
  const i18n = useNuxtApp().$i18n
  const currentLocale = (): string => String(unref(i18n?.locale) || 'fr')
  const loadedLocale = ref<string | null>(null)

  /** Chargement idempotent : deux appels concurrents ne déclenchent qu'une requête. */
  let inflight: Promise<void> | null = null

  async function load(force = false): Promise<void> {
    const locale = currentLocale()
    if (!force && status.value === 'ready' && loadedLocale.value === locale) return
    if (inflight) return inflight

    status.value = 'loading'
    error.value = null

    inflight = catalogRepo
      .load(locale)
      .then((result) => {
        catalog.value = result
        loadedLocale.value = locale
        status.value = 'ready'
      })
      .catch((cause: unknown) => {
        error.value = cause instanceof ApiError ? cause : null
        status.value = 'error'
        // Le catalogue précédent est conservé : une erreur de rafraîchissement
        // ne doit pas vider l'écran de l'utilisateur.
      })
      .finally(() => {
        inflight = null
      })

    return inflight
  }

  /**
   * Un changement de langue change tout le catalogue : libellés du menu,
   * mais aussi ses slugs. Les composants qui le consomment (barre de
   * navigation, pied de page) restent montés pendant la bascule et ne
   * rappelleraient jamais `load()` d'eux-mêmes : c'est au store de le faire.
   *
   * Côté client seulement - au rendu serveur la langue est fixée avant le
   * premier chargement, il n'y a rien à surveiller.
   */
  if (import.meta.client) {
    watch(currentLocale, () => {
      if (status.value !== 'idle') void load(true)
    })
  }

  /** Prêt **dans la langue courante** : sinon le menu servirait l'autre langue. */
  const isReady = computed(() => status.value === 'ready' && loadedLocale.value === currentLocale())
  const menu = computed(() => catalog.value?.menu ?? null)
  const settings = computed(() => catalog.value?.settings ?? null)
  const destinations = computed(() => catalog.value?.destinations ?? [])
  const offers = computed(() => catalog.value?.offers ?? [])
  const pages = computed(() => catalog.value?.pages ?? [])
  const partners = computed(() => catalog.value?.partners ?? [])
  const courses = computed(() => catalog.value?.courses ?? [])
  /** Contenu éditorial de l'accueil (`homeData`) — bandeau, étapes, blocs de sections. */
  const home = computed(() => catalog.value?.home ?? null)

  return { catalog, status, error, isReady, menu, settings, destinations, offers, pages, partners, courses, home, load }
})
