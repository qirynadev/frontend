/**
 * Événements de conversion (2026-12-01), envoyés à Google Analytics et au pixel
 * Meta quand ils sont chargés. Chacun ne se charge et n'écrit qu'avec le
 * consentement correspondant (`analytics.client.ts`, `meta-pixel.client.ts`) :
 * rien à vérifier ici.
 *
 * `eventId` est partagé avec l'API Conversions du back-office (`purchase-{commande}`,
 * `registration-{compte}`) : Meta ne compte qu'une fois l'événement reçu deux fois.
 */
export interface TrackedEvent {
  ga?: { name: string; params?: Record<string, unknown> }
  meta?: { name: string; params?: Record<string, unknown> }
  eventId?: string
}

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { loaded?: boolean }
  }
}

export function track(event: TrackedEvent): void {
  if (typeof window === 'undefined') return
  try {
    if (event.ga && typeof window.gtag === 'function') {
      window.gtag('event', event.ga.name, event.ga.params ?? {})
    }
    if (event.meta && typeof window.fbq === 'function') {
      window.fbq('track', event.meta.name, event.meta.params ?? {}, event.eventId ? { eventID: event.eventId } : undefined)
    }
  }
  catch {
    // Un outil de mesure en panne ne doit jamais gêner le parcours.
  }
}

const SENT_KEY = 'qiryna_tracked'

/** N'envoie qu'une fois par visite (ex. un achat, si la page de succès est rechargée). */
export function trackOnce(key: string, event: TrackedEvent): void {
  if (typeof window === 'undefined') return
  let sent: string[] = []
  try {
    sent = JSON.parse(window.sessionStorage.getItem(SENT_KEY) ?? '[]') as string[]
  }
  catch {
    sent = []
  }
  if (Array.isArray(sent) && sent.includes(key)) return
  track(event)
  try {
    window.sessionStorage.setItem(SENT_KEY, JSON.stringify([...(Array.isArray(sent) ? sent : []), key].slice(-50)))
  }
  catch {
    // Stockage indisponible : au pire, un doublon côté navigateur, que Meta dédoublonne par `eventId`.
  }
}

export function purchaseEvent(order: { id: string; price: { amount: number; currency: string }; serviceType: string }): TrackedEvent {
  const value = Math.round(order.price.amount * 100) / 100
  const currency = order.price.currency || 'EUR'
  return {
    eventId: `purchase-${order.id}`,
    ga: { name: 'purchase', params: { transaction_id: order.id, value, currency, items: [{ item_id: order.serviceType, item_category: order.serviceType }] } },
    meta: { name: 'Purchase', params: { value, currency, content_type: 'product', content_ids: [order.serviceType] } },
  }
}

export function registrationEvent(userId: string): TrackedEvent {
  return {
    eventId: `registration-${userId}`,
    ga: { name: 'sign_up', params: { method: 'email' } },
    meta: { name: 'CompleteRegistration', params: { status: true } },
  }
}

export function checkoutEvent(item: { id: string; name: string; amount: number }): TrackedEvent {
  return {
    ga: { name: 'begin_checkout', params: { value: item.amount, currency: 'EUR', items: [{ item_id: item.id, item_name: item.name, price: item.amount }] } },
    meta: { name: 'InitiateCheckout', params: { value: item.amount, currency: 'EUR', content_ids: [item.id], content_type: 'product' } },
  }
}

export function viewContentEvent(item: { id: string; name: string; category: string }): TrackedEvent {
  return {
    ga: { name: 'view_item', params: { items: [{ item_id: item.id, item_name: item.name, item_category: item.category }] } },
    meta: { name: 'ViewContent', params: { content_ids: [item.id], content_name: item.name, content_category: item.category, content_type: 'product' } },
  }
}

export function leadEvent(subject: string): TrackedEvent {
  return {
    ga: { name: 'generate_lead', params: { lead_source: 'contact_form', subject } },
    meta: { name: 'Lead', params: { content_name: subject } },
  }
}
