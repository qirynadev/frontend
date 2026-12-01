import type { Ref } from 'vue'
import type { OfferPage } from '~/core/contracts'

/**
 * Consultation d'une page de formules (2026-12-01) : Google Analytics et pixel
 * Meta (ViewContent), une fois par affichage de la page, avec consentement.
 */
export function useTrackOfferView(offer: Ref<OfferPage | null | undefined>): void {
  if (!import.meta.client) return

  let sent = ''
  watch(offer, (value) => {
    if (!value) return
    const id = `${value.kind}-${value.slug}`
    if (sent === id) return
    sent = id
    track(viewContentEvent({ id, name: value.title, category: value.kind }))
  }, { immediate: true })
}
