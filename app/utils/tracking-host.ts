/**
 * Hôtes sans mesure (2026-12-11) : ni Google Analytics, ni pixel Meta, ni
 * consentement marketing transmis au back-office, donc pas d'API Conversions.
 *
 * danube.qiryna.com lit les réglages du back-office de production : sans cette
 * coupure, ses essais partiraient dans les mêmes propriétés GA4 et Meta que
 * qiryna.com. Liste réglable par `NUXT_PUBLIC_TRACKING_DISABLED_HOSTS`
 * (séparée par des virgules ; vide = mesure partout).
 */
export function trackingDisabledOn(host: string | null | undefined, list: string | null | undefined): boolean {
  const name = String(host ?? '').trim().toLowerCase().replace(/:\d+$/, '')
  if (name === '') return false
  return String(list ?? '')
    .split(',')
    .map(entry => entry.trim().toLowerCase())
    .some(entry => entry !== '' && entry === name)
}

/** Côté navigateur : la mesure est-elle coupée sur cet hôte ? */
export function trackingDisabledHere(): boolean {
  // `globalThis` plutôt que `window` : ce fichier est aussi lu par le serveur.
  const host = (globalThis as { location?: { hostname?: string } }).location?.hostname
  if (!host) return false
  return trackingDisabledOn(host, String(useRuntimeConfig().public.trackingDisabledHosts ?? ''))
}
