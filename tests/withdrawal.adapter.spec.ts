import { describe, expect, it } from 'vitest'
import { toWithdrawableOrders, toWithdrawalReceipt } from '~/core/adapters/withdrawal.adapter'

const rawOrder = {
  id: '0d549216-6a3c-4c8f-9e1a-2b7f5c4d8e90',
  reference: 'QRY-0D549216',
  title: 'Cours d\'anglais',
  amount: '400.00',
  paid_at: '2026-12-20T09:00:00+00:00',
  deadline_at: '2027-01-04T22:59:59+00:00',
  withdrawal: null,
}

describe('rétractation', () => {
  it('lit les achats encore dans le délai', () => {
    expect(toWithdrawableOrders({ status: true, orders: [rawOrder] })).toEqual([{
      id: rawOrder.id,
      reference: 'QRY-0D549216',
      title: 'Cours d\'anglais',
      amount: 400,
      paidAt: rawOrder.paid_at,
      deadlineAt: rawOrder.deadline_at,
      declared: null,
    }])
  })

  it('signale une rétractation déjà envoyée', () => {
    const withdrawal = { number: 'RET-1A2B3C4D', declared_at: '2026-12-21T10:00:00+00:00' }
    const [order] = toWithdrawableOrders({ orders: [{ ...rawOrder, withdrawal }] })
    expect(order?.declared).toEqual({ number: 'RET-1A2B3C4D', declaredAt: withdrawal.declared_at })
  })

  it('écarte une commande sans identifiant et supporte une réponse vide', () => {
    expect(toWithdrawableOrders({ orders: [{ ...rawOrder, id: '' }] })).toEqual([])
    expect(toWithdrawableOrders(null)).toEqual([])
  })

  it('lit l\'accusé', () => {
    expect(toWithdrawalReceipt({
      status: true,
      withdrawal: { number: 'RET-1A2B3C4D', declared_at: '2026-12-21T10:00:00+00:00', contract: 'QRY-0D549216', email: 'a@exemple.test' },
    })).toEqual({ number: 'RET-1A2B3C4D', declaredAt: '2026-12-21T10:00:00+00:00', contract: 'QRY-0D549216', email: 'a@exemple.test' })
  })
})
