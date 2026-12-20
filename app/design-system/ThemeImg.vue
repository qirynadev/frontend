<script setup lang="ts">
/**
 * Image qui suit le thème clair ou sombre. S'emploie comme `<img>`.
 *
 * - `src` reste l'adresse habituelle (`/img/…` ou celle du back-office) : elle
 *   sert de clé pour trouver la version sombre (`resolveThemeImage`).
 * - Sans version sombre, une seule `<img>` est rendue, inchangée.
 * - Avec, les deux sont dans la page et le CSS n'en montre qu'une
 *   (`.q-theme-light` / `.q-theme-dark` de `main.css`). Le choix ne se fait pas
 *   en JavaScript : les pages mises en cache sont rendues sans connaître le
 *   thème du visiteur, et le thème « système » n'est connu que du navigateur.
 *   `loading="lazy"` évite de télécharger celle qui est masquée (sauf pictos).
 * - `optimize` passe par l'optimiseur (`NuxtImg`) ; d'office pour une image
 *   de remplacement, dont le poids n'est pas maîtrisé. Jamais pour un SVG.
 */
import type { Branding } from '~/core/contracts'
import { NuxtImg } from '#components'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ src: string, optimize?: boolean }>()

const attrs = useAttrs()
const { data: branding } = useNuxtData<Branding>('branding')

/** Image du back-office qui ne se charge pas : retour à celle du site. */
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })

/** Balise et réglages d'une version : fichier du site tel quel, ou image optimisée. */
function version(src: string) {
  const replaced = src !== props.src && /^https?:/.test(src)
  if (/\.svg(?:[?#]|$)/i.test(src) || !(props.optimize || replaced)) return { tag: 'img', src, options: {} }
  return { tag: NuxtImg, src, options: props.optimize ? {} : { format: 'webp', densities: 'x1 x2 x3' } }
}

const images = computed(() => {
  const { light, dark } = resolveThemeImage(props.src, failed.value ? {} : branding.value?.images)
  return { light: version(light), dark: dark ? version(dark) : null }
})

/** Un picto du site pèse 1 Ko : charger les deux évite de le voir arriver après la page. */
function loading(src: string) {
  return src.startsWith('/img/icons') ? attrs.loading as 'lazy' | 'eager' | undefined : 'lazy'
}

function onError(src: string) {
  if (src !== props.src) failed.value = true
}
</script>

<template>
  <component
    :is="images.light.tag"
    v-if="!images.dark"
    v-bind="{ ...images.light.options, ...$attrs }"
    :src="images.light.src"
    @error="onError(images.light.src)"
  />
  <template v-else>
    <component
      :is="images.light.tag"
      v-bind="{ ...images.light.options, ...$attrs, preload: undefined }"
      :src="images.light.src"
      :loading="loading(images.light.src)"
      class="q-theme-light"
      @error="onError(images.light.src)"
    />
    <component
      :is="images.dark.tag"
      v-bind="{ ...images.dark.options, ...$attrs, preload: undefined }"
      :src="images.dark.src"
      :loading="loading(images.dark.src)"
      class="q-theme-dark"
      @error="onError(images.dark.src)"
    />
  </template>
</template>
