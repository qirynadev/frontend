<script setup lang="ts">
/**
 * Fiche école desktop ← Figma `Fiche ecole` (8:562), 1728 px.
 */
import type { School, SchoolFormation, SchoolSummary } from '~/core/contracts'
import { schoolTitleBadges } from '~/config/school-title-badges'
import { formationVisual } from '~/config/formation-visual'

const props = defineProps<{
  school: School
  formations: SchoolFormation[]
  similarSchools: SchoolSummary[]
  destinationSlug: string
  domaine: string
}>()

const emit = defineEmits<{
  share: []
  'select-formation': [formation: SchoolFormation]
}>()

const { t } = useI18n()
const localePath = useLocalePath()

const ASSET = '/img/desktop/fiche-ecole'

const activeTab = ref<'presentation' | 'formations' | 'points'>('presentation')

const tabs = computed(() => [
  { value: 'presentation' as const, label: t('school.detail.tabPresentation'), icon: 'ed-tab-presentation' },
  { value: 'formations' as const, label: t('school.detail.tabFormations'), icon: 'ed-tab-formations' },
  { value: 'points' as const, label: t('school.detail.tabStrengths'), icon: 'ed-tab-points' },
])

const locationLabel = computed(() =>
  [props.school.city, props.school.country.name].filter(Boolean).join(' • '),
)

const titleBadges = computed(() => schoolTitleBadges(props.school))

/**
 * Onglet « Points forts », même logique que le mobile.
 *
 * `School.pointsForts` (champ dédié, directives-backend §19, livré le
 * 2026-09-05) d'abord ; à défaut l'ancienne convention `School.details[]`,
 * une entrée dont le titre saisi en admin vaut « points forts ». Sans rien,
 * l'onglet reste vide — jamais rempli avec autre chose.
 *
 * Le desktop ignorait le champ dédié (2026-09-20) : il n'affichait donc que
 * les écoles restées sur l'ancienne convention, et rien pour celles migrées.
 */
const strengthsHtml = computed(() => {
  if (props.school.pointsForts) return props.school.pointsForts
  const match = props.school.details.find(item => item.title.trim().toLowerCase() === 'points forts')
  return match?.description ?? ''
})

/** Même règle que la fiche mobile : domaine de l'URL, sinon celui de l'école (2026-11-23). */
const ctaTo = computed(() => {
  const slug = props.domaine || props.school.area?.slug || ''
  return localePath(slug ? `/offres/${slug}` : '/orientation')
})

/**
 * Les écoles similaires partagent le domaine de la fiche affichée : le lien
 * vise leur fiche de ce domaine-là, même quand la page a été ouverte sans
 * `?domaine=` (une école enseignée dans deux domaines a deux fiches).
 */
function similarHref(item: SchoolSummary) {
  const base = `/destinations/${props.destinationSlug}/ecoles/${item.slug}`
  const domaine = props.domaine || props.school.area?.slug || ''
  return localePath(domaine ? `${base}?domaine=${domaine}` : base)
}

function similarLocation(item: SchoolSummary) {
  return [item.city, item.country.name].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="desktop-boxed desktop-split gap-23 pt-32 pb-32">
    <div class="flex min-w-0 flex-1 flex-col gap-23">
      <!-- Héros -->
      <div class="relative h-407 w-full overflow-hidden rounded-[16px] bg-paint-0a1128 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <ThemeImg
          optimize
          v-if="school.image"
          :src="school.image"
          :alt="school.title"
          width="1062"
          height="407"
          format="webp"
          sizes="1062px"
          class="pointer-events-none absolute inset-0 size-full object-cover" />
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-t from-paint-0a1128/90 via-paint-0a1128/40 to-transparent"
          aria-hidden="true"
        />

        <div class="absolute right-20 top-20 z-1 flex items-center gap-12">
          <button
            type="button"
            class="flex size-40 cursor-pointer items-center justify-center rounded-full bg-paint-ffffff shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
            :aria-label="$t('school.detail.share')"
            @click="emit('share')"
          >
            <span class="size-16 overflow-clip">
              <ThemeImg :src="`${ASSET}/share.svg`" alt="" width="16" height="16" class="block size-full" loading="lazy" decoding="async" />
            </span>
          </button>
        </div>

        <div class="absolute inset-x-0 bottom-0 z-1 flex items-end gap-36 px-32 pb-24">
          <div class="flex h-198 w-189 shrink-0 items-center justify-center rounded-[16px] bg-paint-ffffff px-16 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
            <!--
              Tout le cadre (189 × 198, moins `px-16`) : l'ancien plafond 150 × 52
              réduisait un logo carré (la plupart) à 52 px de haut, perdu au milieu
              du blanc. Un logo large garde toute la largeur, un logo carré ou haut
              occupe la hauteur.
            -->
            <ThemeImg
              optimize
              v-if="school.logo"
              :src="school.logo"
              :alt="school.title"
              width="157"
              height="166"
              format="webp"
              fit="contain"
              background="white"
              class="max-h-166 max-w-157 object-contain" />
            <QIcon v-else name="building" :size="40" class="text-muted" />
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-19 pb-20">
            <h1 class="m-0 text-[42px] leading-40 font-semibold tracking-[-0.9px] text-white">
              {{ school.title }}
            </h1>
            <p
              v-if="locationLabel"
              class="m-0 flex items-center gap-8 text-[16px] leading-20 font-medium tracking-[-0.154px] text-white/90"
            >
              <span class="size-16 shrink-0 overflow-clip">
                <ThemeImg :src="`${ASSET}/pin.svg`" alt="" width="16" height="16" class="block size-full" loading="lazy" decoding="async" />
              </span>
              {{ locationLabel }}
            </p>
            <div
              v-if="titleBadges.length"
              class="flex items-center gap-8 pt-8"
            >
              <span
                v-for="badge in titleBadges"
                :key="badge.labelKey"
                class="rounded-[6px] px-12 py-6 text-[12px] leading-[16.5px] font-medium tracking-[0.275px] text-white"
                :class="badge.uppercase ? 'uppercase' : ''"
                :style="{ backgroundColor: badge.bg }"
              >
                {{ $t(badge.labelKey) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <SchoolOtherDomains
        :domains="school.otherDomains"
        :destination-slug="destinationSlug"
        :school-slug="school.slug"
      />

      <!-- Onglets + contenu -->
      <div class="flex w-full flex-col gap-31 rounded-[16px] border border-line-f9fafb bg-paint-ffffff p-33 shadow-[0_0_3px_rgba(0,0,0,0.12)]">
        <div
          class="flex w-full rounded-[14px] border border-line-f8f8fc bg-paint-fdfdfd p-1 box-border"
          role="tablist"
          :aria-label="$t('school.detail.tabsLabel')"
        >
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.value"
            class="flex flex-1 cursor-pointer items-center justify-center gap-8 rounded-xl border px-12 py-12 text-[20px] leading-20 font-semibold tracking-[-0.154px] whitespace-nowrap box-border transition-colors duration-150"
            :class="activeTab === tab.value
              ? 'border-line-e2dff5 bg-paint-f8f7ff text-ink-2d00fc'
              : 'border-transparent bg-transparent text-ink-000000'"
            @click="activeTab = tab.value"
          >
            <QIcon :name="tab.icon" :size="16" class="shrink-0" />
            <span>{{ tab.label }}</span>
          </button>
        </div>

        <div v-show="activeTab === 'presentation'" class="w-full">
          <RichText
            v-if="school.presentation"
            :content="school.presentation"
            class="text-[16px] leading-[22.75px] tracking-[-0.154px] text-ink-252525 [&_p]:text-[16px] [&_p]:leading-[22.75px] [&_p]:text-ink-252525"
          />
          <p v-else class="m-0 text-[16px] leading-[22.75px] text-ink-252525">
            {{ $t('school.detail.emptyDescription') }}
          </p>
        </div>

        <div v-show="activeTab === 'formations'" class="flex w-full flex-col gap-16">
          <p v-if="formations.length === 0" class="m-0 text-[16px] leading-[22.75px] text-ink-252525">
            {{ $t('school.detail.emptyDescription') }}
          </p>
          <button
            v-for="formation in formations"
            :key="formation.title"
            type="button"
            class="flex w-full cursor-pointer items-start gap-16 rounded-[12px] border border-line-f3f4f6 bg-paint-ffffff p-20 text-left shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            @click="emit('select-formation', formation)"
          >
            <span :class="['flex size-44 shrink-0 items-center justify-center rounded-full', formationVisual(formation).bg]">
              <QIcon :name="formationVisual(formation).icon" :size="22" :class="formationVisual(formation).fg" />
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="m-0 text-[16px] leading-20 font-semibold text-ink-040c3d">{{ formation.title }}</h3>
              <div class="flex flex-wrap items-center gap-12 pt-6 text-[13px] leading-[16.5px] font-medium text-ink-65738f">
                <span class="flex items-center gap-6 whitespace-nowrap">
                  <QIcon name="ic-ed-grad" :size="12" :height="9" />
                  <span>{{ formation.grade }}</span>
                </span>
                <span aria-hidden="true">|</span>
                <span class="flex items-center gap-6 whitespace-nowrap">
                  <QIcon name="ic-ed-clock" :size="9" />
                  <span>{{ formation.duration }}</span>
                </span>
              </div>
            </div>
          </button>
        </div>

        <div v-show="activeTab === 'points'" class="w-full">
          <RichText
            v-if="strengthsHtml"
            :content="strengthsHtml"
            class="text-[16px] leading-[22.75px] tracking-[-0.154px] text-ink-252525 [&_p]:text-[16px] [&_p]:leading-[22.75px] [&_p]:text-ink-252525"
          />
        </div>
      </div>
    </div>

    <!-- Colonne droite 334 -->
    <aside class="desktop-rail-sm flex flex-col gap-23">
      <div
        v-if="similarSchools.length > 0"
        class="flex w-full flex-col gap-12 rounded-[16px] border border-line-f9fafb bg-paint-ffffff px-33 pt-30 pb-14 shadow-[0_0_3px_rgba(0,0,0,0.12)]"
      >
        <h2 class="m-0 text-[20px] leading-[25.5px] font-semibold tracking-[-0.442px] text-ink-040c3d">
          {{ $t('desktop.ficheEcole.similarTitle') }}
        </h2>
        <div class="flex w-full flex-col">
          <NuxtLink
            v-for="item in similarSchools"
            :key="item.id"
            :to="similarHref(item)"
            class="flex items-center gap-16 border-b border-line-efeff1 py-11 text-inherit no-underline last:border-b-0"
          >
            <div class="flex size-52 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-line-f3f4f6 bg-paint-ffffff shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              <ThemeImg
                optimize
                v-if="item.logo"
                :src="item.logo"
                :alt="item.title"
                width="40"
                height="40"
                format="webp"
                fit="contain"
                background="white"
                class="max-h-40 max-w-40 object-contain" />
              <QIcon v-else name="building" :size="20" class="text-muted" />
            </div>
            <div class="flex min-w-0 flex-col gap-4">
              <p class="m-0 truncate text-[13px] leading-[16.25px] font-semibold tracking-[-0.078px] text-ink-151515">
                {{ item.title }}
              </p>
              <p
                v-if="similarLocation(item)"
                class="m-0 truncate text-[11px] leading-[16.5px] tracking-[0.066px] text-ink-040c3d"
              >
                {{ similarLocation(item) }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </div>

      <div class="flex w-full flex-col items-center gap-8 rounded-[16px] border border-line-fee2e2 bg-paint-fff0f2 px-33 pt-33 pb-33">
        <div class="flex w-full items-start gap-16">
          <span class="flex size-56 shrink-0 items-center justify-center overflow-clip rounded-full bg-paint-fbe7e9 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
            <span class="size-24 overflow-clip">
              <ThemeImg :src="`${ASSET}/cta-headset.svg`" alt="" width="24" height="24" class="block size-full" loading="lazy" decoding="async" />
            </span>
          </span>
          <div class="flex min-w-0 flex-1 flex-col gap-8 pt-8">
            <p class="m-0 text-[13px] leading-[18px] font-semibold tracking-[-0.45px] text-ink-040c3d">
              {{ $t('desktop.ficheEcole.ctaTitle') }}
              <span class="block">{{ school.title }} ?</span>
            </p>
            <p class="m-0 pb-16 text-[13px] leading-[19.5px] tracking-[-0.078px] text-ink-040c3d">
              {{ $t('desktop.ficheEcole.ctaDesc') }}
            </p>
          </div>
        </div>
        <NuxtLink
          :to="ctaTo"
          class="flex w-full items-center justify-center gap-8 rounded-[12px] bg-paint-ff1b40 py-14 text-[14px] leading-20 font-semibold tracking-[-0.154px] text-white no-underline"
        >
          {{ $t('desktop.ficheEcole.ctaButton') }}
          <span class="size-16 shrink-0 overflow-clip">
            <ThemeImg :src="`${ASSET}/cta-arrow.svg`" alt="" width="16" height="16" class="block size-full" loading="lazy" decoding="async" />
          </span>
        </NuxtLink>
      </div>
    </aside>
  </div>
</template>
