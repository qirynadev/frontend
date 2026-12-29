import type { InjectionKey } from 'vue'
import type { WithdrawableOrder, WithdrawalReceipt } from '~/core/contracts'
import { ApiError } from '~/core/http/errors'
import { withdrawalRepo } from '~/core/repositories'
import { useSessionStore } from '~/core/stores'

/**
 * Rétractation en ligne (`/retractation`), article L221-21 du code de la consommation.
 *
 * Trois étapes : `choose` (quel achat, bouton « Renoncer au contrat ici »), `confirm`
 * (relecture, bouton « Confirmer la rétractation »), `sent` (accusé daté). Ces deux
 * boutons et leur ordre sont imposés par la loi : ne pas les fusionner ni les renommer
 * sans avis juridique.
 *
 * La page fournit cet état (`WITHDRAWAL_KEY`) à `<AppWithdrawal />`, monté deux fois
 * (téléphone et ordinateur).
 */
export async function useWithdrawal() {
  const { t, locale } = useI18n()
  const session = useSessionStore()
  const botGuard = useBotGuard({ turnstile: true })

  const { data: orders, apiError: ordersError, isInitialLoading, refresh } = await usePageData<WithdrawableOrder[]>(
    'withdrawable-orders',
    () => (session.isAuthenticated ? withdrawalRepo.orders(locale.value) : Promise.resolve([])),
    { watch: [locale] },
  )

  const step = ref<'choose' | 'confirm' | 'sent'>('choose')
  const order = ref<WithdrawableOrder | null>(null)
  const contract = ref('')
  const fullName = ref('')
  const email = ref('')
  const errors = reactive({ contract: '', fullName: '', email: '' })
  const submitting = ref(false)
  const failure = ref<'retry' | 'generic' | null>(null)
  const receipt = ref<WithdrawalReceipt | null>(null)

  const contractSummary = computed(() =>
    order.value ? `${order.value.reference} - ${order.value.title}` : contract.value.trim(),
  )

  function goTo(next: typeof step.value): void {
    step.value = next
    window.scrollTo({ top: 0 })
  }

  /** Premier bouton : un achat de la liste, ou celui décrit dans le champ libre. */
  function choose(chosen: WithdrawableOrder | null): void {
    errors.contract = chosen || contract.value.trim().length >= 3 ? '' : t('withdrawal.errorContract')
    if (errors.contract) return

    order.value = chosen
    fullName.value ||= session.user?.name ?? ''
    email.value ||= session.user?.email ?? ''
    failure.value = null
    goTo('confirm')
  }

  /** Second bouton : la rétractation part à cet instant. */
  async function confirm(): Promise<void> {
    if (submitting.value) return
    errors.fullName = fullName.value.trim().length > 1 ? '' : t('withdrawal.errorName')
    errors.email = /.+@.+\..+/.test(email.value.trim()) ? '' : t('withdrawal.errorEmail')
    if (errors.fullName || errors.email) return

    submitting.value = true
    failure.value = null
    try {
      if (!session.isAuthenticated) await botGuard.ready()
      receipt.value = await withdrawalRepo.declare(
        {
          fullName: fullName.value.trim(),
          email: email.value.trim(),
          contract: order.value?.reference ?? contract.value.trim(),
          ...(order.value ? { orderId: order.value.id } : {}),
        },
        locale.value,
        botGuard.fields(),
      )
      goTo('sent')
    }
    catch (error) {
      if (error instanceof ApiError && error.kind === 'validation') {
        errors.fullName = error.fieldErrors.full_name?.[0] ?? ''
        errors.email = error.fieldErrors.email?.[0] ?? ''
        errors.contract = error.fieldErrors.contract?.[0] ?? ''
        if (errors.fullName || errors.email) return
        if (errors.contract) return goTo('choose')
      }
      failure.value = error instanceof ApiError && error.kind === 'rateLimited' ? 'retry' : 'generic'
    }
    finally {
      submitting.value = false
    }
  }

  return reactive({
    orders, ordersError, isInitialLoading, refresh,
    step, order, contract, fullName, email, errors, submitting, failure, receipt, contractSummary,
    isAuthenticated: computed(() => session.isAuthenticated),
    choose, confirm, back: () => goTo('choose'),
  })
}

export type Withdrawal = Awaited<ReturnType<typeof useWithdrawal>>

export const WITHDRAWAL_KEY: InjectionKey<Withdrawal> = Symbol('withdrawal')
