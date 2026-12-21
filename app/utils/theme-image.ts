import type { ThemeImageOverride } from '~/core/contracts'
import { DARK_ICONS } from '~/config/dark-icons'
import { DARK_IMAGES } from '~/config/dark-images'

/** Picto du site (`/img/icons/…`, `/img/desktop/…`) dont une version sombre a été générée. */
const ICON = /^\/img\/(icons|desktop)\/(.+)$/

/** Version sombre livrée avec le site, s'il y en a une. */
function bundledDark(src: string): string | null {
  const icon = ICON.exec(src)
  if (icon && DARK_ICONS.has(`${icon[1]}/${icon[2]}`)) return `/img/${icon[1]}-dark/${icon[2]}`
  return DARK_IMAGES[src] ?? null
}

/**
 * Les deux versions d'une image, d'après son adresse habituelle.
 *
 * Ordre pour le thème sombre : l'image sombre du back-office, sinon celle
 * livrée avec le site, sinon l'image claire (`dark: null`). Quand l'image
 * claire a été remplacée sans version sombre, celle du site n'est plus la
 * bonne (elle montre l'ancien dessin) : c'est la nouvelle claire qui sert.
 */
export function resolveThemeImage(
  src: string,
  overrides: Readonly<Record<string, ThemeImageOverride>> = {},
): { light: string, dark: string | null } {
  const override = overrides[src]
  const light = override?.light ?? src
  const dark = override?.dark ?? (override?.light ? null : bundledDark(src))
  return { light, dark: dark === light ? null : dark }
}
