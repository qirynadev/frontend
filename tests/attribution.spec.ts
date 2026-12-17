import { afterEach, describe, expect, it, vi } from 'vitest'
import { fbcFromClick, hasCampaign, mergeAttribution, readAttribution } from '~/utils/attribution'
import { purchaseEvent, registrationEvent, track, trackingItemId, trackingKind } from '~/utils/tracking'
import { trackingDisabledOn } from '~/utils/tracking-host'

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
    const order = { id: 'cmd-1', price: { amount: 290, currency: 'EUR' }, serviceType: 'course', serviceId: 'c-9', serviceTitle: 'Anglais', offer: { id: 'f-3', title: 'Everest' } }
    expect(purchaseEvent(order).eventId).toBe('purchase-cmd-1')
    expect(purchaseEvent(order).meta).toEqual({ name: 'Purchase', params: {
      value: 290, currency: 'EUR', content_type: 'product', content_ids: ['language-c-9-f-3'],
      content_name: 'Anglais - Everest', content_category: 'language',
      contents: [{ id: 'language-c-9-f-3', quantity: 1, item_price: 290 }], num_items: 1,
    } })
    expect(purchaseEvent(order).ga?.params?.items).toEqual([
      { item_id: 'language-c-9-f-3', item_name: 'Anglais - Everest', item_category: 'language', item_variant: 'Everest', price: 290, quantity: 1 },
    ])
    expect(registrationEvent('u-1').eventId).toBe('registration-u-1')
  })

  it('forme le même identifiant produit au paiement et à l\'achat, sans slug', () => {
    expect(trackingKind('areaofstudy')).toBe('domain')
    expect(trackingKind('costofliving')).toBe('living')
    expect(trackingKind('profilage')).toBe('orientation')
    expect(trackingItemId('living', 'l-2', 'f-1')).toBe('living-l-2-f-1')
    expect(trackingItemId('language', 'c-9')).toBe('language-c-9')
    expect(trackingItemId('orientation', '', null)).toBe('orientation')
    // Commande sans service ni formule connus : le type seul, jamais un identifiant vide.
    expect(purchaseEvent({ id: 'x', price: { amount: 10, currency: 'EUR' }, serviceType: 'course' }).meta?.params?.content_ids).toEqual(['language'])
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

describe('hôtes sans mesure', () => {
  it('coupe danube, garde la production et les autres hôtes', () => {
    const list = 'danube.qiryna.com, autre.test'
    expect(trackingDisabledOn('danube.qiryna.com', list)).toBe(true)
    expect(trackingDisabledOn('DANUBE.qiryna.com:443', list)).toBe(true)
    expect(trackingDisabledOn('qiryna.com', list)).toBe(false)
    expect(trackingDisabledOn('my.qiryna.com', list)).toBe(false)
    expect(trackingDisabledOn('danube.qiryna.com', '')).toBe(false)
    expect(trackingDisabledOn('', list)).toBe(false)
  })
})
