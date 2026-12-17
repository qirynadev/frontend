import type { Ref } from 'vue'
import type { OfferPage } from '~/core/contracts'

/** Consultations déjà envoyées sur la page en cours, toutes instances confondues. */
let sentOnPage = new Set<string>()
let resetHooked = false

/**
 * Consultation d'une page de formules (2026-12-01) : Google Analytics et pixel
 * Meta (ViewContent), une fois par offre affichée, avec consentement.
 *
 * `when` (2026-12-11) : les pages desktop sont montées aussi sur téléphone, où
 * elles restent cachées. Sans cette garde, un téléphone compterait une offre
 * qu'il n'a jamais vue (ex. `/langues`, dont les formules ne s'affichent qu'en
 * desktop). Passer `useDevice().isDesktop` depuis un écran desktop.
 *
 * Une page qui suit déjà l'offre (`/logement/{pays}`) et l'écran desktop qu'elle
 * contient n'envoient qu'une consultation par offre et par page.
 */
export function useTrackOfferView(offer: Ref<OfferPage | null | undefined>, options: { when?: Ref<boolean> } = {}): void {
  if (!import.meta.client) return

  if (!resetHooked) {
    resetHooked = true
    // Nouvelle page : une offre revue compte de nouveau.
    useRouter().beforeEach(() => { sentOnPage = new Set() })
  }

  watch([offer, () => options.when?.value ?? true], ([value, visible]) => {
    if (!value || !visible) return
    const id = trackingItemId(value.kind, value.serviceId)
    if (sentOnPage.has(id)) return
    sentOnPage.add(id)
    track(viewContentEvent({ id, name: value.title, category: value.kind }))
  }, { immediate: true })
}
