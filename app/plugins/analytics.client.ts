import type { CookieConsentChoice } from '~/composables/useCookieConsent'
import { catalogRepo } from '~/core/repositories'

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: (...args: unknown[]) => void
  }
}

const DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
} as const

/** Mesure d'audience et marketing s'accordent séparément. */
function consentUpdate(choice: CookieConsentChoice) {
  const marketing = consentAllows(choice, 'marketing') ? 'granted' : 'denied'
  return {
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: marketing,
    analytics_storage: consentAllows(choice, 'measure') ? 'granted' : 'denied',
  }
}

/**
 * Google Analytics 4, chargé une fois, piloté par Google Consent Mode v2 —
 * même mécanisme que l'ancienne implémentation (`legacy/src/utils/
 * analytics.ts`), reconduit ici car le back-office est identique
 * (`settings.site.ga_id`, `core/adapters/common.adapter.ts`).
 *
 * Consentement par défaut **refusé** dès le chargement du script, avant même
 * que la bannière (`CookieConsentBanner.vue`) ait pu s'afficher : `gtag` se
 * charge techniquement, mais ne pose aucun cookie tant que rien n'est
 * accepté. Le choix stocké (`useCookieConsent`) n'accorde/refuse ensuite
 * qu'explicitement — jamais de rechargement du script.
 *
 * Client uniquement (`.client.ts`) : `gtag` n'a aucun sens au rendu serveur.
 * `catalogRepo.load()` est mis en cache côté Nitro (voir son docblock) —
 * l'appeler encore une fois ici ne recharge rien côté réseau.
 */
export default defineNuxtPlugin(async () => {
  if (trackingDisabledHere()) return
  const analyticsId = await catalogRepo.load().then(c => c.settings.analyticsId).catch(() => null)
  if (!analyticsId) return

  // `arguments`, jamais un tableau : gtag.js ignore une commande poussée sous
  // forme de tableau. Avec `(...args) => push(args)`, ni le refus par défaut,
  // ni `config`, ni aucun événement n'étaient traités (constaté sur danube le
  // 2026-12-11 : aucune requête vers Google Analytics).
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }

  window.gtag('consent', 'default', DENIED)
  window.gtag('js', new Date())
  // Cookies `_ga` limités à 13 mois (recommandation CNIL, politique cookies du 11/12/2026).
  window.gtag('config', analyticsId, { cookie_expires: 60 * 60 * 24 * 395 })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`
  document.head.appendChild(script)

  const { choice } = useCookieConsent()
  watch(choice, (value: CookieConsentChoice | null) => {
    if (value === null) return
    window.gtag('consent', 'update', consentUpdate(value))
  }, { immediate: true })
})
