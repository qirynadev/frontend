import type { H3Event } from 'h3'
import { trackingDisabledOn } from '~~/app/utils/tracking-host'

/**
 * Origine du visiteur relayée au back-office (2026-12-01), à l'inscription et à
 * la commande : seuls les champs attendus, en texte court, plus le navigateur
 * du visiteur (l'API ne voit que celui du serveur du site). Le back-office
 * trie selon le consentement marketing (`App\Support\Acquisition`).
 */
const FIELDS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'gclid', 'fbclid', 'fbc', 'fbp', 'referrer', 'landing_page', 'landed_at',
] as const

export function forwardAcquisition(event: H3Event, raw: unknown): Record<string, unknown> | undefined {
  // Hôte sans mesure (danube, 2026-12-11) : le back-office ne doit rien envoyer
  // à Meta pour ces commandes, même si le navigateur prétend l'accord, ni
  // retomber sur l'origine du compte faute d'origine de visite.
  const disabledHosts = String(useRuntimeConfig(event).public.trackingDisabledHosts ?? '')
  const disabled = [getRequestHost(event), getRequestHost(event, { xForwardedHost: true })]
    .some(host => trackingDisabledOn(host, disabledHosts))

  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return disabled ? { marketing_consent: false } : undefined
  const source = raw as Record<string, unknown>

  const data: Record<string, unknown> = {}
  for (const field of FIELDS) {
    const value = source[field]
    if (typeof value === 'string' && value.trim() !== '') data[field] = value.trim().slice(0, 500)
  }
  data.marketing_consent = source.marketing_consent === true

  if (disabled) {
    data.marketing_consent = false
    for (const field of ['gclid', 'fbclid', 'fbc', 'fbp'] as const) delete data[field]
  }

  const agent = getRequestHeader(event, 'user-agent')
  if (data.marketing_consent && agent) data.user_agent = agent.slice(0, 500)

  return data
}
