import { toWithdrawableOrders } from '~~/app/core/adapters'
import type { WithdrawableOrder } from '~~/app/core/contracts'

/** Achats dont le client connecté peut encore se rétracter. */
export default defineEventHandler(async (event): Promise<WithdrawableOrder[]> => {
  const client = authClient(event)

  try {
    return toWithdrawableOrders(await client.request('/withdrawals'))
  }
  catch (error) {
    rethrowApiError(error)
  }
})
