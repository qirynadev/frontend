import { asRecord, str, toWithdrawalReceipt } from '~~/app/core/adapters'
import type { WithdrawalReceipt } from '~~/app/core/contracts'
import { passBotGuard } from '~~/server/utils/bot-guard'
import { enforceRateLimit, RATE_LIMITS } from '~~/server/utils/rate-limit'

/**
 * Rétractation d'un achat, avec ou sans session.
 *
 * Contrairement aux autres formulaires publics, un piège à robots déclenché
 * n'aboutit jamais à un faux succès : un client qui croirait sa rétractation
 * partie laisserait passer son délai. Il est invité à réessayer.
 */
export default defineEventHandler(async (event): Promise<WithdrawalReceipt> => {
  enforceRateLimit(event, RATE_LIMITS.withdrawal)
  const body = asRecord(await readBody(event).catch(() => ({})))
  const connected = readSessionToken(event) !== null

  if (!connected) {
    if (!passBotGuard(body)) {
      throw createError({ statusCode: 429, statusMessage: 'Vérification impossible' })
    }
    await enforceTurnstile(event, body)
  }

  const fullName = str(body, 'fullName')
  const email = str(body, 'email')
  const contract = str(body, 'contract')
  const orderId = str(body, 'orderId')

  if (fullName === '' || email === '' || contract === '') {
    throw createError({ statusCode: 422, statusMessage: 'Formulaire incomplet' })
  }

  try {
    const client = connected ? authClient(event) : publicClient(event)
    return toWithdrawalReceipt(await client.request('/withdrawals', {
      method: 'POST',
      body: { full_name: fullName, email, contract, ...(orderId ? { order_id: orderId } : {}) },
    }))
  }
  catch (error) {
    rethrowApiError(error)
  }
})
