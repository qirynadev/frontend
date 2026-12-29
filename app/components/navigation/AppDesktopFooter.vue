<script setup lang="ts">
/**
 * Footer desktop ← chrome legacy (`Footer.vue`) : courbe, carrousel partenaires,
 * colonnes mentions / contact / newsletter, stores et réseaux.
 * Pas de `lg:` / `flex-wrap` : le zoom 1728 du shell conserve la composition.
 */
import type { Branding } from '~/core/contracts'
import { ApiError } from '~/core/http/errors'
import { newsletterRepo } from '~/core/repositories'
import { useCatalogStore } from '~/core/stores'
import { useBotGuard } from '~/composables/useBotGuard'

const ASSET = '/img/desktop/legacy'
// Logo à texte clair, fait pour le fond sombre du bandeau (2026-12-21).
const LOGO_LOCAL = '/img/desktop/logo-nav-dark.png'
const VISIBLE = 6
const localePath = useLocalePath()
const catalog = useCatalogStore()

if (!catalog.isReady) await catalog.load()

/**
 * Le pied de page est sombre : on y sert le logo administré pour fond sombre
 * (`site.logo_dark`, réglages du back-office), pas le logo foncé par défaut
 * qui s'y perdait (2026-09-20). Sans logo téléversé, ou s'il ne charge pas,
 * retour au fichier local.
 */
const { data: branding } = useNuxtData<Branding>('branding')
const logoDarkEnEchec = ref(false)
const logoFooter = computed(() =>
  (logoDarkEnEchec.value ? null : branding.value?.logoDark) || LOGO_LOCAL)

const { t, locale } = useI18n()
// Anti-robots invisible (champ piège + délai minimum), voir `useBotGuard`.
const botGuard = useBotGuard()
const email = ref('')
const newsletterState = ref<'idle' | 'sending' | 'sent'>('idle')
const newsletterError = ref('')
const carouselIndex = ref(0)
const paused = ref(false)

const partners = computed(() =>
  catalog.partners.filter(partner => partner.logo),
)

const maxIndex = computed(() => Math.max(0, partners.value.length - VISIBLE))
const showCarousel = computed(() => partners.value.length > 0)
const showArrows = computed(() => partners.value.length > VISIBLE)
const slidePercent = computed(() => 100 / VISIBLE)

function go(direction: 1 | -1) {
  if (!showArrows.value) return
  const next = carouselIndex.value + direction
  if (next < 0) carouselIndex.value = maxIndex.value
  else if (next > maxIndex.value) carouselIndex.value = 0
  else carouselIndex.value = next
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => {
    if (!paused.value) go(1)
  }, 4000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

watch(partners, () => {
  carouselIndex.value = 0
})

const pages = computed(() => catalog.pages)
const settings = computed(() => catalog.settings)

function socialIcon(name: string): string | null {
  const file = name === 'twitter' ? 'x' : name
  const known = ['facebook', 'instagram', 'linkedin', 'tiktok', 'youtube', 'x']
  if (!known.includes(file)) return null
  return `${ASSET}/social/${file}-outline.svg`
}

/**
 * Double opt-in : le back-office enregistre l'adresse et envoie un e-mail de
 * confirmation (`server/api/bff/newsletter.post.ts`). Un refus 422 (adresse
 * invalide, déjà inscrite) arrive avec un message déjà traduit, affiché tel
 * quel ; toute autre erreur reçoit un message générique.
 */
async function onNewsletterSubmit() {
  const value = email.value.trim()
  if (value === '' || newsletterState.value === 'sending') return
  newsletterState.value = 'sending'
  newsletterError.value = ''
  try {
    await newsletterRepo.subscribe(value, locale.value, botGuard.fields())
    newsletterState.value = 'sent'
    email.value = ''
  }
  catch (error) {
    newsletterState.value = 'idle'
    // 422 (adresse invalide, déjà inscrite) et 429 (confirmation déjà envoyée,
    // trop de tentatives) arrivent avec un message traduit, affiché tel quel.
    newsletterError.value = error instanceof ApiError && (error.kind === 'validation' || error.kind === 'rateLimited')
      ? error.message
      : t('desktop.footer.newsletterError')
  }
}
</script>

<template>
  <footer class="w-full">
    <ThemeImg
      :src="`${ASSET}/courbe-footer.png`"
      alt=""
      width="1360"
      height="89"
      loading="lazy"
      decoding="async"
      class="block h-auto w-full" />

    <div class="bg-paint-273c66">
      <div class="mx-auto max-w-[1100px] px-16 pb-32">
        <!-- Carrousel partenaires -->
        <div
          v-if="showCarousel"
          class="relative z-0 top-[-100px] rounded-md bg-paint-ffffff px-56 pt-50 pb-30 shadow-[1px_1px_12px_#5555553b]"
          @mouseenter="paused = true"
          @mouseleave="paused = false"
        >
          <div class="overflow-hidden">
            <div
              class="flex transition-transform duration-500 ease-out"
              :style="{ transform: `translateX(-${carouselIndex * slidePercent}%)` }"
            >
              <div
                v-for="partner in partners"
                :key="partner.id"
                class="flex h-87 shrink-0 items-center justify-center px-6"
                :style="{ width: `${slidePercent}%` }"
              >
                <a
                  v-if="partner.url"
                  :href="partner.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex h-full items-center justify-center"
                >
                  <ThemeImg :src="partner.logo!" :alt="partner.name" class="max-h-87 max-w-full object-contain" />
                </a>
                <ThemeImg
                  v-else
                  :src="partner.logo!"
                  :alt="partner.name"
                  class="max-h-87 max-w-full object-contain" />
              </div>
            </div>
          </div>
          <button
            v-if="showArrows"
            type="button"
            class="absolute top-1/2 left-12 flex size-36 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line-e5e7eb bg-paint-ffffff p-0 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            :aria-label="$t('ds.pager.previous')"
            @click="go(-1)"
          >
            <span class="size-20 overflow-clip">
              <ThemeImg src="/img/desktop/domaines/nav-prev.svg" alt="" width="20" height="20" class="block size-full" />
            </span>
          </button>
          <button
            v-if="showArrows"
            type="button"
            class="absolute top-1/2 right-12 flex size-36 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line-e5e7eb bg-paint-ffffff p-0 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
            :aria-label="$t('ds.pager.next')"
            @click="go(1)"
          >
            <span class="size-20 overflow-clip">
              <ThemeImg src="/img/desktop/domaines/nav-next.svg" alt="" width="20" height="20" class="block size-full" />
            </span>
          </button>
        </div>

        <!-- couleurs-fixes : bandeau bleu marine, identique dans les deux thèmes -->
        <div :class="showCarousel ? 'mt-[-45px]' : 'pt-48'">
          <div class="relative flex items-start justify-between px-4">
            <div class="w-1/4 shrink-0">
              <NuxtLink :to="localePath('/')" class="inline-flex items-start no-underline" :aria-label="$t('nav.home')">
                <img
                  :src="logoFooter"
                  alt="Qiryna"
                  width="174"
                  height="65"
                  loading="lazy"
                  decoding="async"
                  class="mt-15 h-65 w-174 object-contain object-left"
                  @error="logoDarkEnEchec = true"
                >
              </NuxtLink>
            </div>

            <div class="mt-[-10px] w-1/4 shrink-0">
              <h3 class="my-10 text-[20px] font-medium text-white">{{ $t('desktop.footer.mention') }}</h3>
              <ul class="m-0 flex list-none flex-col p-0">
                <li v-for="page in pages" :key="page.id" class="mt-15">
                  <NuxtLink
                    :to="localePath(`/pages/${page.slug}`)"
                    class="text-[15px] uppercase text-white no-underline"
                  >
                    {{ page.title }}
                  </NuxtLink>
                </li>
                <template v-if="pages.length === 0">
                  <li class="mt-15">
                    <NuxtLink :to="localePath('/reglages/mentions')" class="text-[15px] uppercase text-white no-underline">
                      {{ $t('desktop.footer.legalNotice') }}
                    </NuxtLink>
                  </li>
                  <li class="mt-15">
                    <NuxtLink :to="localePath('/reglages/mentions')" class="text-[15px] uppercase text-white no-underline">
                      {{ $t('desktop.footer.privacy') }}
                    </NuxtLink>
                  </li>
                </template>
                <!-- Obligation légale : accès direct depuis toutes les pages. -->
                <li class="mt-15">
                  <NuxtLink :to="localePath('/retractation')" class="text-[15px] uppercase text-white no-underline">
                    {{ $t('settingsLegal.withdrawalTitle') }}
                  </NuxtLink>
                </li>
              </ul>
            </div>

            <div class="mt-[-10px] w-1/4 shrink-0">
              <h3 class="my-10 text-[20px] font-medium text-white">{{ $t('desktop.footer.contactUs') }}</h3>
              <ul class="m-0 flex list-none flex-col gap-12 p-0">
                <li v-if="settings?.email">
                  <a
                    :href="`mailto:${settings.email}`"
                    class="flex items-center gap-8 text-[15px] text-white no-underline"
                  >
                    <span class="flex size-32 shrink-0 items-center justify-center overflow-clip rounded-full bg-white">
                      <img src="/img/icons/reglages-profil/ic-rp-email-tile.svg" alt="" width="32" height="32" class="block size-32">
                    </span>
                    {{ settings.email }}
                  </a>
                </li>
                <li v-if="settings?.phone">
                  <a
                    :href="`tel:${settings.phone}`"
                    class="flex items-center gap-8 text-[15px] text-white no-underline"
                  >
                    <span class="flex size-32 shrink-0 items-center justify-center overflow-clip rounded-full bg-white">
                      <img src="/img/icons/reglages-profil/ic-rp-phone-tile.svg" alt="" width="32" height="32" class="block size-32">
                    </span>
                    {{ settings.phone }}
                  </a>
                </li>
              </ul>
            </div>

            <div class="mt-[-10px] w-1/4 shrink-0 ps-10">
              <h3 class="my-10 text-[20px] font-medium text-white">{{ $t('desktop.footer.newsletter') }}</h3>
              <p v-if="newsletterState === 'sent'" class="mt-20 mr-10 text-[14px] text-white" role="status">
                {{ $t('desktop.footer.newsletterSent') }}
              </p>
              <form
                v-else
                class="mt-20 mr-10 flex items-center justify-between rounded-full bg-white py-2 pr-2 pl-5"
                :aria-busy="newsletterState === 'sending'"
                @submit.prevent="onNewsletterSubmit"
              >
                <BotTrap />
                <label class="sr-only" for="desktop-newsletter-email">{{ $t('desktop.footer.emailPlaceholderLegacy') }}</label>
                <input
                  id="desktop-newsletter-email"
                  v-model="email"
                  type="email"
                  required
                  autocomplete="email"
                  :aria-invalid="newsletterError !== ''"
                  :aria-describedby="newsletterError !== '' ? 'desktop-newsletter-error' : undefined"
                  :placeholder="$t('desktop.footer.emailPlaceholderLegacy')"
                  class="min-w-0 flex-1 border-0 bg-transparent py-8 pl-10 text-[13px] text-[#273c66] outline-none placeholder:text-[#757575]"
                >
                <button
                  type="submit"
                  :disabled="newsletterState === 'sending'"
                  class="flex size-38 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[#ff3942] p-0 transition-colors hover:bg-[#273c66] disabled:cursor-wait disabled:opacity-60"
                  :aria-label="$t('desktop.footer.subscribe')"
                >
                  <NuxtImg :src="`${ASSET}/mail.png`" alt="" width="20" height="20" format="webp" loading="lazy" decoding="async" class="size-20 object-contain" />
                </button>
              </form>
              <p v-if="newsletterError" id="desktop-newsletter-error" class="mt-8 mr-10 text-[13px] text-[#ffb3b6]" role="alert">
                {{ newsletterError }}
              </p>
            </div>
          </div>

          <div class="relative mt-30 flex justify-between border-t border-[#c0c0c0] pt-20">
            <div class="w-1/2 shrink-0">
              <span class="text-[14px] text-white">{{ $t('desktop.footer.download') }}</span>
              <ul class="mt-10 mb-0 flex list-none gap-10 p-0">
                <li>
                  <img :src="`${ASSET}/app-store.svg`" alt="App Store" width="120" height="40" loading="lazy" decoding="async" class="h-40 w-auto">
                </li>
                <li>
                  <img :src="`${ASSET}/google-play.svg`" alt="Google Play" width="134" height="40" loading="lazy" decoding="async" class="h-40 w-134 object-contain">
                </li>
              </ul>
            </div>
            <div class="flex w-1/2 shrink-0 items-center justify-end pe-3">
              <ul class="mb-8 flex list-none items-center gap-12 p-0">
                <li class="me-12 text-[18px] text-white">{{ $t('desktop.footer.follow') }}</li>
                <li v-for="social in settings?.socials ?? []" :key="social.name">
                  <a
                    v-if="socialIcon(social.name)"
                    :href="social.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex size-32 items-center justify-center rounded-full border border-[#c9c9c9] bg-white"
                    :aria-label="social.name"
                  >
                    <img
                      :src="socialIcon(social.name)!"
                      alt=""
                      width="22"
                      height="22"
                      class="size-22 p-5"
                    >
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <!-- /couleurs-fixes -->
      </div>
    </div>
  </footer>
</template>
