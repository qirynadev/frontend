import type { WithdrawableOrder, WithdrawalReceipt } from '../contracts'
import { asArray, asRecord, isRecord, num, str } from './primitives'

export function toWithdrawableOrders(raw: unknown): WithdrawableOrder[] {
  return asArray(asRecord(raw).orders)
    .map((item) => {
      const source = asRecord(item)
      return {
        id: str(source, 'id'),
        reference: str(source, 'reference'),
        title: str(source, 'title'),
        amount: num(source, 'amount'),
        paidAt: str(source, 'paid_at'),
        deadlineAt: str(source, 'deadline_at'),
        declared: isRecord(source.withdrawal)
          ? { number: str(source, 'withdrawal.number'), declaredAt: str(source, 'withdrawal.declared_at') }
          : null,
      }
    })
    .filter((order) => order.id !== '')
}

export function toWithdrawalReceipt(raw: unknown): WithdrawalReceipt {
  return {
    number: str(raw, 'withdrawal.number'),
    declaredAt: str(raw, 'withdrawal.declared_at'),
    contract: str(raw, 'withdrawal.contract'),
    email: str(raw, 'withdrawal.email'),
  }
}
