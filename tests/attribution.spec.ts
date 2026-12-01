import { afterEach, describe, expect, it, vi } from 'vitest'
import { fbcFromClick, hasCampaign, mergeAttribution, readAttribution } from '~/utils/attribution'
import { purchaseEvent, registrationEvent, track } from '~/utils/tracking'

/** Origine des visites et événements de conversion (2026-12-01). */
describe('readAttribution', () => {
  const now = 1_764_583_200_000

  it('lit la campagne et le clic publicitaire de l\'adresse d\'arrivée', () => {
    const attribution = readAttribution(
      { utm_source: 'meta', utm_medium: 'paid', utm_campaign: ['rentree-2027', 'doublon'], fbclid: ' IwAR-clic ', autre: 'x' },
      '',
      '/destinations/france?utm_source=meta',
      'qiryna.com',
      now,
    )
    expect(attribution).toEqual({
      utm_source: 'meta', utm_medium: 'paid', utm_campaign: 'rentree-2027', fbclid: 'IwAR-clic',
      landing_page: '/destinations/france', landed_at: now,
    })
  })

  it('garde un site de provenance extérieur, jamais le nôtre ni Stripe', () => {
    expect(readAttribution({}, 'https://www.google.com/search?q=qiryna', '/', 'qiryna.com', now)?.referrer).toBe('https://www.google.com')
    expect(readAttribution({}, 'https://qiryna.com/langues', '/', 'qiryna.com', now)).toBeNull()
    expect(readAttribution({}, 'https://danube.qiryna.com/x', '/', 'qiryna.com', now)).toBeNull()
    expect(readAttribution({}, 'https://checkout.stripe.com/c/pay', '/', 'qiryna.com', now)).toBeNull()
    expect(readAttribution({}, 'pas une adresse', '/', 'qiryna.com', now)).toBeNull()
  })

  it('coupe une valeur trop longue', () => {
    expect(readAttribution({ utm_campaign: 'a'.repeat(400) }, '', '/', 'qiryna.com', now)?.utm_campaign).toHaveLength(255)
  })
})

describe('mergeAttribution', () => {
  const campagne = { utm_source: 'meta', landing_page: '/', landed_at: 1 }
  const provenance = { referrer: 'https://www.google.com', landing_page: '/', landed_at: 2 }

  it('une nouvelle campagne remplace l\'ancienne, une simple provenance non', () => {
    expect(mergeAttribution(campagne, { utm_source: 'google', landing_page: '/', landed_at: 3 })?.utm_source).toBe('google')
    expect(mergeAttribution(campagne, provenance)).toBe(campagne)
    expect(mergeAttribution(null, provenance)).toBe(provenance)
    expect(mergeAttribution(campagne, null)).toBe(campagne)
    expect(hasCampaign(provenance)).toBe(false)
  })
})

describe('événements de conversion', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('forme le cookie _fbc de Meta à partir du clic', () => {
    expect(fbcFromClick('IwAR', 1_764_583_200_000)).toBe('fb.1.1764583200000.IwAR')
  })

  it('partage l\'identifiant d\'événement avec l\'API Conversions du back-office', () => {
    const order = { id: 'cmd-1', price: { amount: 290, currency: 'EUR' }, serviceType: 'course' }
    expect(purchaseEvent(order).eventId).toBe('purchase-cmd-1')
    expect(purchaseEvent(order).meta).toEqual({ name: 'Purchase', params: { value: 290, currency: 'EUR', content_type: 'product', content_ids: ['course'] } })
    expect(registrationEvent('u-1').eventId).toBe('registration-u-1')
  })

  it('n\'écrit que dans les outils chargés, et jamais ne casse le parcours', () => {
    const gtag = vi.fn()
    vi.stubGlobal('window', { gtag })
    track(registrationEvent('u-1'))
    expect(gtag).toHaveBeenCalledWith('event', 'sign_up', { method: 'email' })

    const fbq = vi.fn(() => { throw new Error('panne') })
    vi.stubGlobal('window', { fbq })
    expect(() => track(registrationEvent('u-1'))).not.toThrow()
    expect(fbq).toHaveBeenCalledWith('track', 'CompleteRegistration', { status: true }, { eventID: 'registration-u-1' })
  })
})
