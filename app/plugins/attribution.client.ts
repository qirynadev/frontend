import { captureAttribution } from '~/composables/useAttribution'

/**
 * Origine de la visite (2026-12-01) : lue une fois, sur la page d'arrivée, avant
 * que la navigation interne ne fasse disparaître les paramètres de l'adresse.
 */
export default defineNuxtPlugin(() => {
  const route = useRoute()
  captureAttribution(route.query as Record<string, unknown>, route.path)
})
