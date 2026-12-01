/**
 * Origine d'une visite (2026-12-01) : campagne (UTM), identifiants de clic
 * publicitaire, site de provenance et page d'arrivée. Lue à l'arrivée sur le site,
 * gardée le temps de la visite, puis envoyée au back-office à l'inscription et à
 * la commande (champ `acquisition`, voir `App\Support\Acquisition`).
 *
 * Fonctions pures : le stockage et le consentement vivent dans `useAttribution`.
 */
export interface Attribution {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_term?: string
  utm_content?: string
  gclid?: string
  fbclid?: string
  /** Site d'où vient le visiteur, s'il n'est pas le nôtre. */
  referrer?: string
  /** Page d'arrivée, sans les paramètres. */
  landing_page?: string
  /** Moment de l'arrivée, en millisecondes. */
  landed_at?: number
}

/** Paramètres d'adresse qui désignent une campagne ou un clic publicitaire. */
export const CAMPAIGN_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const

const MAX_LENGTH = 255

function pick(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed === '' ? undefined : trimmed.slice(0, MAX_LENGTH)
}

function externalReferrer(referrer: string, siteHost: string): string | undefined {
  if (referrer === '') return undefined
  try {
    const url = new URL(referrer)
    const host = url.hostname.toLowerCase()
    const site = siteHost.toLowerCase().replace(/:\d+$/, '')
    // Le site lui-même, ses sous-domaines et le retour de Stripe ne sont pas une origine.
    if (host === site || host.endsWith(`.${site}`) || site.endsWith(`.${host}`) || host.endsWith('stripe.com')) return undefined
    return `${url.protocol}//${url.host}`.slice(0, MAX_LENGTH)
  }
  catch {
    return undefined
  }
}

/** Origine portée par l'arrivée sur le site, ou null si elle n'en dit rien. */
export function readAttribution(
  query: Record<string, unknown>,
  referrer: string,
  landingPath: string,
  siteHost: string,
  now: number,
): Attribution | null {
  const attribution: Attribution = {}
  for (const param of CAMPAIGN_PARAMS) {
    const value = pick(query[param])
    if (value !== undefined) attribution[param] = value
  }
  const from = externalReferrer(referrer, siteHost)
  if (from !== undefined) attribution.referrer = from

  if (Object.keys(attribution).length === 0) return null

  attribution.landing_page = landingPath.split('?')[0]?.slice(0, MAX_LENGTH) || '/'
  attribution.landed_at = now
  return attribution
}

export function hasCampaign(attribution: Attribution | null): boolean {
  return attribution !== null && CAMPAIGN_PARAMS.some((param) => attribution[param] !== undefined)
}

/**
 * Une nouvelle campagne remplace la précédente (dernier clic) ; une simple
 * provenance ne remplace jamais une campagne déjà connue.
 */
export function mergeAttribution(stored: Attribution | null, fresh: Attribution | null): Attribution | null {
  if (fresh === null) return stored
  if (hasCampaign(fresh) || stored === null) return fresh
  return stored
}

/** Valeur du cookie `_fbc` de Meta, formée à partir du clic sur une annonce. */
export function fbcFromClick(fbclid: string, clickedAt: number): string {
  return `fb.1.${clickedAt}.${fbclid}`
}
