import type { Attribution } from '~/utils/attribution'
import { fbcFromClick, mergeAttribution, readAttribution } from '~/utils/attribution'
import { consentAllows, useCookieConsent } from '~/composables/useCookieConsent'

/**
 * Origine de la visite, gardée dans `sessionStorage` le temps de la visite : une
 * inscription ou une commande faite plus tard s'appuie sur l'origine gardée à
 * l'inscription par le back-office.
 */
const STORAGE_KEY = 'qiryna_attribution'

export function readStoredAttribution(): Attribution | null {
  if (!import.meta.client) return null
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Attribution : null
  }
  catch {
    return null
  }
}

/** À l'arrivée sur le site : lit l'adresse et la provenance, et les garde. */
export function captureAttribution(query: Record<string, unknown>, landingPath: string): void {
  if (!import.meta.client) return
  const fresh = readAttribution(query, document.referrer, landingPath, window.location.host, Date.now())
  const merged = mergeAttribution(readStoredAttribution(), fresh)
  if (merged === null) return
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
  }
  catch {
    // Stockage indisponible (navigation privée stricte) : l'origine est perdue, rien de plus.
  }
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined
}

/**
 * Champ `acquisition` envoyé au back-office. Les identifiants publicitaires
 * (`fbc`, `fbp`, `gclid`, `fbclid`) ne partent qu'avec l'accord marketing ; le
 * back-office les écarte de toute façon sans cet accord.
 */
export function useAttribution() {
  const { choice } = useCookieConsent()

  function payload(): Record<string, unknown> | undefined {
    if (!import.meta.client) return undefined
    const stored = readStoredAttribution() ?? {}
    // Hôte sans mesure (danube) : aucun accord marketing transmis, donc pas d'API Conversions.
    const marketing = consentAllows(choice.value, 'marketing') && !trackingDisabledHere()
    const data: Record<string, unknown> = {
      utm_source: stored.utm_source,
      utm_medium: stored.utm_medium,
      utm_campaign: stored.utm_campaign,
      utm_term: stored.utm_term,
      utm_content: stored.utm_content,
      referrer: stored.referrer,
      landing_page: stored.landing_page,
      landed_at: stored.landed_at ? new Date(stored.landed_at).toISOString() : undefined,
      marketing_consent: marketing,
    }
    if (marketing) {
      data.gclid = stored.gclid
      data.fbclid = stored.fbclid
      data.fbc = readCookie('_fbc') ?? (stored.fbclid ? fbcFromClick(stored.fbclid, stored.landed_at ?? Date.now()) : undefined)
      data.fbp = readCookie('_fbp')
    }
    return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))
  }

  return { payload }
}
