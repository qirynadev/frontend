import type { Ref } from 'vue'
import type { PaymentValidation } from '~/core/contracts'

/**
 * Achat confirmé, vu depuis un écran de paiement réussi (2026-12-01) : envoyé
 * une seule fois par visite à Google Analytics et au pixel Meta, avec le même
 * identifiant (`purchase-{commande}`) que l'API Conversions du back-office.
 * Une commande gratuite n'est pas un achat.
 */
export function useTrackPurchase(validation: Ref<PaymentValidation | null | undefined>): void {
  if (!import.meta.client) return

  watch(validation, (value) => {
    const order = value?.order
    if (!value?.confirmed || !order || order.price.amount <= 0) return
    trackOnce(`purchase-${order.id}`, purchaseEvent(order))
  }, { immediate: true })
}
