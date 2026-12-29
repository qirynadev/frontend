import type { BotGuardFields, WithdrawableOrder, WithdrawalInput, WithdrawalReceipt } from '../contracts'
import { bffFetch } from '../http/client'

/** Rétractation en ligne (`/retractation`). */
export const withdrawalRepo = {
  /** Achats du client connecté encore dans le délai de 14 jours. */
  orders(locale?: string): Promise<WithdrawableOrder[]> {
    return bffFetch<WithdrawableOrder[]>('/withdrawals', { locale })
  },

  /** Avec ou sans session. */
  declare(input: WithdrawalInput, locale?: string, guard?: Partial<BotGuardFields>): Promise<WithdrawalReceipt> {
    return bffFetch<WithdrawalReceipt>('/withdrawals', { method: 'POST', body: { ...input, ...guard }, locale })
  },
}
