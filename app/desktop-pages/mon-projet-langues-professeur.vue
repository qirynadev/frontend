<script setup lang="ts">
/**
 * Choix du professeur desktop ← Figma `601:2406` (mal nommé « Choix de la
 * formule »). Pas d’artboard vide : l’état « Aucun professeur disponible »
 * reprend le chrome 1728 (titre, bandeau garantie, aide) et remplace la
 * grille par un plateau de 5 silhouettes — le même rythme que les cartes.
 *
 * Données et action « Choisir » : mêmes que `pages/mon-projet/langues/
 * [courseId]/professeur.vue`. Pas de fiche coach (`617:662`) ni de favoris
 * (hors API).
 */
import type { ApiError } from '~/core/http/errors'
import { NuxtLink } from '#components'

export interface DesktopTeacherCard {
  id: string
  fullName: string
  photo: string | null
  verified: boolean
  countryLabel: string | null
  flagSrc: string | null
  rating: number | null
  reviewsCount: number
  qualification: string | null
  experienceYears: number | null
}

const props = defineProps<{
  teachers: DesktopTeacherCard[]
  loading: boolean
  error?: ApiError | null
  onRetry?: () => void
  assigning: string | null
  assignError: boolean
}>()

const emit = defineEmits<{
  choose: [teacherId: string]
}>()

const { locale } = useI18n()
const localePath = useLocalePath()

const DESKTOP_TEACHERS_PER_PAGE = 10
const page = ref(1)

const totalPages = computed(() =>
  Math.max(1, Math.ceil(props.teachers.length / DESKTOP_TEACHERS_PER_PAGE)),
)

const pagedTeachers = computed(() => {
  const start = (page.value - 1) * DESKTOP_TEACHERS_PER_PAGE
  return props.teachers.slice(start, start + DESKTOP_TEACHERS_PER_PAGE)
})

const rows = computed(() => {
  const pageTeachers = pagedTeachers.value
  return [pageTeachers.slice(0, 5), pageTeachers.slice(5, 10)].filter(row => row.length > 0)
})

watch(totalPages, (total) => {
  if (page.value > total) page.value = total
})

watch(() => props.teachers.length, () => {
  page.value = 1
})

function initials(fullName: string): string {
  return fullName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join('')
}

function formatRating(value: number | null): string {
  if (value === null) return '—'
  return value.toLocaleString(locale.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
</script>

<template>
  <div class="desktop-boxed flex flex-col gap-24 pb-32 pt-32">
    <QAlert v-if="assignError" tone="danger" :title="$t('languagePlanning.assignErrorTitle')" />

    <PageState
      :loading="loading"
      :error="error"
      :empty="teachers.length === 0"
      :on-retry="onRetry"
    >
      <template #loading>
        <div class="flex flex-col gap-24">
          <QSkeleton variant="rect" :height="88" />
          <div class="flex flex-row gap-16">
            <QSkeleton v-for="index in 5" :key="index" variant="rect" :height="280" class="w-1/5" />
          </div>
          <QSkeleton variant="rect" :height="120" />
        </div>
      </template>

      <template #empty>
        <div class="flex flex-col gap-24">
        <section>
          <h1 class="m-0 text-[30px] leading-36 font-bold tracking-[-0.6px] text-ink-151515">
            {{ $t('languagePlanning.teachersAvailableTitle') }}
          </h1>
        </section>

        <section
          class="flex min-h-480 flex-col items-center justify-center rounded-[24px] border border-line-f3f4f6 bg-paint-ffffff px-80 py-64"
        >
          <div class="flex flex-row items-center gap-16" aria-hidden="true">
            <span
              v-for="index in 5"
              :key="index"
              class="relative flex size-72 items-center justify-center overflow-hidden rounded-full border border-dashed border-line-f3c4cc bg-paint-fff5f6"
            >
              <span class="absolute top-18 size-22 rounded-full bg-paint-f3c4cc" />
              <span class="absolute top-42 h-36 w-40 rounded-t-full bg-paint-f3c4cc" />
            </span>
          </div>

          <h2 class="m-0 mt-32 text-center text-[24px] leading-32 font-bold text-ink-151515">
            {{ $t('languagePlanning.noTeacherAvailableTitle') }}
          </h2>
          <p class="m-0 mt-12 max-w-480 text-center text-[16px] leading-24 font-normal text-ink-6b7280">
            {{ $t('languagePlanning.noTeacherAvailableDescription') }}
          </p>

          <div class="mt-32 flex flex-row items-center gap-16">
            <NuxtLink
              :to="localePath('/mon-projet/langues')"
              class="flex h-48 items-center justify-center rounded-[12px] border border-line-d1d5db bg-paint-ffffff px-24 text-[14px] leading-20 font-semibold text-ink-151515 no-underline"
            >
              {{ $t('desktop.monProjetTeachers.backCta') }}
            </NuxtLink>
            <NuxtLink
              :to="localePath('/messages')"
              class="flex h-48 items-center justify-center rounded-[12px] bg-paint-ff1b40 px-24 text-[14px] leading-20 font-semibold text-white no-underline"
            >
              {{ $t('desktop.monProjetTeachers.helpCta') }}
            </NuxtLink>
          </div>
        </section>

        <div class="flex flex-row items-stretch gap-16">
          <aside class="flex min-w-0 flex-1 items-center gap-16 rounded-[16px] bg-paint-f8f8fc px-24 py-20">
            <ThemeImg
              src="/img/icons/mpl-prof/shield.svg"
              alt=""
              width="44"
              height="44"
              class="block size-44 shrink-0"
              loading="lazy"
              decoding="async" />
            <div class="min-w-0 flex-1">
              <p class="m-0 text-[16px] leading-20 font-bold text-ink-151515">{{ $t('languagePlanning.guaranteeTitle') }}</p>
              <p class="m-0 mt-4 text-[14px] leading-20 font-normal text-ink-6b7280">{{ $t('languagePlanning.guaranteeDesc') }}</p>
            </div>
          </aside>
          <aside class="flex w-360 shrink-0 flex-col justify-center rounded-[16px] bg-paint-fff1f2 px-24 py-20">
            <p class="m-0 text-[16px] leading-20 font-bold text-ink-151515">{{ $t('desktop.monProjetTeachers.helpTitle') }}</p>
            <p class="m-0 mt-6 text-[14px] leading-20 font-normal text-ink-6b7280">{{ $t('desktop.monProjetTeachers.helpDesc') }}</p>
            <NuxtLink
              :to="localePath('/messages')"
              class="mt-12 text-[14px] leading-20 font-semibold text-ink-ff1b40 no-underline"
            >
              {{ $t('desktop.monProjetTeachers.helpCta') }}
            </NuxtLink>
          </aside>
        </div>
        </div>
      </template>

      <section>
        <h1 class="m-0 text-[30px] leading-36 font-bold tracking-[-0.6px] text-ink-151515">
          {{ $t('languagePlanning.teachersAvailableTitle') }}
        </h1>
        <p class="m-0 mt-8 max-w-640 text-[16px] leading-24 font-normal text-ink-6b7280">
          {{ $t('languagePlanning.teacherStepIntro') }}
        </p>
      </section>

      <div class="flex flex-col gap-16">
        <div
          v-for="(row, rowIndex) in rows"
          :key="rowIndex"
          class="flex flex-row gap-16"
        >
          <article
            v-for="teacher in row"
            :key="teacher.id"
            class="relative flex w-1/5 min-w-0 flex-col items-center rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff px-16 pt-20 pb-16"
          >
            <ThemeImg
              v-if="teacher.flagSrc"
              :src="teacher.flagSrc"
              alt=""
              width="20"
              height="14"
              class="absolute top-16 left-16 h-14 w-20 rounded-[2px] object-cover"
              loading="lazy"
              decoding="async" />
            <div class="relative flex size-96 items-center justify-center overflow-hidden rounded-full bg-paint-f8f8fc">
              <ThemeImg
                v-if="teacher.photo"
                :src="teacher.photo"
                alt=""
                width="96"
                height="96"
                class="block size-full object-cover"
                loading="lazy"
                decoding="async" />
              <span v-else class="text-[22px] font-semibold text-ink-9ca3af" aria-hidden="true">{{ initials(teacher.fullName) }}</span>
            </div>
            <p
              v-if="teacher.rating !== null"
              class="mt-[-14px] flex h-24 items-center gap-4 rounded-full bg-paint-ffffff px-8 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
            >
              <ThemeImg src="/img/icons/mpl-prof/star.svg" alt="" width="12" height="12" class="block size-12" loading="lazy" decoding="async" />
              <span class="text-[12px] leading-16 font-bold text-ink-151515">{{ formatRating(teacher.rating) }}</span>
            </p>
            <h2 class="m-0 mt-12 w-full truncate text-center text-[15px] leading-20 font-semibold text-ink-151515">
              {{ teacher.fullName }}
            </h2>
            <p v-if="teacher.countryLabel" class="m-0 mt-4 w-full truncate text-center text-[13px] leading-18 text-ink-6b7280">
              {{ teacher.countryLabel }}
            </p>
            <p
              v-if="teacher.experienceYears !== null"
              class="m-0 mt-12 rounded-full bg-paint-efedfe px-10 py-4 text-[11px] leading-16 font-medium text-ink-4f18f6"
            >
              {{ $t('languagePlanning.experienceYears', teacher.experienceYears) }}
            </p>
            <button
              type="button"
              :disabled="assigning !== null"
              class="mt-16 flex h-40 w-full cursor-pointer items-center justify-center rounded-full border border-line-ff1b40 bg-paint-ffffff text-[14px] leading-20 font-semibold text-ink-ff1b40 disabled:opacity-60"
              @click="emit('choose', teacher.id)"
            >
              <QSpinner v-if="assigning === teacher.id" size="sm" />
              <span v-else>{{ $t('languagePlanning.chooseTeacher') }}</span>
            </button>
          </article>
        </div>
      </div>

      <QPager
        v-if="totalPages > 1"
        v-model:page="page"
        :total="totalPages"
        :aria-label="$t('languagePlanning.teachersPagerLabel')"
      />

      <div class="flex flex-row items-stretch gap-16">
        <aside class="flex min-w-0 flex-1 items-center gap-16 rounded-[16px] bg-paint-f8f8fc px-24 py-20">
          <ThemeImg
            src="/img/icons/mpl-prof/shield.svg"
            alt=""
            width="44"
            height="44"
            class="block size-44 shrink-0"
            loading="lazy"
            decoding="async" />
          <div class="min-w-0 flex-1">
            <p class="m-0 text-[16px] leading-20 font-bold text-ink-151515">{{ $t('languagePlanning.guaranteeTitle') }}</p>
            <p class="m-0 mt-4 text-[14px] leading-20 font-normal text-ink-6b7280">{{ $t('languagePlanning.guaranteeDesc') }}</p>
          </div>
        </aside>
        <aside class="flex w-360 shrink-0 flex-col justify-center rounded-[16px] bg-paint-fff1f2 px-24 py-20">
          <p class="m-0 text-[16px] leading-20 font-bold text-ink-151515">{{ $t('desktop.monProjetTeachers.helpTitle') }}</p>
          <p class="m-0 mt-6 text-[14px] leading-20 font-normal text-ink-6b7280">{{ $t('desktop.monProjetTeachers.helpDesc') }}</p>
          <NuxtLink
            :to="localePath('/messages')"
            class="mt-12 text-[14px] leading-20 font-semibold text-ink-ff1b40 no-underline"
          >
            {{ $t('desktop.monProjetTeachers.helpCta') }}
          </NuxtLink>
        </aside>
      </div>
    </PageState>
  </div>
</template>
