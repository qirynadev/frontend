<script setup lang="ts">
/**
 * Se rétracter d'un achat : fonction légale, ouverte à tous, avec ou sans compte.
 * Un client qui a perdu son accès doit pouvoir se rétracter ; voir `useWithdrawal`.
 */
import { useWithdrawal, WITHDRAWAL_KEY } from '~/composables/useWithdrawal'

const { t } = useI18n()
const withdrawal = await useWithdrawal()
provide(WITHDRAWAL_KEY, withdrawal)

usePageSeo(() => ({
  title: t('withdrawal.title'),
  description: t('withdrawal.intro'),
  noindex: true,
}))
</script>

<template>
  <div class="flex flex-1 flex-col shell:hidden">
    <div class="flex w-full max-w-full flex-col gap-22 box-border">
      <AppTopBar :back="true" back-to="/reglages" :gap="0" />
      <AppLegalHeader :title="$t('withdrawal.title')" :intro="$t('withdrawal.intro')" />
      <AppWithdrawal />
    </div>
  </div>

  <div class="hidden shell:block">
    <AppDesktopReglagesShell :title="$t('withdrawal.title')" :intro="$t('withdrawal.intro')">
      <AppWithdrawal />
    </AppDesktopReglagesShell>
  </div>
</template>
