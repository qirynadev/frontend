<script setup lang="ts">
/**
 * Questions fréquentes, téléphone et ordinateur : recherche et liste dépliable.
 * `<details>` natif : se déplie sans JavaScript, au clavier, et la recherche du
 * navigateur (Ctrl+F) ouvre d'elle-même la bonne réponse.
 */
import type { FaqEntry } from '~/core/contracts'
import { normaliserRecherche } from '~/utils/country-search'

const props = defineProps<{ entries: FaqEntry[] }>()
/** Partagée par les deux versions de la page. */
const query = defineModel<string>('query', { default: '' })

const localePath = useLocalePath()
const searchId = useId()

/** Sans balises ni accents : « reservation » trouve « Réservation ». */
const searchable = computed(() => props.entries.map((entry) => ({
  entry,
  text: normaliserRecherche(`${entry.question} ${entry.answer.replace(/<[^>]*>/g, ' ')}`),
})))

const results = computed(() => {
  const words = normaliserRecherche(query.value).split(/\s+/).filter(Boolean)
  return searchable.value.filter(({ text }) => words.every((word) => text.includes(word))).map(({ entry }) => entry)
})
</script>

<template>
  <div class="flex w-full flex-col gap-22">
    <div class="flex flex-col gap-8">
      <label :for="searchId" class="sr-only">{{ $t('faq.searchLabel') }}</label>
      <div class="box-border flex w-full items-center gap-10 rounded-[12px] border border-cf-input bg-surface-card px-14 focus-within:border-primary">
        <QIcon name="search" :size="18" class="shrink-0 text-rml-muted" />
        <input
          :id="searchId"
          v-model="query"
          type="search"
          autocomplete="off"
          :placeholder="$t('faq.searchPlaceholder')"
          class="min-w-0 flex-1 border-0 bg-transparent py-14 text-lg leading-20 text-text outline-none placeholder:text-cf-placeholder"
        >
      </div>
      <p class="m-0 text-base leading-18 text-rml-muted" aria-live="polite">{{ $t('faq.count', results.length) }}</p>
    </div>

    <div v-if="results.length" class="flex flex-col gap-10">
      <details
        v-for="entry in results"
        :key="entry.question"
        class="group box-border w-full rounded-[16px] border border-rml-row-border bg-surface-card shadow-rp-card shell:border-border shell:shadow-[0_0_3px_rgba(0,0,0,0.12)]"
      >
        <summary class="flex cursor-pointer list-none items-center gap-12 rounded-[16px] p-16 focus-visible:outline-2 focus-visible:outline-primary shell:px-24 shell:py-20 [&::-webkit-details-marker]:hidden">
          <h2 class="m-0 min-w-0 flex-1 text-xl leading-22 font-semibold text-text shell:text-[15px]">{{ entry.question }}</h2>
          <span class="flex size-28 shrink-0 items-center justify-center rounded-full bg-rml-tile text-rml-link transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 5.25 7 9.25 11 5.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </summary>
        <div class="border-t border-rml-row-border px-16 py-16 shell:border-border shell:px-24 shell:py-20">
          <RichText :content="entry.answer" class="legal-article-rich shell:max-w-840" />
        </div>
      </details>
    </div>

    <div v-else class="flex flex-col items-center gap-12 rounded-[16px] bg-rml-rights-info p-24 text-center">
      <p class="m-0 text-lg leading-20 text-text">{{ $t('faq.empty', { query: query.trim() }) }}</p>
      <QButton variant="outline" size="sm" @click="query = ''">{{ $t('faq.reset') }}</QButton>
    </div>

    <aside class="flex w-full flex-col gap-14 rounded-[16px] bg-rml-help p-16 box-border shell:flex-row shell:items-center shell:justify-between shell:p-24">
      <div class="min-w-0">
        <p class="m-0 text-2xl leading-[22.5px] font-semibold text-rml-heading shell:text-[16px]">{{ $t('faq.contactTitle') }}</p>
        <p class="m-0 mt-4 text-lg leading-[19.5px] text-rml-help-text">{{ $t('faq.contactDesc') }}</p>
      </div>
      <NuxtLink
        :to="localePath('/reglages/contact')"
        class="flex shrink-0 items-center justify-center rounded-[12px] bg-primary-cta px-24 py-14 text-xl leading-20 font-semibold text-white no-underline shell:text-[14px]"
      >
        {{ $t('faq.contactCta') }}
      </NuxtLink>
    </aside>
  </div>
</template>
