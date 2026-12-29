<script setup lang="ts">
/**
 * Contenu de la page de rétractation, téléphone et ordinateur : voir `useWithdrawal`.
 * Aucune maquette : cartes, champs et bandeau repris des écrans légaux et de contact.
 */
import { WITHDRAWAL_KEY } from '~/composables/useWithdrawal'

const state = inject(WITHDRAWAL_KEY)!
const { t, locale } = useI18n()
const localePath = useLocalePath()

/** Heure de Paris, celle du délai légal, où que soit le client. */
function formatDate(iso: string, withTime = false): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'long',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Europe/Paris',
  }).format(date)
}

const formatAmount = (amount: number) =>
  new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'EUR' }).format(amount)

const receiptRows = computed(() => state.receipt
  ? [
      { label: t('withdrawal.sentNumber'), value: state.receipt.number },
      { label: t('withdrawal.contract'), value: state.receipt.contract },
      { label: t('withdrawal.sentAt'), value: `${formatDate(state.receipt.declaredAt, true)} ${t('withdrawal.parisTime')}` },
      { label: t('withdrawal.email'), value: state.receipt.email },
    ]
  : [])

const fieldId = useId()

/** À chaque étape, un lecteur d'écran repart du nouveau contenu, dans la seule version affichée. */
const root = ref<HTMLElement | null>(null)
watch(() => state.step, async () => {
  await nextTick()
  if (root.value?.offsetParent) root.value.focus({ preventScroll: true })
})
const CARD = 'box-border w-full rounded-[16px] border border-rml-row-border bg-surface-card p-16 shadow-rp-card shell:border-border shell:p-24 shell:shadow-[0_0_3px_rgba(0,0,0,0.12)]'
const LABEL = 'text-lg leading-20 font-medium text-text'
const HINT = 'm-0 text-base leading-18 font-normal text-rml-muted'
const PRIMARY = 'box-border flex w-full cursor-pointer items-center justify-center rounded-[12px] border-0 bg-primary-cta px-24 py-14 text-xl leading-20 font-semibold text-white no-underline disabled:cursor-not-allowed disabled:opacity-70 shell:w-auto shell:px-32 shell:text-[14px]'
const inputClass = (invalid: boolean) => [
  'box-border w-full rounded-[12px] border bg-surface-card px-12 py-12 text-lg leading-20 font-normal text-text outline-none placeholder:text-cf-placeholder focus:border-primary',
  invalid ? 'border-danger' : 'border-cf-input',
]
</script>

<template>
  <div ref="root" tabindex="-1" class="flex w-full flex-col gap-22 outline-none">
    <!-- 1. Quel achat ? -->
    <template v-if="state.step === 'choose'">
      <section v-if="state.isAuthenticated" class="flex w-full flex-col gap-12">
        <h2 class="m-0 text-xl leading-24 font-semibold text-rml-heading">{{ $t('withdrawal.ordersTitle') }}</h2>

        <QSkeleton v-if="state.isInitialLoading" variant="card" />
        <QAlert v-else-if="state.ordersError" tone="danger" :message="$t('withdrawal.ordersError')" />
        <p v-else-if="!state.orders?.length" :class="[CARD, 'm-0 text-lg leading-20 text-rml-muted']">
          {{ $t('withdrawal.ordersEmpty') }}
        </p>

        <article
          v-for="order in state.orders ?? []"
          :key="order.id"
          :class="[CARD, 'flex flex-col gap-14 shell:flex-row shell:items-center shell:justify-between']"
        >
          <div class="flex min-w-0 flex-col gap-4">
            <h3 class="m-0 text-xl leading-22 font-semibold text-text">{{ order.title }}</h3>
            <p :class="HINT">{{ order.reference }} · {{ formatAmount(order.amount) }}</p>
            <p :class="HINT">{{ $t('withdrawal.paidOn', { date: formatDate(order.paidAt) }) }}</p>
            <p class="m-0 text-base leading-18 font-medium text-text">
              {{ order.declared
                ? $t('withdrawal.alreadySent', { date: formatDate(order.declared.declaredAt), number: order.declared.number })
                : $t('withdrawal.until', { date: formatDate(order.deadlineAt) }) }}
            </p>
          </div>
          <button v-if="!order.declared" type="button" :class="[PRIMARY, 'shell:shrink-0']" @click="state.choose(order)">
            {{ $t('withdrawal.cta') }}
          </button>
        </article>
      </section>

      <form :class="[CARD, 'flex flex-col gap-12']" novalidate @submit.prevent="state.choose(null)">
        <h2 class="m-0 text-xl leading-24 font-semibold text-rml-heading">
          {{ $t(state.isAuthenticated ? 'withdrawal.otherTitle' : 'withdrawal.guestTitle') }}
        </h2>
        <p v-if="!state.isAuthenticated" :class="HINT">
          {{ $t('withdrawal.signInHint') }}
          <NuxtLink :to="localePath({ path: '/connexion', query: { redirect: localePath('/retractation') } })" class="font-semibold text-primary-link">
            {{ $t('withdrawal.signInLink') }}
          </NuxtLink>
        </p>
        <div class="flex flex-col gap-6">
          <label :for="`${fieldId}-contract`" :class="LABEL">{{ $t('withdrawal.contractLabel') }}</label>
          <input
            :id="`${fieldId}-contract`"
            v-model="state.contract"
            type="text"
            maxlength="150"
            autocomplete="off"
            :placeholder="$t('withdrawal.contractPlaceholder')"
            :aria-invalid="!!state.errors.contract || undefined"
            :aria-describedby="`${fieldId}-contract-hint`"
            :class="inputClass(!!state.errors.contract)"
          >
          <p :id="`${fieldId}-contract-hint`" :class="state.errors.contract ? 'm-0 text-base leading-18 text-danger' : HINT">
            {{ state.errors.contract || $t('withdrawal.contractHint') }}
          </p>
        </div>
        <button type="submit" :class="[PRIMARY, 'shell:self-start']">{{ $t('withdrawal.cta') }}</button>
      </form>
    </template>

    <!-- 2. Relecture et confirmation -->
    <form v-else-if="state.step === 'confirm'" :class="[CARD, 'flex flex-col gap-16']" novalidate @submit.prevent="state.confirm()">
      <BotTrap v-if="!state.isAuthenticated" />
      <h2 class="m-0 text-xl leading-24 font-semibold text-rml-heading">{{ $t('withdrawal.confirmTitle') }}</h2>

      <div class="rounded-[12px] bg-rml-rights-info p-16">
        <p class="m-0 text-lg leading-21 text-text">{{ $t('withdrawal.statement') }}</p>
        <p class="m-0 mt-8 text-xl leading-22 font-semibold break-words text-text">{{ state.contractSummary }}</p>
      </div>

      <div class="flex flex-col gap-6">
        <label :for="`${fieldId}-name`" :class="LABEL">{{ $t('withdrawal.name') }}</label>
        <input
          :id="`${fieldId}-name`"
          v-model="state.fullName"
          type="text"
          maxlength="80"
          autocomplete="name"
          :aria-invalid="!!state.errors.fullName || undefined"
          :class="inputClass(!!state.errors.fullName)"
        >
        <p v-if="state.errors.fullName" class="m-0 text-base leading-18 text-danger">{{ state.errors.fullName }}</p>
      </div>

      <div class="flex flex-col gap-6">
        <label :for="`${fieldId}-email`" :class="LABEL">{{ $t('withdrawal.email') }}</label>
        <input
          :id="`${fieldId}-email`"
          v-model="state.email"
          type="email"
          maxlength="190"
          autocomplete="email"
          inputmode="email"
          :aria-invalid="!!state.errors.email || undefined"
          :aria-describedby="`${fieldId}-email-hint`"
          :class="inputClass(!!state.errors.email)"
        >
        <p :id="`${fieldId}-email-hint`" :class="state.errors.email ? 'm-0 text-base leading-18 text-danger' : HINT">
          {{ state.errors.email || $t(state.isAuthenticated ? 'withdrawal.emailHint' : 'withdrawal.emailHintGuest') }}
        </p>
      </div>

      <p :class="HINT">{{ $t('withdrawal.effects') }}</p>

      <QAlert
        v-if="state.failure"
        tone="danger"
        :title="$t('withdrawal.failureTitle')"
        :message="$t(state.failure === 'retry' ? 'withdrawal.failureRetry' : 'withdrawal.failureGeneric')"
      />

      <div class="flex flex-col gap-10 shell:flex-row shell:items-center">
        <button type="submit" :disabled="state.submitting" :class="PRIMARY">
          <QSpinner v-if="state.submitting" size="sm" />
          <span v-else>{{ $t('withdrawal.confirm') }}</span>
        </button>
        <QButton variant="ghost" tone="neutral" size="lg" :disabled="state.submitting" @click="state.back()">
          {{ $t('withdrawal.back') }}
        </QButton>
      </div>
    </form>

    <!-- 3. Accusé -->
    <template v-else-if="state.receipt">
      <aside role="status" class="box-border flex w-full items-start rounded-[16px] border border-cf-success-border bg-cf-success-bg p-16 shell:p-20">
        <span class="mr-12 mt-2 flex size-28 shrink-0 items-center justify-center rounded-full bg-cf-success-dot">
          <ThemeImg src="/img/icons/contact-success/check-banner.svg" alt="" width="16" height="16" class="block size-16" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="m-0 text-xl leading-22 font-semibold text-text">{{ $t('withdrawal.sentTitle') }}</p>
          <p class="m-0 mt-4 text-lg leading-20 text-text">{{ $t('withdrawal.sentDesc') }}</p>
        </div>
      </aside>

      <dl :class="[CARD, 'm-0 flex flex-col gap-14']">
        <div v-for="row in receiptRows" :key="row.label" class="flex flex-col gap-2">
          <dt class="text-base leading-18 text-rml-muted">{{ row.label }}</dt>
          <dd class="m-0 text-xl leading-22 font-semibold break-words text-text">{{ row.value }}</dd>
        </div>
      </dl>

      <p :class="HINT">{{ $t('withdrawal.sentNext') }}</p>
      <NuxtLink :to="localePath('/')" :class="[PRIMARY, 'shell:self-start']">{{ $t('withdrawal.home') }}</NuxtLink>
    </template>
  </div>
</template>
