<script setup lang="ts">
/**
 * Destination desktop — un seul écran pour tous les pays.
 *
 * Design de référence : `/destinations/france` (Figma `Etudier France` 694:2,
 * hero 503 + rail 476). Avant le 2026-09-20, cinq pays avaient chacun leur
 * écran, textes et images écrits en dur ; les autres, dont l'Allemagne,
 * retombaient sur la mise en page mobile dans le cadre desktop.
 *
 * Tout vient de l'API : nom, accroche, image, statistiques (avec leurs vraies
 * valeurs — celles codées en dur pour la France étaient périmées : « 3 500+ »
 * contre « 97+ » servi), domaines réels, arguments éditoriaux
 * (`SchoolFile.highlights`), présentation, logos d'écoles.
 *
 * Depuis le 2026-10-14, les textes encore figés (grand titre, boutons, titres
 * de sections, réassurance, encart final) et les icônes se règlent aussi dans
 * le back-office (`destination.texts`, `.trust`, `stat.icon`…). Tout champ
 * laissé vide garde le texte des traductions ou l'icône de la maquette
 * (`~/config/desktop-destination`) : le rendu par défaut ne change pas.
 *
 * Chaque section disparaît si sa donnée manque : aucune case vide.
 */
import type { AreaOfStudySummary, Destination, DestinationPageTexts } from '~/core/contracts'
import { emphasisSegments } from '~/utils/emphasis'
import {
  DESTINATION_ASSET,
  ICONES_ARGUMENT,
  ICONES_STAT,
  VISUELS_DOMAINE,
} from '~/config/desktop-destination'

const props = defineProps<{
  destination: Destination
  areas: AreaOfStudySummary[]
}>()

const localePath = useLocalePath()
const { t } = useI18n()

/**
 * Textes administrés de la page ; `null` = texte des traductions. Le repli sur
 * un objet vide couvre un catalogue mis en cache par une version du site
 * antérieure à ces champs (cache serveur de quelques minutes après un
 * déploiement) : la page garde alors simplement ses textes par défaut.
 */
const textes = computed<Partial<DestinationPageTexts>>(() => props.destination.texts ?? {})

/**
 * Grand titre : saisi dans le back-office (mots en couleur entre astérisques),
 * sinon « Étudier en » + le pays en couleur, comme la maquette.
 */
const titre = computed(() =>
  textes.value.heading
    ? emphasisSegments(textes.value.heading)
    : [
        { text: `${t('desktop.destinationPays.titleBefore')} `, emphasis: false },
        { text: props.destination.title, emphasis: true },
      ],
)

/** Domaine présenté à part, dans le menu « MBA » (écoles par zone). */
const MBA_SLUG = 'mba'

const lienEcoles = computed(() => localePath(`/destinations/${props.destination.slug}/ecoles`))

function lienDomaine(slug: string) {
  return localePath(`/destinations/${props.destination.slug}/ecoles?domaine=${slug}`)
}

/**
 * Domaines réels de la destination, illustrés par la maquette quand le slug est
 * connu. Sans MBA sur desktop (2026-10-03) : il a son menu dédié, par zone.
 */
const domaines = computed(() =>
  props.areas.filter(area => area.slug !== MBA_SLUG).map((area) => {
    const visuel = VISUELS_DOMAINE[area.slug]
    return {
      id: area.id,
      slug: area.slug,
      titre: area.title,
      icone: visuel?.icon ?? area.icon,
      /** Sans visuel de maquette, l'icône administrée est posée telle quelle. */
      pastille: visuel?.kind === 'circle' ? (visuel.bg ?? 'bg-paint-f3f5fe') : null,
    }
  }),
)

/**
 * Bouton « voir les écoles » : ouvre directement le premier domaine réel de la
 * destination (choix de Kader, 2026-10-02), la liste complète à défaut.
 */
const lienEcolesCta = computed(() =>
  domaines.value[0] ? lienDomaine(domaines.value[0].slug) : lienEcoles.value,
)

/**
 * Bandeau de réassurance (Kader, 2026-10-02) : trois engagements, icônes du
 * sprite. Libellé et icône remplaçables un à un depuis le back-office.
 */
const REASSURANCE_DEFAUT = [
  { icon: 'ic-trust-shield', labelKey: 'trust.payment', circled: false },
  { icon: 'ic-trust-laurel', labelKey: 'trust.support', circled: true },
  { icon: 'ic-trust-smile', labelKey: 'trust.satisfaction', circled: false },
] as const

const reassurance = computed(() =>
  REASSURANCE_DEFAUT.map((item, index) => ({
    ...item,
    label: props.destination.trust?.[index]?.label ?? t(item.labelKey),
    image: props.destination.trust?.[index]?.icon ?? null,
  })),
)

/**
 * Le back-office accepte quatre paires valeur + libellé sans imposer ni l'une
 * ni l'autre : on n'affiche que les paires complètes, plutôt qu'un chiffre
 * sans légende (l'Allemagne en a deux vides — §29.1).
 */
const statistiques = computed(() =>
  props.destination.stats
    .filter((stat) => stat.value.trim() !== '' && stat.label.trim() !== '')
    .slice(0, 4)
    .map((stat, index) => ({ ...stat, icone: stat.icon ?? ICONES_STAT[index] ?? ICONES_STAT[0] })),
)

/**
 * Arguments « Pourquoi » : `SchoolFile.highlights`, saisis par pays dans le
 * back-office et servis par l'API pour les six destinations. Le front les
 * ignorait et affichait quatre textes écrits en dur, pays par pays — d'où
 * l'impasse sur l'Allemagne. Seules les icônes restent locales, l'API n'en
 * fournissant pas.
 */
const argumentsPays = computed(() =>
  props.destination.highlights.slice(0, 4).map((argument, index) => ({
    icone: argument.icon ?? ICONES_ARGUMENT[index] ?? ICONES_ARGUMENT[0],
    titre: argument.title,
    description: argument.text,
  })),
)

/**
 * Huit logos, comme la maquette : les écoles choisies dans la fiche
 * destination, dans l'ordre (2026-10-28) ; à défaut, les premières écoles du
 * pays qui ont un logo. Une école choisie puis désactivée n'est plus servie
 * par l'API : elle disparaît simplement du bloc.
 */
const logosEcoles = computed(() => {
  const choisies = props.destination.featuredSchoolSlugs ?? []
  if (choisies.length > 0) {
    return choisies
      .map(slug => props.destination.schools.find(ecole => ecole.slug === slug))
      .filter((ecole): ecole is NonNullable<typeof ecole> => ecole !== undefined)
      .slice(0, 8)
  }
  return props.destination.schools.filter((ecole) => ecole.logo).slice(0, 8)
})
</script>

<template>
  <div class="flex w-full flex-col items-center bg-paint-ffffff pb-30 text-ink-1a1d2b">
    <!--
      Hero 503 · chevauche le bloc suivant de 36 px. Colonne flex : le contenu
      prend toute la hauteur (un `h-full` ne s'appliquait pas sous un simple
      `min-h`, d'où un titre et un panneau collés sous la barre de navigation).
      Centrage vertical dans la partie visible : 32 px en haut, 32 + 36 px en bas
      pour le chevauchement.
    -->
    <section class="relative mb-[-36px] flex min-h-[503px] w-full flex-col overflow-hidden bg-paint-ffffff">
      <ThemeImg
        v-if="destination.image"
        :src="destination.image"
        alt=""
        width="1728"
        height="503"
        class="pointer-events-none absolute inset-0 block size-full object-cover object-center"
        fetchpriority="high"
        decoding="async" />
      <!-- Thème sombre : le titre devient clair, un voile sur la gauche de la photo le garde lisible (2026-12-21). -->
      <div
        v-if="destination.image"
        class="q-theme-dark pointer-events-none absolute inset-0 bg-linear-to-r from-black/80 via-black/45 to-transparent"
        aria-hidden="true" />

      <div class="desktop-boxed desktop-split relative flex-1 items-center justify-between pt-32 pb-68">
        <div class="flex min-w-0 flex-1 max-w-672 flex-col items-start justify-center pr-64">
          <div class="flex w-full max-w-504 flex-col gap-12">
            <h1 class="m-0 text-[49px] leading-[54.6px] font-semibold tracking-[-1.4px]">
              <span
                v-for="(segment, index) in titre"
                :key="index"
                :class="segment.emphasis ? 'text-ink-ff1b40' : 'text-ink-1a1a1a'"
              >{{ segment.text }}</span>
            </h1>

            <div class="flex w-full flex-col items-start gap-19">
              <p v-if="destination.tagline" class="m-0 w-full max-w-504 text-[18px] leading-26 font-medium tracking-[-0.32px] text-ink-000000">
                {{ destination.tagline }}
              </p>
              <NuxtLink
                :to="lienEcolesCta"
                class="inline-flex items-center gap-12 rounded-[12px] bg-paint-ff1b40 px-28 py-16 text-[16px] leading-20 font-semibold tracking-[-0.154px] text-white no-underline"
              >
                {{ textes.ctaLabel ?? $t('desktop.destinationPays.ctaExplore') }}
                <span class="size-20 shrink-0 overflow-clip">
                  <ThemeImg :src="`${DESTINATION_ASSET}/arrow-right.svg`" alt="" width="20" height="20" class="block size-full" loading="lazy" decoding="async" />
                </span>
              </NuxtLink>
            </div>
          </div>
        </div>

        <!-- Panneau domaines : titres et liens réels -->
        <aside v-if="domaines.length > 0" class="flex desktop-rail flex-col items-center gap-8 rounded-[9px] border border-line-d1d5db bg-paint-ffffff px-16 pt-21 pb-16 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <h2 class="m-0 w-full text-center text-[20px] leading-28 font-semibold tracking-[-0.46px] text-ink-040c3d">
            {{ textes.domainsTitle ?? $t('desktop.destinationPays.domainsTitle') }}
          </h2>
          <p class="m-0 w-full text-center text-[14px] leading-21 font-medium tracking-[-0.154px] text-ink-000000">
            {{ textes.domainsText ?? $t('desktop.destinationPays.domainsDesc') }}
          </p>

          <div class="mt-8 grid w-full grid-cols-2 gap-8">
            <NuxtLink
              v-for="domaine in domaines"
              :key="domaine.id"
              :to="lienDomaine(domaine.slug)"
              class="flex items-center gap-8 rounded-[10px] border border-line-d1d5db bg-paint-ffffff px-10 py-12 text-inherit no-underline"
            >
              <span
                v-if="domaine.pastille"
                :class="['flex size-32 shrink-0 items-center justify-center rounded-full', domaine.pastille]"
              >
                <ThemeImg v-if="domaine.icone" :src="domaine.icone" alt="" width="18" height="18" class="block size-18 object-contain" loading="lazy" decoding="async" />
              </span>
              <span v-else class="size-32 shrink-0 overflow-clip">
                <ThemeImg v-if="domaine.icone" :src="domaine.icone" alt="" width="32" height="32" class="block size-full object-contain" loading="lazy" decoding="async" />
              </span>

              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-[13px] leading-[17.5px] font-semibold text-ink-040c3d">{{ domaine.titre }}</span>
                <span class="text-[11px] leading-14 font-normal text-ink-6b7280">
                  {{ $t('desktop.destinationPays.domainSchools', { count: areas.find(a => a.slug === domaine.slug)?.schoolCount ?? 0 }) }}
                </span>
              </span>

              <span class="flex h-16 w-20 shrink-0 items-center justify-center pr-4">
                <span class="relative size-16 overflow-clip">
                  <ThemeImg :src="`${DESTINATION_ASSET}/domain/chevron.svg`" alt="" width="6" height="10" class="absolute top-1/4 left-[37.5%] h-1/2 w-1/4 max-w-none" loading="lazy" decoding="async" />
                </span>
              </span>
            </NuxtLink>
          </div>
        </aside>
      </div>
    </section>

    <!-- Stats + pourquoi + réassurance | écoles + CTA -->
    <div class="desktop-boxed desktop-split relative z-10 w-full items-stretch">
      <div class="flex min-w-0 flex-1 flex-col gap-25">
        <div v-if="statistiques.length > 0" class="flex w-full items-center justify-center gap-15 rounded-[9px] border border-line-d1d5db bg-paint-ffffff px-21 py-18 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <template v-for="(stat, index) in statistiques" :key="stat.label">
            <div v-if="index > 0" class="h-64 w-px shrink-0 bg-paint-d1d5db" aria-hidden="true" />
            <div class="flex min-w-0 flex-1 items-start justify-center gap-10">
              <span class="size-45 shrink-0 overflow-clip">
                <ThemeImg :src="stat.icone" alt="" width="45" height="45" class="block size-full" loading="lazy" decoding="async" />
              </span>
              <div class="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <p class="m-0 text-[16px] leading-26 font-semibold tracking-[0.208px] text-ink-040c3d">{{ stat.value }}</p>
                <p class="m-0 text-[14px] leading-15 font-normal text-ink-000000">{{ stat.label }}</p>
              </div>
            </div>
          </template>
        </div>

        <div class="flex w-full flex-col gap-20">
          <h2 class="m-0 text-[20px] leading-28 font-semibold tracking-[-0.46px] text-ink-040c3d">
            {{ textes.whyTitle ?? $t('desktop.destinationPays.whyTitle', { pays: destination.title }) }}
          </h2>

          <!-- Quatre arguments rédigés, ou la présentation réelle à défaut -->
          <div v-if="argumentsPays.length > 0" class="grid grid-cols-4 gap-16">
            <article
              v-for="argument in argumentsPays"
              :key="argument.titre"
              class="flex flex-col gap-8 rounded-[16px] border border-line-d1d5db bg-paint-ffffff p-16 first:rounded-[9px]"
            >
              <div class="flex items-center gap-6">
                <span class="size-36 shrink-0 overflow-clip">
                  <ThemeImg :src="argument.icone" alt="" width="36" height="36" class="block size-full" loading="lazy" decoding="async" />
                </span>
                <h3 class="m-0 min-w-0 text-[13px] leading-16 font-bold tracking-[-0.5px] whitespace-nowrap text-ink-040c3d">
                  {{ argument.titre }}
                </h3>
              </div>
              <p class="m-0 text-[14px] leading-[19.5px] font-normal text-ink-000000">{{ argument.description }}</p>
            </article>
          </div>
          <div v-else-if="destination.description" class="rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff p-24">
            <RichText :content="destination.description" size="sm" class="block" />
          </div>
        </div>

        <div
          class="flex min-h-108 min-w-0 w-full items-center rounded-[9px] border border-line-d1d5db bg-paint-ffffff px-21 py-18"
          :aria-label="$t('trust.label')"
        >
          <div class="flex min-w-0 w-full items-center">
            <template v-for="(item, index) in reassurance" :key="item.labelKey">
              <div
                v-if="index > 0"
                class="h-49 w-px shrink-0 bg-paint-d1d5db"
                aria-hidden="true"
              />
              <div class="flex min-w-0 flex-1 items-center justify-center gap-12">
                <ThemeImg
                  v-if="item.image"
                  :src="item.image"
                  alt=""
                  width="40"
                  height="40"
                  class="block size-40 shrink-0"
                  loading="lazy"
                  decoding="async" />
                <span
                  v-else
                  class="flex size-40 shrink-0 items-center justify-center"
                  :class="item.circled ? 'rounded-full bg-paint-def5e3' : ''"
                >
                  <QIcon :name="item.icon" :size="item.circled ? 24 : 40" />
                </span>
                <p class="m-0 text-[14px] leading-[18px] font-semibold text-ink-040c3d">
                  {{ item.label }}
                </p>
              </div>
            </template>
          </div>
        </div>
      </div>

      <div class="flex desktop-rail flex-col justify-between gap-25">
        <aside v-if="logosEcoles.length > 0" class="flex flex-1 flex-col gap-32 rounded-[9px] border border-line-d1d5db bg-paint-ffffff px-16 pt-21 pb-16 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <h2 class="m-0 text-center text-[20px] leading-[25.5px] font-semibold tracking-[-0.442px] text-ink-040c3d">
            {{ textes.schoolsTitle ?? $t('desktop.destinationPays.schoolsTitle', { pays: destination.title }) }}
          </h2>
          <div class="grid grid-cols-4 gap-12">
            <div
              v-for="ecole in logosEcoles"
              :key="ecole.id"
              class="flex h-95 items-center justify-center rounded-[12px] border border-line-d1d5db bg-paint-ffffff p-5"
              :title="ecole.title"
            >
              <ThemeImg v-if="ecole.logo" :src="ecole.logo" :alt="ecole.title" class="max-h-56 max-w-full object-contain" loading="lazy" decoding="async" />
              <span v-else class="text-center text-[11px] leading-14 font-semibold text-ink-040c3d">{{ ecole.title }}</span>
            </div>
          </div>
        </aside>

        <div class="relative flex min-h-108 items-center justify-between overflow-hidden rounded-[9px] bg-paint-192339 px-16 py-18 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]">
          <div class="pointer-events-none absolute top-0 right-0 size-160 rounded-full bg-white/5 blur-[20px]" aria-hidden="true" />
          <div class="flex min-w-0 flex-1 items-center gap-10">
            <span class="size-40 shrink-0 overflow-clip">
              <ThemeImg :src="`${DESTINATION_ASSET}/cta-icon.png`" alt="" width="40" height="40" class="block size-full" loading="lazy" decoding="async" />
            </span>
            <div class="flex min-w-0 flex-col gap-4">
              <p class="m-0 text-[14px] leading-18 font-normal tracking-[-0.24px] text-white">
                {{ textes.bannerTitle ?? $t('desktop.destinationPays.ctaTitle') }}
              </p>
              <p class="m-0 text-[13px] leading-16 font-normal tracking-[-0.078px] text-ink-9ca3af">
                {{ textes.bannerText ?? $t('desktop.destinationPays.ctaDesc') }}
              </p>
            </div>
          </div>
          <NuxtLink
            :to="lienEcolesCta"
            class="inline-flex shrink-0 items-center gap-8 rounded-[12px] bg-paint-ff1b40 px-16 py-10 text-[14px] leading-20 font-semibold tracking-[-0.154px] text-white no-underline"
          >
            {{ textes.bannerButton ?? $t('desktop.destinationPays.ctaButton') }}
            <span class="size-16 shrink-0 overflow-clip">
              <ThemeImg :src="`${DESTINATION_ASSET}/cta-pin.svg`" alt="" width="16" height="16" class="block size-full" loading="lazy" decoding="async" />
            </span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
