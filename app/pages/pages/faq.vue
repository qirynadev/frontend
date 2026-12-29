<script setup lang="ts">
/**
 * Questions fréquentes : contenu du back-office (page « FAQ »), dans le style des
 * pages légales. Écran proposé le 2026-12-29 faute de maquette ; si Kader en livre
 * une, seuls cette page et `AppFaq.vue` sont à reprendre.
 */
const { t } = useI18n()
const { page, document, apiError, isInitialLoading, refresh } = await useLegalCmsPage('faq')

const query = ref('')
// `?? []` : une page gardée en cache avant l'ajout du champ n'en a pas.
const entries = computed(() => page.value?.faq ?? [])

useContractSeo(() => page.value?.seo, t('faq.title'))
useSchemaOrg(() => entries.value.length > 0
  ? {
      '@type': 'FAQPage',
      mainEntity: entries.value.map((entry) => ({
        '@type': 'Question',
        name: entry.question,
        acceptedAnswer: { '@type': 'Answer', text: entry.answer },
      })),
    }
  : null)
</script>

<template>
  <div class="flex flex-1 flex-col shell:hidden">
    <div class="flex w-full max-w-full flex-col gap-22 box-border">
      <AppTopBar :back="true" back-to="/reglages/centre-aide" :gap="0" />

      <PageState :loading="isInitialLoading" :error="apiError" :on-retry="() => refresh()">
        <template #loading>
          <QSkeleton variant="text" :lines="10" />
        </template>

        <template v-if="page">
          <AppLegalHeader :title="$t('faq.title')" :intro="$t('faq.intro')" />
          <AppFaq v-if="entries.length" v-model:query="query" :entries="entries" />
          <!-- Contenu saisi hors de l'éditeur de questions : affiché tel quel. -->
          <AppLegalSections v-else-if="document" :sections="document.sections" />
        </template>
      </PageState>
    </div>
  </div>

  <div class="hidden shell:block">
    <PageState :loading="isInitialLoading" :error="apiError" :on-retry="() => refresh()">
      <div v-if="page" class="desktop-boxed flex flex-col gap-23 pt-32 pb-32">
        <AppLegalHeader :title="$t('faq.title')" :intro="$t('faq.intro')" />
        <AppFaq v-if="entries.length" v-model:query="query" :entries="entries" />
        <AppLegalSections v-else-if="document" :sections="document.sections" />
      </div>
    </PageState>
  </div>
</template>
