/** Achat dont le client peut encore se rétracter (`GET /withdrawals`). */
export interface WithdrawableOrder {
  id: string
  /** `QRY-1A2B3C4D`, la même que dans « Mon projet ». */
  reference: string
  title: string
  amount: number
  paidAt: string
  deadlineAt: string
  /** Rétractation déjà envoyée pour cet achat. */
  declared: { number: string; declaredAt: string } | null
}

export interface WithdrawalInput {
  fullName: string
  email: string
  /** Achat choisi dans la liste (client connecté). */
  orderId?: string
  /** Référence ou description de l'achat. Envoyée aussi avec `orderId`, si la session a expiré entre-temps. */
  contract: string
}

/** Ce que le client conserve : numéro, date et heure d'envoi. */
export interface WithdrawalReceipt {
  number: string
  declaredAt: string
  contract: string
  email: string
}
