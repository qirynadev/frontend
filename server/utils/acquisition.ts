import type { H3Event } from 'h3'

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
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const source = raw as Record<string, unknown>

  const data: Record<string, unknown> = {}
  for (const field of FIELDS) {
    const value = source[field]
    if (typeof value === 'string' && value.trim() !== '') data[field] = value.trim().slice(0, 500)
  }
  data.marketing_consent = source.marketing_consent === true

  const agent = getRequestHeader(event, 'user-agent')
  if (data.marketing_consent && agent) data.user_agent = agent.slice(0, 500)

  return data
}
