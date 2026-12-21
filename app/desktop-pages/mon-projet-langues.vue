<script setup lang="ts">
/**
 * Mon projet — Langues desktop. Pas d’artboard Figma 1728 : le téléphone
 * (`860:4150` / `862:241`) est agrandi en cadre boxed. L’état vide (aucun
 * achat) n’a pas de maquette large : plateau de 3 tickets vides + CTA formules.
 *
 * Mêmes données et mêmes actions que `pages/mon-projet/langues/index.vue`.
 */
import type { LangueProgressStep } from '~/config/projet-langue-mock'
import type { ApiError } from '~/core/http/errors'
import { NuxtLink } from '#components'

export interface DesktopLangueLevelTestCard {
  orderId: string
  status: 'pending' | 'completed'
  language: string
  levelLabel: string
}

export interface DesktopLanguePlannedCard {
  id: string
  title: string
  timeLabel: string
  dateLabel: string
  canJoin: boolean
}

export interface DesktopLangueUnplannedCard {
  id: string
  title: string
  durationLabel: string
  to: string | null
}

defineProps<{
  loading: boolean
  error?: ApiError | null
  onRetry?: () => void
  empty: boolean
  progressPct: number
  progressSteps: LangueProgressStep[]
  levelTestCards: DesktopLangueLevelTestCard[]
  checkingResult: boolean
  lmsOpeningKey: string | null
  lmsFailure: { key: string; message: string } | null
  nextCourseLabels: { dateLabel: string; timeLabel: string } | null
  countdown: { h: number; m: number; s: number }
  canJoinNext: boolean
  planningHidden: boolean
  plannedEmpty: boolean
  plannedCards: DesktopLanguePlannedCard[]
  plannedTotalPages: number
  unplannedEmpty: boolean
  unplannedCards: DesktopLangueUnplannedCard[]
  unplannedTotalPages: number
}>()

const activeTab = defineModel<'planned' | 'unplanned'>('activeTab', { required: true })
const plannedPage = defineModel<number>('plannedPage', { required: true })
const unplannedPage = defineModel<number>('unplannedPage', { required: true })

const emit = defineEmits<{
  join: [sessionId: string]
  joinNext: []
  enterLms: [orderId: string]
}>()

const localePath = useLocalePath()
</script>

<template>
  <div class="desktop-boxed flex flex-col gap-24 pb-32 pt-32">
    <PageState
      :loading="loading"
      :error="error"
      :empty="empty"
      :on-retry="onRetry"
    >
      <template #loading>
        <div class="flex flex-col gap-24">
          <QSkeleton variant="rect" :height="88" />
          <div class="flex flex-row gap-16">
            <QSkeleton variant="rect" :height="220" class="flex-1" />
            <QSkeleton variant="rect" :height="220" class="w-400" />
          </div>
          <QSkeleton variant="rect" :height="280" />
        </div>
      </template>

      <template #empty>
        <div class="flex flex-col gap-24">
          <section>
            <h1 class="m-0 text-[30px] leading-36 font-bold tracking-[-0.6px] text-ink-151515">
              {{ $t('languagePlanning.title') }}
            </h1>
            <p class="m-0 mt-8 max-w-640 text-[16px] leading-24 font-normal text-ink-6b7280">
              {{ $t('languagePlanning.intro') }}
            </p>
          </section>

          <section class="flex min-h-480 flex-col items-center justify-center rounded-[24px] border border-line-f3f4f6 bg-paint-ffffff px-80 py-64">
            <div class="flex w-full max-w-720 flex-row gap-16" aria-hidden="true">
              <div
                v-for="index in 3"
                :key="index"
                class="flex w-1/3 min-w-0 flex-col rounded-[16px] border border-dashed border-line-f3c4cc bg-paint-fff5f6 px-16 py-20"
              >
                <span class="flex size-44 items-center justify-center overflow-hidden rounded-[10px] bg-paint-ffffff">
                  <ThemeImg
                    src="/img/icons/mpl-langue/session-cal.svg"
                    alt=""
                    width="28"
                    height="28"
                    class="block size-28 opacity-40"
                    loading="lazy"
                    decoding="async" />
                </span>
                <span class="mt-16 h-12 w-4/5 rounded-full bg-paint-f3c4cc" />
                <span class="mt-8 h-8 w-3/5 rounded-full bg-paint-f8d5db" />
              </div>
            </div>

            <h2 class="m-0 mt-40 text-center text-[24px] leading-32 font-bold text-ink-151515">
              {{ $t('languagePlanning.emptyTitle') }}
            </h2>
            <p class="m-0 mt-12 max-w-480 text-center text-[16px] leading-24 font-normal text-ink-6b7280">
              {{ $t('languagePlanning.emptyDescription') }}
            </p>

            <div class="mt-32 flex flex-row items-center gap-16">
              <NuxtLink
                :to="localePath('/mon-projet')"
                class="flex h-48 items-center justify-center rounded-[12px] border border-line-d1d5db bg-paint-ffffff px-24 text-[14px] leading-20 font-semibold text-ink-151515 no-underline"
              >
                {{ $t('desktop.monProjetLangues.backCta') }}
              </NuxtLink>
              <NuxtLink
                :to="localePath('/langues')"
                class="flex h-48 items-center justify-center rounded-[12px] bg-paint-ff1b40 px-24 text-[14px] leading-20 font-semibold text-white no-underline"
              >
                {{ $t('languagePlanning.discoverCta') }}
              </NuxtLink>
            </div>
          </section>
        </div>
      </template>

      <div class="flex flex-col gap-24">
        <section>
          <h1 class="m-0 text-[30px] leading-36 font-bold tracking-[-0.6px] text-ink-151515">
            {{ $t('languagePlanning.title') }}
          </h1>
          <p class="m-0 mt-8 max-w-640 text-[16px] leading-24 font-normal text-ink-6b7280">
            {{ $t('languagePlanning.intro') }}
          </p>
        </section>

        <div class="flex flex-row items-stretch gap-16">
          <section class="min-w-0 flex-1 rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-32 py-28">
            <div class="flex flex-row items-start justify-between gap-24">
              <div class="min-w-0 flex-1">
                <h2 class="m-0 text-[20px] leading-28 font-bold text-ink-151515">
                  {{ $t('languageProject.progressTitle') }}
                </h2>
                <p class="m-0 mt-6 text-[14px] leading-20 text-ink-6b7280">
                  {{ $t('languageProject.progressHint') }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end">
                <p class="m-0 text-[32px] leading-36 font-bold text-ink-fc037f">{{ progressPct }}%</p>
                <p class="m-0 mt-4 text-[13px] leading-18 font-medium text-ink-151515">
                  {{ $t('languageProject.progressDone') }}
                </p>
              </div>
            </div>
            <div class="mt-20 h-8 w-full overflow-hidden rounded-full bg-paint-fde8f2">
              <div class="h-8 rounded-full bg-paint-fc037f" :style="{ width: `${progressPct}%` }" />
            </div>
            <div class="relative mt-28 flex flex-row items-start">
              <div
                class="pointer-events-none absolute top-16 left-[16.67%] right-[16.67%] border-t border-line-e5e7eb"
                aria-hidden="true"
              />
              <component
                :is="step.to ? NuxtLink : 'div'"
                v-for="step in progressSteps"
                :key="step.id"
                :to="step.to ? localePath(step.to) : undefined"
                class="relative z-1 flex w-1/3 flex-col items-center gap-10"
                :class="step.to ? 'no-underline' : ''"
              >
                <span
                  v-if="step.status === 'done'"
                  class="flex size-32 items-center justify-center rounded-full bg-paint-fb027d"
                >
                  <ThemeImg src="/img/icons/mpl-langue/check.svg" alt="" width="16" height="16" class="block size-16" loading="lazy" decoding="async" />
                </span>
                <span
                  v-else-if="step.status === 'current'"
                  class="flex size-32 items-center justify-center rounded-full border border-line-fb027d bg-paint-ffffff"
                >
                  <span class="text-[14px] leading-24 font-medium text-ink-fb027d">{{ step.id }}</span>
                </span>
                <span
                  v-else
                  class="flex size-32 items-center justify-center rounded-full border border-line-e5e7eb bg-paint-ffffff"
                >
                  <span class="text-[14px] leading-24 font-medium text-ink-9ca3af">{{ step.id }}</span>
                </span>
                <p
                  class="m-0 whitespace-pre-line text-center text-[13px] leading-18"
                  :class="{
                    'font-semibold text-ink-151515': step.status === 'current',
                    'font-normal text-ink-9ca3af': step.status === 'todo',
                    'font-normal text-ink-151515': step.status === 'done',
                  }"
                >{{ $t(step.labelKey) }}</p>
              </component>
            </div>
          </section>

          <aside
            v-if="nextCourseLabels"
            class="flex w-400 shrink-0 flex-col justify-center rounded-[16px] px-24 py-28"
            style="background-image: linear-gradient(157.8deg, #4f46e5 0%, #ff0055 100%)"
          >
            <div class="flex items-center gap-10">
              <ThemeImg src="/img/icons/mpl-langue/next-cal.svg" alt="" width="28" height="28" class="block size-28" loading="lazy" decoding="async" />
              <h2 class="m-0 text-[16px] leading-24 font-semibold text-white">{{ $t('languageProject.nextTitle') }}</h2>
            </div>
            <p class="m-0 mt-16 flex items-center gap-8 text-[14px] leading-20 text-white/90">
              <ThemeImg src="/img/icons/mpl-langue/next-date.svg" alt="" width="14" height="14" class="block size-14 shrink-0" loading="lazy" decoding="async" />
              <span>{{ nextCourseLabels.dateLabel }}</span>
            </p>
            <p class="m-0 mt-8 flex items-center gap-8 text-[14px] leading-20 text-white/90">
              <ThemeImg src="/img/icons/mpl-langue/next-clock.svg" alt="" width="14" height="14" class="block size-14 shrink-0" loading="lazy" decoding="async" />
              <span>{{ nextCourseLabels.timeLabel }}</span>
            </p>
            <p class="m-0 mt-20 text-[13px] leading-18 text-white">{{ $t('languageProject.startsIn') }}</p>
            <div class="mt-8 flex flex-row items-center gap-8">
              <div class="flex size-52 flex-col items-center justify-center rounded-[10px] bg-paint-ffffff">
                <span class="text-[18px] leading-22 font-bold text-ink-fc037f">{{ countdown.h }}</span>
                <span class="text-[10px] leading-12 font-medium text-ink-fc037f">{{ $t('languageProject.unitH') }}</span>
              </div>
              <div class="flex size-52 flex-col items-center justify-center rounded-[10px] bg-paint-ffffff">
                <span class="text-[18px] leading-22 font-bold text-ink-fc037f">{{ countdown.m }}</span>
                <span class="text-[10px] leading-12 font-medium text-ink-fc037f">{{ $t('languageProject.unitMin') }}</span>
              </div>
              <div class="flex size-52 flex-col items-center justify-center rounded-[10px] bg-paint-ffffff">
                <span class="text-[18px] leading-22 font-bold text-ink-fc037f">{{ countdown.s }}</span>
                <span class="text-[10px] leading-12 font-medium text-ink-fc037f">{{ $t('languageProject.unitS') }}</span>
              </div>
              <button
                type="button"
                :disabled="!canJoinNext"
                :class="[
                  'inline-flex size-52 shrink-0 items-center justify-center rounded-full border-0 bg-paint-ffffff p-0',
                  canJoinNext ? 'cursor-pointer' : 'cursor-not-allowed opacity-50',
                ]"
                :aria-label="$t('languageProject.connect')"
                @click="emit('joinNext')"
              >
                <ThemeImg src="/img/icons/mpl-langue/connect-video.svg" alt="" width="18" height="18" class="block size-18" loading="lazy" decoding="async" />
              </button>
            </div>
          </aside>
        </div>

        <p
          v-if="checkingResult"
          class="m-0 text-[14px] leading-20 text-ink-6b7280"
          role="status"
        >
          {{ $t('languageProject.levelTestChecking') }}
        </p>

        <section
          v-for="card in levelTestCards"
          :key="card.orderId"
          class="flex flex-row items-start gap-20 rounded-[16px] border border-line-e8e4ff bg-paint-f8f7ff px-28 py-24"
        >
          <ThemeImg
            src="/img/mpo-test-clipboard.png"
            alt=""
            width="85"
            height="85"
            class="block size-85 shrink-0 object-cover"
            loading="lazy"
            decoding="async" />
          <div class="min-w-0 flex-1">
            <p v-if="card.language" class="m-0 text-[13px] leading-18 font-medium text-ink-6b7280">{{ card.language }}</p>
            <h2 class="m-0 mt-4 text-[18px] leading-24 font-bold text-ink-151515">
              {{ card.status === 'completed'
                ? $t('languageProject.levelTestDoneTitle', { level: card.levelLabel })
                : $t('languageProject.levelTestTitle') }}
            </h2>
            <p class="m-0 mt-8 text-[14px] leading-20 text-ink-6b7280">
              {{ card.status === 'completed'
                ? $t('languageProject.levelTestDoneDesc')
                : $t('languageProject.levelTestPendingDesc') }}
            </p>
            <button
              type="button"
              :disabled="lmsOpeningKey !== null"
              :class="[
                'mt-16 inline-flex items-center gap-8 rounded-[10px] border border-line-4f18f6 bg-paint-ffffff px-16 py-10 text-[14px] leading-20 font-semibold text-ink-4f18f6',
                lmsOpeningKey !== null ? 'cursor-wait opacity-60' : 'cursor-pointer',
              ]"
              @click="emit('enterLms', card.orderId)"
            >
              <ThemeImg src="/img/icons/ic-mpo-external.svg" alt="" width="14" height="14" class="block size-14 shrink-0" loading="lazy" decoding="async" />
              <span v-if="lmsOpeningKey === card.orderId">{{ $t('languageProject.levelTestOpening') }}</span>
              <span v-else-if="card.status === 'completed'">{{ $t('languageProject.levelTestDoneCta') }}</span>
              <span v-else>{{ $t('languageProject.levelTestCta') }}</span>
            </button>
            <p
              v-if="lmsFailure?.key === card.orderId"
              class="m-0 mt-8 text-[13px] leading-18 font-medium text-ink-ff1b40"
              role="alert"
            >
              {{ lmsFailure.message }}
            </p>
          </div>
        </section>

        <section v-if="!planningHidden" class="flex flex-col gap-20">
          <div
            class="flex h-52 w-full flex-row rounded-[12px] border border-line-d1d5db bg-paint-ffffff p-4"
            role="tablist"
            :aria-label="$t('languageProject.tabsLabel')"
          >
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'planned'"
              :class="[
                'flex h-full w-1/2 cursor-pointer items-center justify-center gap-8 rounded-[8px] border-0 text-[14px] leading-20 font-semibold',
                activeTab === 'planned' ? 'bg-paint-fff1f7 text-ink-fa007a' : 'bg-transparent text-ink-3f4254',
              ]"
              @click="activeTab = 'planned'"
            >
              <ThemeImg src="/img/icons/mpl-langue/tab-planned.svg" alt="" width="12" height="14" class="block h-14 w-12 shrink-0" loading="lazy" decoding="async" />
              <span>{{ $t('languageProject.tabPlanned') }}</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'unplanned'"
              :class="[
                'flex h-full w-1/2 cursor-pointer items-center justify-center gap-8 rounded-[8px] border-0 text-[14px] leading-20 font-semibold',
                activeTab === 'unplanned' ? 'bg-paint-f4f1ff text-ink-4329f7' : 'bg-transparent text-ink-3f4254',
              ]"
              @click="activeTab = 'unplanned'"
            >
              <ThemeImg src="/img/icons/mpl-langue/tab-unplanned.svg" alt="" width="12" height="12" class="block size-12 shrink-0" loading="lazy" decoding="async" />
              <span>{{ $t('languageProject.tabUnplanned') }}</span>
            </button>
          </div>

          <div v-show="activeTab === 'planned'" class="flex flex-col gap-12">
            <div
              v-if="plannedEmpty"
              class="flex flex-col items-center rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-40 py-48 text-center"
            >
              <p class="m-0 text-[18px] leading-24 font-semibold text-ink-151515">{{ $t('languagePlanning.plannedEmptyTitle') }}</p>
              <p class="m-0 mt-8 max-w-420 text-[14px] leading-20 text-ink-6b7280">{{ $t('languagePlanning.plannedEmptyDescription') }}</p>
            </div>
            <article
              v-for="card in plannedCards"
              :key="card.id"
              class="relative flex w-full items-center gap-20 overflow-hidden rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-24 py-20"
            >
              <span class="absolute top-0 bottom-0 left-0 w-4 bg-paint-fd087d" aria-hidden="true" />
              <ThemeImg src="/img/icons/mpl-langue/session-cal.svg" alt="" width="44" height="44" class="block size-44 shrink-0" loading="lazy" decoding="async" />
              <div class="min-w-0 flex-1">
                <h2 class="m-0 text-[16px] leading-24 font-semibold text-ink-151515">{{ card.title }}</h2>
                <p class="m-0 mt-6 flex items-center gap-8 text-[14px] leading-20 text-ink-6b7280">
                  <ThemeImg src="/img/icons/mpl-langue/clock.svg" alt="" width="14" height="14" class="block size-14 shrink-0" loading="lazy" decoding="async" />
                  <span>{{ card.timeLabel }}</span>
                </p>
                <p class="m-0 mt-4 flex items-center gap-8 text-[14px] leading-20 text-ink-6b7280">
                  <ThemeImg src="/img/icons/mpl-langue/calendar.svg" alt="" width="14" height="14" class="block size-14 shrink-0" loading="lazy" decoding="async" />
                  <span>{{ card.dateLabel }}</span>
                </p>
              </div>
              <button
                type="button"
                :disabled="!card.canJoin"
                :class="[
                  'inline-flex shrink-0 items-center justify-center gap-8 rounded-[10px] border border-line-ff1b40 bg-paint-ffffff px-16 py-10 text-[14px] leading-20 font-semibold text-ink-ff1b40',
                  card.canJoin ? 'cursor-pointer' : 'cursor-not-allowed opacity-40',
                ]"
                @click="emit('join', card.id)"
              >
                <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" loading="lazy" decoding="async" />
                <span>{{ $t('languageProject.connect') }}</span>
              </button>
            </article>
            <QPager
              v-if="plannedTotalPages > 1"
              v-model:page="plannedPage"
              :total="plannedTotalPages"
              :aria-label="$t('languagePlanning.plannedPagerLabel')"
            />
          </div>

          <div v-show="activeTab === 'unplanned'" class="flex flex-col gap-12">
            <div
              v-if="unplannedEmpty"
              class="flex flex-col items-center rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-40 py-48 text-center"
            >
              <p class="m-0 text-[18px] leading-24 font-semibold text-ink-151515">{{ $t('languagePlanning.unplannedEmptyTitle') }}</p>
              <p class="m-0 mt-8 max-w-420 text-[14px] leading-20 text-ink-6b7280">{{ $t('languagePlanning.unplannedEmptyDescription') }}</p>
            </div>
            <article
              v-for="card in unplannedCards"
              :key="card.id"
              class="relative flex w-full items-center gap-20 overflow-hidden rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-24 py-20"
            >
              <span class="absolute top-0 bottom-0 left-0 w-4 bg-paint-fd087d" aria-hidden="true" />
              <ThemeImg src="/img/icons/mpl-langue/session-cal.svg" alt="" width="44" height="44" class="block size-44 shrink-0" loading="lazy" decoding="async" />
              <div class="min-w-0 flex-1">
                <h2 class="m-0 text-[16px] leading-24 font-semibold text-ink-151515">{{ card.title }}</h2>
                <p class="m-0 mt-6 text-[14px] leading-20 text-ink-6b7280">{{ card.durationLabel }}</p>
              </div>
              <NuxtLink
                v-if="card.to"
                :to="localePath(card.to)"
                class="inline-flex shrink-0 items-center justify-center gap-8 rounded-[10px] border border-line-ff1b40 bg-paint-ffffff px-16 py-10 text-[14px] leading-20 font-semibold text-ink-ff1b40 no-underline"
              >
                <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" loading="lazy" decoding="async" />
                <span>{{ $t('languageProject.schedule') }}</span>
              </NuxtLink>
              <button
                v-else
                type="button"
                class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-8 rounded-[10px] border border-line-ff1b40 bg-paint-ffffff px-16 py-10 text-[14px] leading-20 font-semibold text-ink-ff1b40"
              >
                <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" loading="lazy" decoding="async" />
                <span>{{ $t('languageProject.schedule') }}</span>
              </button>
            </article>
            <QPager
              v-if="unplannedTotalPages > 1"
              v-model:page="unplannedPage"
              :total="unplannedTotalPages"
              :aria-label="$t('languagePlanning.unplannedPagerLabel')"
            />
          </div>
        </section>
      </div>
    </PageState>
  </div>
</template>
