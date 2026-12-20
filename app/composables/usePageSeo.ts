import type { SeoMeta } from '~/core/contracts'

/**
 * Métadonnées d'une page publique — LOT 6 (SEO).
 *
 * Gère automatiquement :
 * - `title`, `description`, `ogTitle`, `ogDescription`, `ogImage` (URL absolue pour WhatsApp/socials), `ogType`, `twitterCard`
 * - `canonical` (les `hreflang` sont posés une seule fois, par `useLocaleHead` dans `app.vue`)
 * - `robots` (`noindex, nofollow` si spécifié)
 */
export interface PageSeoInput {
  title: string
  description?: string
  image?: string | null
  /** `noindex` pour les écrans qui n'ont rien à faire dans un index. */
  noindex?: boolean
  /** Type Open Graph. `website` par défaut. */
  type?: 'website' | 'article'
}

export function usePageSeo(input: MaybeRefOrGetter<PageSeoInput>): void {
  const site = 'Qiryna'
  const requestUrl = useRequestURL()

  const absoluteImageUrl = computed(() => {
    const rawImage = toValue(input).image || '/img/logo.webp'
    if (rawImage.startsWith('http://') || rawImage.startsWith('https://')) {
      return rawImage
    }
    const cleanPath = rawImage.startsWith('/') ? rawImage : `/${rawImage}`
    return `${requestUrl.origin}${cleanPath}`
  })

  useSeoMeta({
    title: () => {
      const { title } = toValue(input)
      return title.includes(site) ? title : `${title} — ${site}`
    },
    description: () => toValue(input).description || undefined,
    ogTitle: () => {
      const { title } = toValue(input)
      return title.includes(site) ? title : `${title} — ${site}`
    },
    ogDescription: () => toValue(input).description || undefined,
    ogImage: () => absoluteImageUrl.value,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogType: () => toValue(input).type ?? 'website',
    ogSiteName: site,
    ogUrl: () => requestUrl.href,
    twitterCard: 'summary_large_image',
    twitterTitle: () => toValue(input).title,
    twitterDescription: () => toValue(input).description || undefined,
    twitterImage: () => absoluteImageUrl.value,
    robots: () => (toValue(input).noindex ? 'noindex, nofollow' : 'index, follow'),
  })

  /**
   * Canonique seulement.
   *
   * Les `hreflang` étaient posés ici AUSSI, en plus de ceux d'`useLocaleHead`
   * (`app.vue`) : cinq balises pour deux langues, dont celles-ci, toujours
   * fausses. `slugs` n'étant jamais renseigné par l'API, les deux pointaient
   * la canonique, c'est-à-dire la page courante - `/en/destinations/china`
   * s'annonçait comme sa propre version française. Retirés le 2026-12-20 :
   * `useLocaleHead` est désormais seul à les écrire, et les vise juste grâce
   * à `useTranslatedRouteParams()`.
   */
  useHead(() => {
    const links: Array<{ rel: 'canonical', href: string }> = []
    // Un écran `noindex` n'annonce pas de canonique : forme constante
    // (`{ link: [] }`) plutôt qu'un `{}` - sans quoi l'union de types que TS
    // en déduit ne satisfait plus `UseHeadInput`.
    if (toValue(input).noindex) return { link: links }

    links.push({ rel: 'canonical', href: requestUrl.href.split('?')[0] ?? requestUrl.href })
    return { link: links }
  })
}

/** Raccourci quand la donnée porte déjà un `SeoMeta`. */
export function useContractSeo(
  seo: MaybeRefOrGetter<SeoMeta | null | undefined>,
  fallbackTitle: string,
): void {
  usePageSeo(() => {
    const value = toValue(seo)
    return {
      title: value?.title || fallbackTitle,
      description: value?.description,
      image: value?.image,
    }
  })
}
