<script setup lang="ts">
/**
 * Mon Projet - Langue ← Figma (étape 3)
 * - Onglet planifiés : `860:4150` « Mon Projet - Langue 1 »
 * - Onglet à planifier : `862:241` « Mon Projet - Langues 2 »
 * - Étape 5 (certification) : `/mon-projet/langues/certification` ← `863:1956`
 * - CTA Planifier → `/mon-projet/langues/.../professeur` ← `865:2982`
 *
 * Espacement topbar → contenu : **22px** ; sections : **22px**.
 * Mock : `config/projet-langue-mock.ts` + `docs/mon-projet-langue-mocks.md`.
 *
 * **Verrou « test de niveau »** (réel depuis le 2026-10-11) : le test se
 * passe dans le LMS, application à part. Chaque commande de langue porte son
 * état (`Order.levelTest`, voir `qiryna-backoffice/docs/lms-site.md`) :
 * - `not_required` : rien à afficher, la planification fonctionne comme avant
 *   (branchement éteint, compte hors du mode pilote, langue absente du LMS) ;
 * - `pending` : carte « Votre test de niveau » avec son bouton ; les heures de
 *   cette commande ne sont pas proposées à la planification ;
 * - `completed` : carte du niveau obtenu, planification ouverte.
 * Le site ne reproduit aucun verrou : il lit `planningLocked`, et le serveur
 * refuse de toute façon la réservation d'une commande verrouillée.
 */
import type { LanguageProgress, LevelTestStatus, PlannedSession } from '~/core/contracts'
import { paymentRepo, planningRepo } from '~/core/repositories'
import type { LangueProgressStepStatus } from '~/config/projet-langue-mock'
import { langueProgressSteps } from '~/config/projet-langue-mock'
import { forgetStartedLevelTests, startedLevelTests, useLmsEntry } from '~/composables/useLmsEntry'
import { NuxtLink } from '#components'
import DesktopMonProjetLangues from '~/desktop-pages/mon-projet-langues.vue'

/** Cartes par page, sur les deux onglets (planifiés / à planifier). */
const CARDS_PER_PAGE = 5

definePageMeta({ middleware: 'auth' })

const { t, locale } = useI18n()
const localePath = useLocalePath()

type TabId = 'planned' | 'unplanned'
const route = useRoute()
const router = useRouter()
const activeTab = ref<TabId>(
  route.query.tab === 'unplanned' || route.query.tab === 'planned'
    ? route.query.tab
    : 'planned',
)

function setTab(tab: TabId) {
  activeTab.value = tab
  void router.replace({ query: { ...route.query, tab } })
}

/** Horloge d'affichage — countdown et fenêtre de rejointure (`canJoinSession`) en dépendent. */
const nowTick = ref(Date.now())
let nowTickTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  nowTickTimer = setInterval(() => { nowTick.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  if (nowTickTimer) clearInterval(nowTickTimer)
})

const { data: languages, apiError, isInitialLoading, refresh } = await usePageData(
  'langues-unplanned',
  () => planningRepo.unplanned(locale.value),
  { watch: [locale] },
)

const { data: sessions } = await usePageData(
  'langues-planned',
  () => planningRepo.planned(locale.value),
  { watch: [locale] },
)

const { data: orders, refresh: refreshOrders } = await usePageData(
  'langues-orders',
  () => paymentRepo.orders(locale.value),
  { watch: [locale] },
)

/** Vrai si le client a au moins une commande langue (planifiée ou non). */
const hasLanguageData = computed(() => (languages.value?.length ?? 0) > 0 || (sessions.value?.length ?? 0) > 0)

const courseOrders = computed(() => (orders.value ?? []).filter((order) => order.serviceType === 'course'))

/**
 * Avancement d'une commande de langue (étapes de la commande — `Order.checklist`
 * — pas les heures planifiées) ; moyenne de toutes les commandes langue s'il y
 * en a plusieurs (demande du responsable, 2026-08-30 — même principe que les
 * cartes de `mon-projet/index.vue`). 0 % sans commande plutôt qu'une valeur
 * inventée.
 */
const progressPct = computed(() => {
  const list = courseOrders.value
  if (list.length === 0) return 0
  const total = list.reduce((sum, order) => sum + orderChecklistProgress(order), 0)
  return Math.round(total / list.length)
})

/** Langue d'une commande, lue sur ses heures restant à planifier. */
const languageByOrder = computed(() => {
  const map = new Map<string, string>()
  for (const language of languages.value ?? []) {
    for (const lesson of language.lessons) map.set(lesson.orderId, language.title)
  }
  return map
})

interface LevelTestCard {
  orderId: string
  status: Exclude<LevelTestStatus, 'not_required'>
  language: string
  /** « B1 (Intermédiaire) » : niveau détaillé, puis niveau vendu quand il est connu. */
  levelLabel: string
}

/** Une carte par commande de langue soumise au test de niveau, à passer ou passé. */
const levelTestCards = computed<LevelTestCard[]>(() => courseOrders.value.flatMap((order) => {
  const test = order.levelTest
  if (!test || test.status === 'not_required') return []
  const commercial = test.commercialLevel ? t(`course.level.${test.commercialLevel}`) : ''
  return [{
    orderId: order.id,
    status: test.status,
    language: languageByOrder.value.get(order.id) ?? '',
    levelLabel: [test.level ?? '', commercial ? `(${commercial})` : ''].filter(Boolean).join(' '),
  }]
}))

const hasPendingTest = computed(() => levelTestCards.value.some((card) => card.status === 'pending'))
const hasCompletedTest = computed(() => levelTestCards.value.some((card) => card.status === 'completed'))

const { enter: enterLms, openingKey: lmsOpeningKey, failure: lmsFailure } = useLmsEntry()

/**
 * Retour du LMS : le niveau arrive au back-office par un message du LMS, en
 * général en quelques secondes, sans garantie d'ordre avec le retour du
 * navigateur. Si un test ouvert depuis cet onglet est encore « à passer », son
 * état est relu toutes les 4 secondes pendant une trentaine de secondes. Au-
 * delà, le bouton du test reste : le client peut y retourner sans risque, et
 * un rattrapage quotidien du back-office répare tout message perdu.
 */
const CHECK_INTERVAL_MS = 4000
const CHECK_MAX_TRIES = 8
const checkingResult = ref(false)
let checkTimer: ReturnType<typeof setInterval> | null = null

function stopChecking() {
  if (checkTimer) clearInterval(checkTimer)
  checkTimer = null
  checkingResult.value = false
  forgetStartedLevelTests()
}

function awaitedTestStillPending(started: string[]): boolean {
  return levelTestCards.value.some((card) => card.status === 'pending' && started.includes(card.orderId))
}

onMounted(() => {
  const started = startedLevelTests()
  if (started.length === 0) return
  if (!awaitedTestStillPending(started)) {
    forgetStartedLevelTests()
    return
  }

  checkingResult.value = true
  let tries = 0
  checkTimer = setInterval(async () => {
    tries += 1
    await Promise.all([refreshOrders(), refresh()])
    if (!awaitedTestStillPending(started) || tries >= CHECK_MAX_TRIES) stopChecking()
  }, CHECK_INTERVAL_MS)
})
onBeforeUnmount(() => {
  if (checkTimer) clearInterval(checkTimer)
})

function formatSessionTime(session: PlannedSession): string {
  if (!session.startDate || !session.endDate) return ''
  const start = new Date(session.startDate)
  const end = new Date(session.endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return ''
  const tf = new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' })
  const mins = Math.round((end.getTime() - start.getTime()) / 60000)
  const hours = Math.max(1, Math.round(mins / 60))
  return `${tf.format(start)} – ${tf.format(end)} (${hours}h)`
}

function formatSessionDate(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const raw = new Intl.DateTimeFormat(locale.value, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

/**
 * Rejoignable dès 2 min avant le début, jusqu'à la fin — même principe que
 * l'ancien projet (legacy, fenêtre de 15 min), fenêtre resserrée à 2 min à la
 * demande du responsable (2026-08-30).
 */
const JOIN_WINDOW_MS = 2 * 60 * 1000
function canJoinSession(session: PlannedSession): boolean {
  if (!session.startDate || !session.endDate || !session.meetingSessionName) return false
  const start = new Date(session.startDate).getTime()
  const end = new Date(session.endDate).getTime()
  return nowTick.value >= start - JOIN_WINDOW_MS && nowTick.value < end
}

function joinSession(sessionId: string) {
  void router.push(localePath(`/mon-projet/langues/visio/${sessionId}`))
}

/** Cartes onglet « planifiés » — vide si aucune séance n'est planifiée, pas de repli fictif. */
const plannedCards = computed(() => (sessions.value ?? []).map((session) => ({
  id: session.id,
  title: session.title || t('languagePlanning.defaultSessionTitle'),
  timeLabel: formatSessionTime(session),
  dateLabel: formatSessionDate(session.startDate),
  canJoin: canJoinSession(session),
})))

/** Cartes onglet « à planifier » — vide si tout est déjà planifié, pas de repli fictif. */
const unplannedCards = computed(() => (languages.value ?? []).flatMap((language: LanguageProgress) =>
  // Test de niveau à passer : le serveur refuserait la réservation de ces heures.
  language.lessons.filter((lesson) => !lesson.planningLocked).map((lesson, index) => {
    const lang = encodeURIComponent(language.title)
    const to = language.courseId === null
      ? null
      : lesson.needsTeacher
        ? `/mon-projet/langues/${language.courseId}/professeur?order=${lesson.orderId}&lang=${lang}`
        : `/mon-projet/langues/${language.courseId}/planifier?order=${lesson.orderId}&teacher=${lesson.teacher?.id ?? ''}&lang=${lang}`
    return {
      id: `${language.title}-${lesson.orderId}-${index}`,
      title: language.title || t('languagePlanning.defaultSessionTitle'),
      durationLabel: t('languageProject.duration60'),
      to,
    }
  }),
))

/** Pagination client des deux listes, indépendante l'une de l'autre. */
function usePagedList<T>(list: Ref<T[]>) {
  const page = ref(1)
  const totalPages = computed(() => Math.max(1, Math.ceil(list.value.length / CARDS_PER_PAGE)))
  const paged = computed(() => {
    const start = (page.value - 1) * CARDS_PER_PAGE
    return list.value.slice(start, start + CARDS_PER_PAGE)
  })
  watch(totalPages, (total) => {
    if (page.value > total) page.value = total
  })
  return { page, totalPages, paged }
}

/**
 * Rien à planifier ni de planifié tant qu'un test reste à passer : seule la
 * carte du test s'affiche, comme à l'étape 1 de la maquette. Dès qu'une autre
 * commande est ouverte, les onglets reviennent, sans les heures verrouillées.
 */
const planningHidden = computed(() =>
  hasPendingTest.value && plannedCards.value.length === 0 && unplannedCards.value.length === 0)

/**
 * Statut des 3 pastilles (« Ma progression »).
 *
 * 1. Test de niveau : cochée seulement si un test a réellement été passé
 *    (niveau reçu du LMS) ; en cours tant qu'un test reste à passer ; grisée
 *    quand aucun test ne s'applique au compte. Jamais cochée d'office : la
 *    checklist du back-office la marque « terminée » à l'achat hors LMS, ce
 *    qui ne dit rien d'un test passé (remarque du responsable, 2026-10-11).
 * 2. Cours en cours : dès que la planification est ouverte.
 * 3. Test final : à 100 % seulement, seul cumul tranché par le responsable
 *    (§7, `docs/directives-backend.md`).
 */
const progressSteps = computed(() => langueProgressSteps.map((step, index) => {
  const finished = progressPct.value >= 100
  let status: LangueProgressStepStatus
  if (index === 0) status = hasPendingTest.value ? 'current' : hasCompletedTest.value ? 'done' : 'todo'
  else if (index === 1) status = planningHidden.value ? 'todo' : finished ? 'done' : 'current'
  else status = finished ? 'done' : 'todo'
  return { ...step, status }
}))

const { page: plannedPage, totalPages: plannedTotalPages, paged: pagedPlannedCards } = usePagedList(plannedCards)
const { page: unplannedPage, totalPages: unplannedTotalPages, paged: pagedUnplannedCards } = usePagedList(unplannedCards)

/**
 * Prochaine séance réelle (déjà planifiée), à venir ou en cours - `null` si
 * aucune. La carte « Prochain cours » n'existe que dans ce cas : elle
 * retombait avant sur une date de maquette (« Mercredi 21 mai 2024 ») et un
 * compte à rebours fictif de 22 h quand rien n'était planifié.
 */
const nextSession = computed(() => (sessions.value ?? [])
  .filter(s => s.endDate && new Date(s.endDate).getTime() > nowTick.value)
  .sort((a, b) => new Date(a.startDate ?? 0).getTime() - new Date(b.startDate ?? 0).getTime())[0] ?? null)

const nextCourseLabels = computed(() => {
  const session = nextSession.value
  if (!session) return null
  return {
    dateLabel: formatSessionDate(session.startDate),
    timeLabel: formatSessionTime(session),
  }
})

/** Temps restant avant le début de cette même séance (0 une fois commencée). */
const countdownParts = computed(() => {
  const start = nextSession.value?.startDate ? new Date(nextSession.value.startDate).getTime() : nowTick.value
  const totalSec = Math.floor(Math.max(0, start - nowTick.value) / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return { h, m, s }
})

const canJoinNext = computed(() => {
  const session = nextSession.value
  return session !== null && canJoinSession(session)
})

function joinNextSession() {
  const session = nextSession.value
  if (!session || !canJoinNext.value) return
  joinSession(session.id)
}

function openLevelTest(orderId: string) {
  void enterLms({ orderId, target: 'placement' })
}

usePageSeo(() => ({
  title: t('languageProject.seoTitle'),
  description: t('languageProject.seoDescription'),
  noindex: true,
}))
</script>

<template>
  <!-- gap-22 = topbar → Ma progression (et entre sections) ; TopBar gap=0 pour éviter un double 22 -->
  <div class="flex w-full flex-col gap-22 pb-22 shell:hidden">
    <AppTopBar back back-to="/mon-projet" :gap="0" />

    <PageState
      :loading="isInitialLoading"
      :error="apiError"
      :empty="!hasLanguageData"
      :on-retry="() => refresh()"
    >
      <template #loading>
        <div class="flex flex-col gap-22">
          <QSkeleton variant="rect" :height="180" />
          <QSkeleton variant="rect" :height="41" />
          <QSkeleton v-for="i in 3" :key="i" variant="rect" :height="90" />
        </div>
      </template>

      <template #empty>
        <QEmptyState :title="$t('languagePlanning.emptyTitle')" :description="$t('languagePlanning.emptyDescription')">
          <template #action>
            <QButton :to="localePath('/langues')">{{ $t('languagePlanning.discoverCta') }}</QButton>
          </template>
        </QEmptyState>
      </template>

      <div class="flex w-full flex-col gap-22">
        <!-- Ma progression -->
        <section
          class="box-border flex w-full flex-col rounded-[10px] border border-border bg-surface px-19 py-25 shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
          aria-labelledby="lang-progress-title"
        >
          <div class="flex w-full items-start justify-between gap-12">
            <div class="min-w-0 flex-1">
              <h1 id="lang-progress-title" class="m-0 text-[18px] leading-28 font-bold text-text">
                {{ $t('languageProject.progressTitle') }}
              </h1>
              <p class="m-0 pt-4 text-[10px] leading-20 font-normal text-[rgba(10,20,47,0.7)]">
                {{ $t('languageProject.progressHint') }}
              </p>
            </div>
            <div class="flex shrink-0 flex-col items-end">
              <p class="m-0 text-[24px] leading-30 font-bold text-[#fc037f]">{{ progressPct }}%</p>
              <p class="m-0 text-[12px] leading-16 font-medium tracking-[0.3px] text-text">
                {{ $t('languageProject.progressDone') }}
              </p>
            </div>
          </div>

          <div class="w-full pt-16">
            <div class="h-6 w-full overflow-hidden rounded-full bg-primary-soft">
              <div class="h-6 rounded-full bg-[#fc037f]" :style="{ width: `${progressPct}%` }" />
            </div>
          </div>

          <div class="relative flex w-full items-start justify-between pt-24">
            <!-- Ligne centrée sur les pastilles 32px (top 16px), 3 colonnes. -->
            <div
              class="pointer-events-none absolute top-40 left-[16.67%] right-[16.67%] z-0 border-t border-border"
              aria-hidden="true"
            />
            <component
              :is="step.to ? NuxtLink : 'div'"
              v-for="step in progressSteps"
              :key="step.id"
              :to="step.to ? localePath(step.to) : undefined"
              :class="[
                'relative z-1 flex w-64 flex-col items-center gap-8',
                step.to ? 'no-underline' : '',
              ]"
            >
              <span
                v-if="step.status === 'done'"
                class="flex size-32 items-center justify-center rounded-full bg-[#fb027d]"
              >
                <ThemeImg src="/img/icons/mpl-langue/check.svg" alt="" width="16" height="16" class="block size-16" />
              </span>
              <span
                v-else-if="step.status === 'current'"
                class="flex size-32 items-center justify-center rounded-full border border-[#fb027d] bg-surface-card"
              >
                <span class="text-[14px] leading-24 font-medium text-[#fb027d]">{{ step.id }}</span>
              </span>
              <span
                v-else
                class="flex size-32 items-center justify-center rounded-full border border-border bg-surface-card"
              >
                <span class="text-[14px] leading-24 font-medium text-muted">{{ step.id }}</span>
              </span>
              <p
                :class="[
                  'm-0 whitespace-pre-line text-center text-[10px] leading-[12.5px]',
                  step.status === 'current' ? 'font-semibold text-text' : '',
                  step.status === 'todo' ? 'font-normal text-muted-2' : '',
                  step.status === 'done' ? 'font-normal text-text' : '',
                ]"
              >{{ $t(step.labelKey) }}</p>
            </component>
          </div>
        </section>

        <!-- Retour du LMS : le résultat peut arriver quelques secondes après le navigateur -->
        <p
          v-if="checkingResult"
          class="m-0 text-[12px] leading-16 font-normal text-[rgba(10,20,47,0.7)]"
          role="status"
        >
          {{ $t('languageProject.levelTestChecking') }}
        </p>

        <!-- Test de niveau : une carte par commande de langue qui en a un (passé dans le LMS) -->
        <section
          v-for="card in levelTestCards"
          :key="card.orderId"
          class="mpo-test-card w-full rounded-xl border border-mpo-test-border bg-mpo-test-bg px-11 py-17 shadow-2xs box-border"
        >
          <div class="mpo-test-top flex items-start gap-12">
            <div class="mpo-test-illus mpo-test-illus--clipboard size-85 shrink-0 overflow-hidden">
              <ThemeImg src="/img/mpo-test-clipboard.png" alt="" width="85" height="85" class="block size-85 object-cover" />
            </div>
            <div class="mpo-test-copy flex min-w-0 flex-1 flex-col gap-15 pt-4">
              <div class="flex flex-col gap-6">
                <p v-if="card.language" class="m-0 text-exact-11-5 leading-[15.525px] font-medium text-mpo-text">{{ card.language }}</p>
                <h2 class="m-0 text-xl leading-[18.75px] font-bold text-mpo-heading">
                  {{ card.status === 'completed'
                    ? $t('languageProject.levelTestDoneTitle', { level: card.levelLabel })
                    : $t('languageProject.levelTestTitle') }}
                </h2>
              </div>
              <p class="m-0 text-exact-11-5 leading-[15.525px] font-normal text-mpo-text">
                {{ card.status === 'completed'
                  ? $t('languageProject.levelTestDoneDesc')
                  : $t('languageProject.levelTestPendingDesc') }}
              </p>
              <button
                type="button"
                :disabled="lmsOpeningKey !== null"
                :class="[
                  'mpo-test-btn inline-flex w-fit max-w-full items-center gap-6 rounded-[5px] border border-mpo-test-btn bg-surface-card px-13 py-9 text-md leading-[16.5px] font-medium text-mpo-test-btn',
                  lmsOpeningKey !== null ? 'cursor-wait opacity-60' : 'cursor-pointer',
                ]"
                @click="enterLms({ orderId: card.orderId, target: 'placement' })"
              >
                <ThemeImg src="/img/icons/ic-mpo-external.svg" alt="" width="14" height="14" class="block size-14 shrink-0" />
                <span v-if="lmsOpeningKey === card.orderId">{{ $t('languageProject.levelTestOpening') }}</span>
                <span v-else-if="card.status === 'completed'">{{ $t('languageProject.levelTestDoneCta') }}</span>
                <span v-else>{{ $t('languageProject.levelTestCta') }}</span>
              </button>
              <p
                v-if="lmsFailure?.key === card.orderId"
                class="m-0 text-exact-11-5 leading-[15.525px] font-medium text-[#f05]"
                role="alert"
              >
                {{ lmsFailure.message }}
              </p>
            </div>
          </div>
        </section>

        <!-- Prochain cours : hauteur au contenu ; compteur responsive (s → m masqués) -->
        <aside
          v-if="nextCourseLabels"
          class="box-border flex w-full flex-col rounded-2xl p-16 shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-4px_rgba(0,0,0,0.1)]"
          style="background-image: linear-gradient(157.8deg, #4f46e5 0%, #ff0055 100%)"
        >
          <div class="flex w-full items-stretch gap-10">
            <div class="flex min-w-0 flex-1 flex-col justify-center">
              <div class="flex items-center gap-8">
                <span class="relative size-28 shrink-0 overflow-hidden">
                  <ThemeImg src="/img/icons/mpl-langue/next-cal.svg" alt="" width="28" height="28" class="block size-28" />
                </span>
                <h2 class="m-0 text-[13px] leading-20 font-semibold text-white">{{ $t('languageProject.nextTitle') }}</h2>
              </div>
              <div class="flex flex-col gap-4 pt-8">
                <p class="m-0 flex items-center gap-8 text-[10px] leading-16 font-normal text-white/90">
                  <ThemeImg src="/img/icons/mpl-langue/next-date.svg" alt="" width="14" height="14" class="block size-14 shrink-0" />
                  <span>{{ nextCourseLabels.dateLabel }}</span>
                </p>
                <p class="m-0 flex items-center gap-8 text-[10px] leading-16 font-normal text-white/90">
                  <ThemeImg src="/img/icons/mpl-langue/next-clock.svg" alt="" width="14" height="14" class="block size-14 shrink-0" />
                  <span>{{ nextCourseLabels.timeLabel }}</span>
                </p>
              </div>
            </div>

            <!-- Séparateur + bloc compteur décalés vers la gauche -->
            <div class="-ml-8 flex shrink-0 items-stretch gap-8">
              <div class="w-px shrink-0 self-stretch bg-surface-card/20" aria-hidden="true" />

              <div class="flex flex-col items-center justify-center">
                <p class="m-0 pb-6 text-[12px] leading-16 font-normal text-white">{{ $t('languageProject.startsIn') }}</p>
                <div class="flex items-center gap-6">
                  <div class="flex size-40 flex-col items-center justify-center rounded-lg bg-surface-card">
                    <span class="text-[16px] leading-20 font-bold text-[#fc037f]">{{ countdownParts.h }}</span>
                    <span class="text-[8px] leading-10 font-medium text-[#fc037f]">{{ $t('languageProject.unitH') }}</span>
                  </div>
                  <div class="flex size-40 flex-col items-center justify-center rounded-lg bg-surface-card max-2xs:hidden">
                    <span class="text-[16px] leading-20 font-bold text-[#fc037f]">{{ countdownParts.m }}</span>
                    <span class="text-[8px] leading-10 font-medium text-[#fc037f]">{{ $t('languageProject.unitMin') }}</span>
                  </div>
                  <div class="flex size-40 flex-col items-center justify-center rounded-lg bg-surface-card max-xs:hidden">
                    <span class="text-[16px] leading-20 font-bold text-[#fc037f]">{{ countdownParts.s }}</span>
                    <span class="text-[8px] leading-10 font-medium text-[#fc037f]">{{ $t('languageProject.unitS') }}</span>
                  </div>
                  <button
                    type="button"
                    :disabled="!canJoinNext"
                    :class="[
                      'inline-flex size-40 shrink-0 items-center justify-center rounded-full border-0 bg-surface-card p-0',
                      canJoinNext ? 'cursor-pointer' : 'cursor-not-allowed opacity-50',
                    ]"
                    :aria-label="$t('languageProject.connect')"
                    @click="joinNextSession"
                  >
                    <ThemeImg src="/img/icons/mpl-langue/connect-video.svg" alt="" width="16" height="16" class="block size-16" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <!-- Onglets + listes (grille empilée = hauteur stable au changement d’onglet) -->
        <section v-if="!planningHidden" class="flex w-full flex-col gap-22">
          <div
            class="box-border flex h-41 w-full items-stretch rounded-[6px] border border-border bg-surface p-px"
            role="tablist"
            :aria-label="$t('languageProject.tabsLabel')"
          >
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'planned'"
              :class="[
                'flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center gap-8 rounded-[5px] border-0',
                activeTab === 'planned'
                  ? 'border-b border-[#fa007b] bg-surface-card text-[#fa007a]'
                  : 'bg-transparent text-text',
              ]"
              @click="setTab('planned')"
            >
              <ThemeImg src="/img/icons/mpl-langue/tab-planned.svg" alt="" width="10" height="12" class="block h-12 w-10 shrink-0" />
              <span class="text-[11px] leading-[19.5px] font-medium whitespace-nowrap">{{ $t('languageProject.tabPlanned') }}</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'unplanned'"
              :class="[
                'flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center gap-8 rounded-[5px] border-0',
                activeTab === 'unplanned'
                  ? 'border-b border-primary bg-surface-2 text-primary'
                  : 'bg-transparent text-text',
              ]"
              @click="setTab('unplanned')"
            >
              <ThemeImg src="/img/icons/mpl-langue/tab-unplanned.svg" alt="" width="10" height="10" class="block size-10 shrink-0" />
              <span class="text-[11px] leading-[19.5px] font-medium whitespace-nowrap">{{ $t('languageProject.tabUnplanned') }}</span>
            </button>
          </div>

          <div class="grid w-full">
            <!-- Cours planifiés (Langue 1) -->
            <div
              :class="[
                'col-start-1 row-start-1 flex w-full flex-col gap-12',
                activeTab === 'planned' ? 'visible' : 'invisible pointer-events-none',
              ]"
              :aria-hidden="activeTab !== 'planned'"
            >
              <QEmptyState
                v-if="plannedCards.length === 0"
                icon="clock"
                :title="$t('languagePlanning.plannedEmptyTitle')"
                :description="$t('languagePlanning.plannedEmptyDescription')"
              />
              <article
                v-for="card in pagedPlannedCards"
                :key="card.id"
                class="relative box-border flex w-full items-center gap-16 overflow-hidden rounded-2xl border border-border bg-surface-card px-17 py-13 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)]"
              >
                <span class="absolute top-0 bottom-0 left-0 w-4 bg-[#fd087d]" aria-hidden="true" />
                <span class="relative size-44 shrink-0 overflow-hidden">
                  <ThemeImg src="/img/icons/mpl-langue/session-cal.svg" alt="" width="44" height="44" class="block size-44" />
                </span>
                <div class="min-w-0 flex-1">
                  <h2 class="m-0 text-[14px] leading-[22.5px] font-semibold text-text">{{ card.title }}</h2>
                  <p class="m-0 flex items-center gap-6 pt-4 text-[12px] leading-16 font-normal text-[rgba(10,20,47,0.6)]">
                    <ThemeImg src="/img/icons/mpl-langue/clock.svg" alt="" width="14" height="14" class="block size-14 shrink-0" />
                    <span>{{ card.timeLabel }}</span>
                  </p>
                  <p class="m-0 flex items-center gap-6 pt-2 text-[12px] leading-16 font-normal text-[rgba(10,20,47,0.6)]">
                    <ThemeImg src="/img/icons/mpl-langue/calendar.svg" alt="" width="14" height="14" class="block size-14 shrink-0" />
                    <span>{{ card.dateLabel }}</span>
                  </p>
                </div>
                <button
                  type="button"
                  :disabled="!card.canJoin"
                  :class="[
                    'inline-flex shrink-0 items-center justify-center gap-6 rounded-lg border border-primary-link bg-transparent px-7 py-9 text-[10px] leading-16 font-semibold whitespace-nowrap text-primary-link',
                    card.canJoin ? 'cursor-pointer' : 'cursor-not-allowed opacity-40',
                  ]"
                  @click="joinSession(card.id)"
                >
                  <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" />
                  <span>{{ $t('languageProject.connect') }}</span>
                </button>
              </article>

              <QPager
                v-if="plannedTotalPages > 1"
                v-model:page="plannedPage"
                :total="plannedTotalPages"
                :aria-label="$t('languagePlanning.plannedPagerLabel')"
                class="!px-0"
              />
            </div>

            <!-- Cours à planifier (Langues 2) -->
            <div
              :class="[
                'col-start-1 row-start-1 flex w-full flex-col gap-12',
                activeTab === 'unplanned' ? 'visible' : 'invisible pointer-events-none',
              ]"
              :aria-hidden="activeTab !== 'unplanned'"
            >
              <QEmptyState
                v-if="unplannedCards.length === 0"
                icon="clock"
                :title="$t('languagePlanning.unplannedEmptyTitle')"
                :description="$t('languagePlanning.unplannedEmptyDescription')"
              />
              <article
                v-for="card in pagedUnplannedCards"
                :key="card.id"
                class="relative box-border flex w-full items-center gap-16 overflow-hidden rounded-2xl border border-border bg-surface-card px-17 py-13 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)]"
              >
                <span class="absolute top-0 bottom-0 left-0 w-4 bg-[#fd087d]" aria-hidden="true" />
                <span class="relative size-44 shrink-0 overflow-hidden">
                  <ThemeImg src="/img/icons/mpl-langue/session-cal.svg" alt="" width="44" height="44" class="block size-44" />
                </span>
                <div class="min-w-0 flex-1">
                  <h2 class="m-0 text-[14px] leading-[22.5px] font-semibold text-text">{{ card.title }}</h2>
                  <p class="m-0 pt-4 text-[12px] leading-16 font-normal text-[rgba(10,20,47,0.6)]">
                    {{ card.durationLabel }}
                  </p>
                </div>
                <NuxtLink
                  v-if="card.to"
                  :to="localePath(card.to)"
                  class="inline-flex shrink-0 items-center justify-center gap-6 rounded-lg border border-primary-link bg-transparent px-7 py-9 text-[10px] leading-16 font-semibold whitespace-nowrap text-primary-link no-underline"
                >
                  <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" />
                  <span>{{ $t('languageProject.schedule') }}</span>
                </NuxtLink>
                <button
                  v-else
                  type="button"
                  class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-6 rounded-lg border border-primary-link bg-transparent px-7 py-9 text-[10px] leading-16 font-semibold whitespace-nowrap text-primary-link"
                >
                  <ThemeImg src="/img/icons/mpl-langue/video.svg" alt="" width="16" height="16" class="block size-16" />
                  <span>{{ $t('languageProject.schedule') }}</span>
                </button>
              </article>

              <QPager
                v-if="unplannedTotalPages > 1"
                v-model:page="unplannedPage"
                :total="unplannedTotalPages"
                :aria-label="$t('languagePlanning.unplannedPagerLabel')"
                class="!px-0"
              />
            </div>
          </div>
        </section>
      </div>
    </PageState>
  </div>

  <div class="hidden shell:block">
    <DesktopMonProjetLangues
      :active-tab="activeTab"
      v-model:planned-page="plannedPage"
      v-model:unplanned-page="unplannedPage"
      :loading="!!isInitialLoading"
      :error="apiError"
      :on-retry="() => refresh()"
      :empty="!hasLanguageData"
      :progress-pct="progressPct"
      :progress-steps="progressSteps"
      :level-test-cards="levelTestCards"
      :checking-result="checkingResult"
      :lms-opening-key="lmsOpeningKey"
      :lms-failure="lmsFailure"
      :next-course-labels="nextCourseLabels"
      :countdown="countdownParts"
      :can-join-next="canJoinNext"
      :planning-hidden="planningHidden"
      :planned-empty="plannedCards.length === 0"
      :planned-cards="pagedPlannedCards"
      :planned-total-pages="plannedTotalPages"
      :unplanned-empty="unplannedCards.length === 0"
      :unplanned-cards="pagedUnplannedCards"
      :unplanned-total-pages="unplannedTotalPages"
      @update:active-tab="setTab"
      @join="joinSession"
      @join-next="joinNextSession"
      @enter-lms="openLevelTest"
    />
  </div>
</template>
