import type { CookieConsentChoice } from '~/composables/useCookieConsent'
import { readStoredAttribution } from '~/composables/useAttribution'
import { catalogRepo } from '~/core/repositories'
import { fbcFromClick } from '~/utils/attribution'

/**
 * Pixel Meta (2026-12-01), identifiant réglé dans le back-office (Clés &
 * Intégrations, `settings.site.meta_pixel_id`).
 *
 * Rien n'est chargé tant que le visiteur n'a pas accepté le marketing : Meta n'a
 * pas d'équivalent au Consent Mode de Google, et la CNIL exige l'accord avant
 * tout traceur publicitaire. Un retrait de l'accord coupe le pixel déjà chargé.
 *
 * Le clic sur une annonce (`fbclid`) est gardé depuis l'arrivée
 * (`useAttribution`) : s'il est accepté plus tard, sur une autre page, le cookie
 * `_fbc` est posé à partir de lui, sinon l'achat ne serait pas rattaché à l'annonce.
 */
const FBC_MAX_AGE = 60 * 60 * 24 * 90

type Fbq = ((...args: unknown[]) => void) & { queue?: unknown[][]; loaded?: boolean; version?: string; push?: unknown; callMethod?: (...args: unknown[]) => void }

function installFbq(): Fbq {
  const queue: unknown[][] = []
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args)
    else queue.push(args)
  }) as Fbq
  fbq.queue = queue
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  const global = window as unknown as { fbq?: Fbq; _fbq?: Fbq }
  global.fbq = fbq
  global._fbq = fbq

  const script = document.createElement('script')
  script.async = true
  script.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(script)
  return fbq
}

function ensureFbcCookie(): void {
  if (document.cookie.split('; ').some((part) => part.startsWith('_fbc='))) return
  const stored = readStoredAttribution()
  if (!stored?.fbclid) return
  const value = fbcFromClick(stored.fbclid, stored.landed_at ?? Date.now())
  document.cookie = `_fbc=${encodeURIComponent(value)}; path=/; max-age=${FBC_MAX_AGE}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
}

export default defineNuxtPlugin(async () => {
  if (trackingDisabledHere()) return
  const pixelId = await catalogRepo.load().then((catalog) => catalog.settings.metaPixelId).catch(() => null)
  if (!pixelId) return

  const router = useRouter()
  const { choice } = useCookieConsent()
  let fbq: Fbq | null = null

  router.afterEach((to, from) => {
    // La première page est comptée au chargement du pixel.
    if (fbq && to.fullPath !== from.fullPath) fbq('track', 'PageView')
  })

  watch(choice, (value: CookieConsentChoice | null) => {
    const allowed = consentAllows(value, 'marketing')
    if (allowed && fbq === null) {
      ensureFbcCookie()
      fbq = installFbq()
      fbq('init', pixelId)
      fbq('track', 'PageView')
    }
    else if (allowed && fbq) {
      fbq('consent', 'grant')
    }
    else if (!allowed && fbq) {
      fbq('consent', 'revoke')
    }
  }, { immediate: true })
})
