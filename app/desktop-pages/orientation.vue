<script setup lang="ts">
/**
 * Orientation desktop ← Figma `Profilage` (998:555), 1728 px.
 * Formules : `GET /profilage` + `GET /profilage/formulas` (même source que mobile).
 *
 * Réglable dans Profilage depuis le 2026-10-24 : textes, icônes et photo de
 * la page (`offer.page`), situations du panneau de droite (catégories
 * sociales, `offer.audiences`). Ce qui n'y est pas saisi garde les
 * traductions et les visuels de la maquette.
 */
import { offerPageRepo } from '~/core/repositories'
import { emphasisSegments } from '~/utils/emphasis'
import { pageIcon, pageListText, pageText } from '~/utils/page-content'

const { t, n, locale } = useI18n()
const ASSET = '/img/desktop/orientation'

const audience = ref('')

/** Situations de la maquette, tant que le profilage n'en sert aucune. */
const AUDIENCES_MAQUETTE = [
  {
    id: 'eleve' as const,
    icon: `${ASSET}/path-eleve.svg`,
    iconBg: 'bg-paint-fef3f2',
    titleKey: 'desktop.orientation.audience.studentHighschool',
    descKey: 'desktop.orientation.audience.studentHighschoolDesc',
  },
  {
    id: 'etudiant' as const,
    icon: `${ASSET}/path-etudiant.svg`,
    iconBg: 'bg-paint-faf5ff',
    titleKey: 'desktop.orientation.audience.studentUni',
    descKey: 'desktop.orientation.audience.studentUniDesc',
  },
  {
    id: 'professionnel' as const,
    icon: `${ASSET}/path-pro.svg`,
    iconBg: 'bg-paint-fff7ed',
    titleKey: 'desktop.orientation.audience.pro',
    descKey: 'desktop.orientation.audience.proDesc',
  },
] as const

/** Pastilles des situations, par position. */
const AUDIENCE_BGS = ['bg-paint-fef3f2', 'bg-paint-faf5ff', 'bg-paint-fff7ed'] as const

const heroStats = [
  { icon: `${ASSET}/stat-profiles.svg`, valueKey: 'desktop.orientation.stat1Value', labelKey: 'desktop.orientation.stat1Label', bg: 'bg-paint-fee7e7', iconSize: 20 },
  { icon: `${ASSET}/stat-satisfaction.svg`, valueKey: 'desktop.orientation.stat2Value', labelKey: 'desktop.orientation.stat2Label', bg: '', iconSize: 40 },
  { icon: `${ASSET}/stat-experts.svg`, valueKey: 'desktop.orientation.stat3Value', labelKey: 'desktop.orientation.stat3Label', bg: 'bg-paint-fef0e6', iconSize: 20 },
] as const

const trusts = [
  { icon: `${ASSET}/trust-pay.svg`, bg: 'bg-paint-f3eefd', titleKey: 'desktop.orientation.trustPayTitle', descKey: 'desktop.orientation.trustPayDesc' },
  { icon: `${ASSET}/trust-visio.svg`, bg: 'bg-paint-ecf8ef', titleKey: 'desktop.orientation.trustVisioTitle', descKey: 'desktop.orientation.trustVisioDesc' },
  { icon: `${ASSET}/trust-experts.svg`, bg: 'bg-paint-fef0e5', titleKey: 'desktop.orientation.trustExpertsTitle', descKey: 'desktop.orientation.trustExpertsDesc' },
] as const

const VISUALS = [
  {
    key: 'pele',
    icon: `${ASSET}/icon-pele.svg`,
    iconBg: 'bg-paint-fef2f2',
    name: 'text-ink-fd0302',
    card: 'border-line-febfc6',
    price: 'text-ink-f50210',
    button: 'border-0 bg-paint-f50210 text-white',
    check: `${ASSET}/check-pele.svg`,
    popular: true,
  },
  {
    key: 'tyson',
    icon: `${ASSET}/icon-tyson.svg`,
    iconBg: 'bg-paint-f0fdf4',
    name: 'text-ink-149841',
    card: 'border-line-f5faf8',
    price: 'text-ink-149841',
    button: 'border border-line-bbf7d0 bg-paint-ffffff text-ink-16a34a',
    check: `${ASSET}/check-tyson.svg`,
    popular: false,
  },
  {
    key: 'jordan',
    icon: `${ASSET}/icon-jordan.svg`,
    iconBg: 'bg-paint-faf5ff',
    name: 'text-ink-570ef8',
    card: 'border-line-f1effd',
    price: 'text-ink-570ef8',
    button: 'border border-line-e9d5ff bg-paint-ffffff text-ink-9333ea',
    check: `${ASSET}/check-jordan.svg`,
    popular: false,
  },
] as const

const { data: offer, apiError, isInitialLoading, refresh } = await usePageData(
  'orientation-offer-desktop',
  () => offerPageRepo.bySlug('orientation', locale.value),
  { watch: [locale] },
)

const tiers = computed(() => {
  const list = [...(offer.value?.tiers ?? [])].reverse()
  return list.map((tier, index) => {
    const name = tier.name.toLowerCase()
    const byName = VISUALS.find(visual => name.includes(visual.key))
    return {
      tier,
      visual: byName ?? VISUALS[Math.min(index, VISUALS.length - 1)]!,
    }
  })
})

const { pending: checkoutPending, errorKey: checkoutErrorKey, start: startCheckout } = useCheckout()
// Formules affichées sur cette page : consultation d'offre. La page est aussi
// montée, cachée, sur téléphone : rien n'y part (2026-12-11).
useTrackOfferView(offer, { when: useDevice().isDesktop })

const page = computed(() => offer.value?.page ?? null)
const texte = (key: string) => pageText(page.value, key)

const titre = computed(() => {
  const saisi = texte('heading')
  return saisi ? emphasisSegments(saisi) : null
})

const chiffres = computed(() => heroStats.map((stat, index) => ({
  ...stat,
  image: pageIcon(page.value, 'stats', index),
  value: pageListText(page.value, 'stats', index, 'value') ?? t(stat.valueKey),
  label: pageListText(page.value, 'stats', index, 'label') ?? t(stat.labelKey),
})))

const engagements = computed(() => trusts.map((item, index) => ({
  ...item,
  image: pageIcon(page.value, 'trust', index),
  titre: pageListText(page.value, 'trust', index, 'title') ?? t(item.titleKey),
  texte: pageListText(page.value, 'trust', index, 'text') ?? t(item.descKey),
})))

/** Situations : catégories sociales du profilage, sinon celles de la maquette. */
const situations = computed(() => {
  const saisies = offer.value?.audiences ?? []
  if (saisies.length === 0) {
    return AUDIENCES_MAQUETTE.map(item => ({
      id: item.id as string,
      icon: item.icon,
      iconBg: item.iconBg,
      titre: t(item.titleKey),
      texte: t(item.descKey),
    }))
  }
  return saisies.map((item, index) => ({
    id: item.slug || String(index),
    icon: item.icon,
    iconBg: AUDIENCE_BGS[index % AUDIENCE_BGS.length]!,
    titre: item.title,
    texte: item.description,
  }))
})

/** Première situation cochée par défaut, comme la maquette. */
const situationChoisie = computed(() => audience.value || situations.value[0]?.id || '')
</script>

<template>
  <div class="desktop-boxed flex w-full flex-col gap-[var(--q-space-section,24px)] pt-20 pb-32 text-ink-1a1d2b">
    <div class="desktop-split gap-32">
      <div class="flex min-w-0 flex-1 flex-col gap-42">
        <section class="flex flex-col items-start gap-16 xl:flex-row xl:items-center">
          <div class="flex min-w-0 w-full max-w-498 flex-col">
            <span class="inline-flex w-fit rounded-[6px] bg-paint-f0ecff px-12 py-4 text-[11px] leading-[16.5px] font-bold tracking-[0.55px] text-ink-580ffe uppercase">
              {{ texte('badge') ?? $t('desktop.orientation.badge') }}
            </span>
            <h1 v-if="titre" class="m-0 pt-16 text-[length:var(--q-fs-hero,40px)] leading-[1.21] font-semibold whitespace-pre-line">
              <span
                v-for="(segment, index) in titre"
                :key="index"
                :class="segment.emphasis ? 'text-ink-ed1c24' : ''"
              >{{ segment.text }}</span>
            </h1>
            <h1 v-else class="m-0 pt-16 text-[length:var(--q-fs-hero,40px)] leading-[1.21] font-semibold">
              <span class="block">{{ $t('desktop.orientation.titleBefore') }}</span>
              <span>
                {{ $t('desktop.orientation.titleMid') }}
                <span class="text-ink-ed1c24">{{ $t('desktop.orientation.titleAccent') }}</span>
              </span>
            </h1>
            <p class="m-0 max-w-448 pt-16 text-[length:var(--q-fs-body,16px)] leading-26 whitespace-pre-line">
              {{ texte('intro') ?? $t('desktop.orientation.intro') }}
            </p>
            <div class="flex flex-nowrap items-center gap-24 pt-32">
              <div v-for="stat in chiffres" :key="stat.valueKey" class="flex shrink-0 items-center gap-12">
                <ThemeImg v-if="stat.image" :src="stat.image" alt="" width="40" height="40" class="block size-40 shrink-0" loading="lazy" decoding="async" />
                <span
                  v-else
                  class="flex size-40 shrink-0 items-center justify-center overflow-hidden rounded-full"
                  :class="stat.bg || undefined"
                >
                  <ThemeImg
                    :src="stat.icon"
                    alt=""
                    :width="stat.iconSize"
                    :height="stat.iconSize"
                    :class="stat.iconSize === 40 ? 'size-40' : 'size-20'"
                    loading="lazy"
                    decoding="async" />
                </span>
                <div class="shrink-0">
                  <p class="m-0 whitespace-nowrap text-[14px] leading-[17.5px] font-bold">{{ stat.value }}</p>
                  <p class="m-0 whitespace-nowrap text-[12px] leading-[15px] text-ink-3e3e3e">{{ stat.label }}</p>
                </div>
              </div>
            </div>
          </div>
          <div class="relative w-full max-w-496 shrink-0">
            <ThemeImg :src="page?.heroImage ?? `${ASSET}/hero.jpg`" alt="" width="1024" height="682" class="block h-auto w-full" loading="lazy" decoding="async" />
          </div>
        </section>

        <section class="rounded-16 border border-line-f0f2f6 bg-paint-ffffff px-16 pt-15 pb-32">
          <h2 class="m-0 text-center text-[length:var(--q-fs-title,24px)] leading-32 font-semibold">
            {{ texte('formulas_title') ?? $t('offer.title') }}
          </h2>
          <p class="m-0 pt-4 text-center text-[15px] leading-[22.5px] text-ink-404040">
            {{ texte('formulas_text') ?? $t('offer.subtitle') }}
          </p>

          <PageState :loading="isInitialLoading" :error="apiError" :on-retry="() => refresh()">
            <template #loading>
              <div class="grid grid-cols-3 gap-14 pt-24">
                <QSkeleton v-for="i in 3" :key="i" variant="rect" :height="420" />
              </div>
            </template>

            <QAlert
              v-if="checkoutErrorKey"
              class="mt-16"
              tone="danger"
              :title="$t('auth.error.title')"
              :message="$t(checkoutErrorKey)"
            />

            <div v-if="tiers.length > 0" class="grid grid-cols-3 gap-14 pt-24">
              <article
                v-for="entry in tiers"
                :key="entry.tier.id"
                class="relative flex flex-col rounded-16 border bg-paint-ffffff p-24"
                :class="entry.visual.card"
              >
                <span
                  v-if="entry.visual.popular"
                  class="absolute top-[-1px] right-0 inline-flex items-center gap-4 rounded-tr-[16px] rounded-bl-[4px] bg-paint-ed1c24 px-12 py-4 text-[11px] leading-[16.5px] font-bold text-white"
                >
                  <ThemeImg :src="`${ASSET}/star.svg`" alt="" width="12" height="12" class="size-12" loading="lazy" decoding="async" />
                  {{ texte('popular_label') ?? $t('desktop.orientation.popular') }}
                </span>
                <div class="flex flex-col items-center">
                  <div class="flex items-center justify-center gap-16">
                    <span class="flex size-48 items-center justify-center rounded-full" :class="entry.visual.iconBg">
                      <ThemeImg :src="entry.visual.icon" alt="" width="24" height="24" class="size-24" loading="lazy" decoding="async" />
                    </span>
                    <h3 class="m-0 text-[20px] leading-28 font-semibold" :class="entry.visual.name">
                      {{ entry.tier.name }}
                    </h3>
                  </div>
                  <p class="m-0 pt-8 text-center text-[12px] leading-18 font-medium text-ink-393939">
                    {{ $t(`orientation.formules.${entry.visual.key}.tagline`) }}
                  </p>
                </div>
                <ul v-if="entry.tier.features.length > 0" class="m-0 flex flex-1 list-none flex-col gap-8 p-0 pt-20">
                  <li v-for="feature in entry.tier.features" :key="feature" class="flex items-start gap-10 text-[13px] leading-[16.25px]">
                    <ThemeImg :src="entry.visual.check" alt="" width="16" height="16" class="mt-2 size-16 shrink-0" loading="lazy" decoding="async" />
                    <span class="min-w-0">{{ feature }}</span>
                  </li>
                </ul>
                <div class="mt-auto flex flex-col items-center pt-32">
                  <p class="m-0 pb-20 text-[28px] leading-42 font-semibold" :class="entry.visual.price">
                    {{ n(entry.tier.price.amount, 'currency') }}
                  </p>
                  <button
                    v-if="offer"
                    type="button"
                    :disabled="checkoutPending === entry.tier.id || (checkoutPending !== null && checkoutPending !== entry.tier.id)"
                    class="flex w-full cursor-pointer items-center justify-center rounded-[10px] px-16 py-12 text-[14px] leading-21 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                    :class="entry.visual.button"
                    @click="startCheckout(offer, entry.tier)"
                  >
                    <QSpinner v-if="checkoutPending === entry.tier.id" size="sm" />
                    <span v-else>{{ $t('offer.choose') }}</span>
                  </button>
                </div>
              </article>
            </div>
            <QEmptyState
              v-else-if="!isInitialLoading"
              class="mt-24"
              icon="ic-of-jordan"
              :title="$t('offer.emptyTitle')"
              :description="$t('offer.emptyDescription')"
            />
          </PageState>
        </section>

        <div class="grid grid-cols-3 gap-16 rounded-16 border border-line-f0f2f6 bg-paint-ffffff px-32 py-20 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <div
            v-for="(item, index) in engagements"
            :key="item.titleKey"
            class="flex items-center gap-16"
            :class="index > 0 ? 'border-l border-line-f0f2f6 pl-32' : ''"
          >
            <ThemeImg v-if="item.image" :src="item.image" alt="" width="48" height="48" class="block size-48 shrink-0" loading="lazy" decoding="async" />
            <span v-else class="flex size-48 shrink-0 items-center justify-center rounded-full" :class="item.bg">
              <ThemeImg :src="item.icon" alt="" width="24" height="24" class="size-24" loading="lazy" decoding="async" />
            </span>
            <div class="min-w-0">
              <p class="m-0 text-[14px] leading-21 font-bold">{{ item.titre }}</p>
              <p class="m-0 text-[13px] leading-[19.5px] text-ink-525252">{{ item.texte }}</p>
            </div>
          </div>
        </div>
      </div>

      <aside class="desktop-rail flex flex-col">
        <div class="rounded-16 border border-line-f3f4f6 bg-paint-ffffff p-24">
          <h2 class="m-0 text-[17px] leading-[25.5px] font-bold">{{ texte('audience_title') ?? $t('desktop.orientation.audience.title') }}</h2>
          <p class="m-0 pt-4 text-[13px] leading-[19.5px] text-ink-202020">{{ texte('audience_text') ?? $t('desktop.orientation.audience.lead') }}</p>
          <div class="flex flex-col gap-16 pt-24" role="radiogroup" :aria-label="texte('audience_title') ?? $t('desktop.orientation.audience.title')">
            <button
              v-for="item in situations"
              :key="item.id"
              type="button"
              role="radio"
              :aria-checked="situationChoisie === item.id"
              class="relative flex w-full items-center gap-16 rounded-16 border bg-paint-ffffff p-16 text-left"
              :class="situationChoisie === item.id ? 'border-line-fe5358' : 'border-line-f2f4f8'"
              @click="audience = item.id"
            >
              <span class="flex size-48 shrink-0 items-center justify-center overflow-hidden rounded-full" :class="item.iconBg">
                <ThemeImg
                  v-if="item.icon"
                  :src="item.icon"
                  alt=""
                  width="24"
                  height="24"
                  class="block size-24 object-contain"
                  loading="lazy"
                  decoding="async" />
              </span>
              <span class="min-w-0 flex-1 pr-28">
                <span class="block text-[15px] leading-[22.5px] font-semibold">{{ item.titre }}</span>
                <span class="mt-2 line-clamp-3 text-[12px] leading-[15px] text-ink-252525">{{ item.texte }}</span>
              </span>
              <span
                class="absolute top-1/2 right-16 size-20 -translate-y-1/2 rounded-full border box-border"
                :class="situationChoisie === item.id ? 'border-line-f60914' : 'border-line-e5e7eb'"
                aria-hidden="true"
              >
                <span v-if="situationChoisie === item.id" class="absolute inset-[4px] rounded-full bg-paint-f60914" />
              </span>
            </button>
          </div>
        </div>

        <div class="mt-24 flex items-start gap-16 rounded-16 bg-paint-fef2f3 p-24 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <ThemeImg v-if="pageIcon(page, 'guarantee', 0)" :src="pageIcon(page, 'guarantee', 0)!" alt="" width="48" height="48" class="block size-48 shrink-0" loading="lazy" decoding="async" />
          <span v-else class="flex size-48 shrink-0 items-center justify-center rounded-full bg-paint-fee9ea">
            <ThemeImg :src="`${ASSET}/guarantee.svg`" alt="" width="24" height="24" class="size-24" loading="lazy" decoding="async" />
          </span>
          <div>
            <p class="m-0 text-[15px] leading-[22.5px] font-bold text-ink-252525">{{ texte('guarantee_title') ?? $t('desktop.orientation.guaranteeTitle') }}</p>
            <p class="m-0 pt-4 text-[13px] leading-[21px] whitespace-pre-line">{{ texte('guarantee_text') ?? $t('desktop.orientation.guaranteeDesc') }}</p>
          </div>
        </div>

        <div class="mt-24 rounded-16 border border-line-f3f4f6 bg-paint-ffffff p-24 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <p class="m-0 text-[15px] leading-[22.5px] font-bold text-ink-151515">{{ texte('social_title') ?? $t('desktop.orientation.socialTitle') }}</p>
          <div class="flex items-center pt-20">
            <div class="flex">
              <ThemeImg
                v-for="i in 4"
                :key="i"
                :src="`${ASSET}/avatar-${i}.png`"
                alt=""
                width="32"
                height="32"
                class="-ml-2 size-32 rounded-full object-cover shadow-[0_0_0_2px_white] first:ml-0"
                loading="lazy"
                decoding="async" />
            </div>
            <div class="pl-16 text-[12px] leading-16 font-extrabold">
              {{ texte('rating') ?? '4.9/5' }}
              <span class="pl-8 font-normal text-ink-fbbf24">★★★★★</span>
            </div>
          </div>
          <p class="m-0 pt-12 text-[12px] leading-18 text-ink-2d2d2d">{{ texte('social_text') ?? $t('desktop.orientation.socialCount') }}</p>
        </div>
      </aside>
    </div>
  </div>
</template>
