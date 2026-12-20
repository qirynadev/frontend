<script setup lang="ts">
import { useThemeStore } from '~/core/stores'

/**
 * `useLocaleHead` pose `lang` (et les alternates) selon la locale de la route.
 * Sans lui, une page `/en/**` resterait annoncée en français aux lecteurs
 * d'écran et aux moteurs de recherche.
 *
 * Le reste des métadonnées SEO par page viendra au Lot 6.
 *
 * Le slug de la page dans chaque langue est posé AVANT, et attendu : les
 * alternates sont calculés ici une fois pour toutes au rendu serveur, et
 * sans cette carte ils reprennent le slug de la langue courante pour les
 * deux (`/destinations/china` annoncé comme sa propre version française).
 * Côté client ce composable les corrige après coup, mais un robot ne lit
 * que le premier HTML - d'où l'attente ici plutôt que plus bas.
 */
await useTranslatedRouteParams()
const localeHead = useLocaleHead()

/**
 * `data-theme` sur `<html>` — posé ici (pas dans un plugin séparé) pour que
 * le rendu serveur le connaisse déjà via le cookie (`theme.store.ts`) : la
 * première peinture est donc déjà dans le bon thème, sans flash au clair
 * après hydratation. Absent (`undefined`) pour « système » : la media query
 * de `main.css` décide seule dans ce cas.
 */
const theme = useThemeStore()

useHead(() => ({
  htmlAttrs: { ...localeHead.value.htmlAttrs, 'data-theme': theme.htmlAttr },
  link: localeHead.value.link,
  meta: localeHead.value.meta,
}))

/**
 * Même attribut, posé avant la première peinture. Les pages mises en cache
 * (`routeRules.swr` : destinations, orientation, logement, langues) sont
 * rendues sans les cookies du visiteur : sans ce script, un choix explicite
 * n'y prendrait effet qu'après l'hydratation, avec un flash.
 */
useHead({
  script: [{
    key: 'theme-init',
    innerHTML: `try{var t=(document.cookie.match(/(?:^|; )qiryna_theme=([^;]+)/)||[])[1],h=document.documentElement;t==='sombre'?h.setAttribute('data-theme','dark'):t==='clair'?h.setAttribute('data-theme','light'):h.removeAttribute('data-theme')}catch(e){}`,
    tagPriority: 'critical',
  }],
})

/**
 * Logo clair et favicon administrés (directives-backend §25), résolus avant
 * le rendu : `AppLogo` relit la même clé, le serveur et le navigateur
 * affichent donc le même logo. Sans favicon administré, les trois icônes
 * statiques de `nuxt.config.ts` restent en place ; sinon, elles sont
 * remplacées par clé — l'icône Apple, qui exige un PNG 180×180, reste statique.
 */
const { data: branding } = await useBranding()

/**
 * Préconnexion vers le back-office qui héberge les médias (logos, photos
 * d'école, bannières) : la négociation TLS se fait pendant le chargement de
 * la page au lieu de retarder la première image.
 *
 * Calculée à l'exécution, depuis l'API que le serveur interroge vraiment
 * (`NUXT_API_BASE_URL`) : dans `nuxt.config.ts`, elle était figée au build,
 * et danube préconnectait la recette au lieu d'`admin.qiryna.com`.
 * `useState` transmet la valeur au navigateur, qui n'a pas accès à
 * `apiBaseUrl` (clé privée) : même balise au rendu et à l'hydratation.
 */
const mediaOrigin = useState('media-origin', () =>
  import.meta.server ? new URL(useRuntimeConfig().apiBaseUrl).origin : '',
)

useHead(() => (mediaOrigin.value
  ? { link: [{ key: 'media-preconnect', rel: 'preconnect', href: mediaOrigin.value }] }
  : {}))

useHead(() => {
  const favicon = branding.value.favicon
  if (!favicon) return {}
  const type = iconMimeType(favicon)
  return {
    link: ['favicon', 'favicon-32', 'favicon-16'].map((key) => ({ key, rel: 'icon', type, href: favicon })),
  }
})
</script>

<template>
  <QIconSprite />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <CookieConsentBanner />
  <CheckoutTermsDialog />
  <NewsletterNotice />
</template>
