/**
 * Illustrations livrées avec le site qui ont une version pour fond sombre.
 *
 * Sans entrée ici, l'image claire sert dans les deux thèmes. Une image
 * téléversée dans le back-office (« Images du site ») l'emporte toujours :
 * voir `app/utils/theme-image.ts`.
 */
export const DARK_IMAGES: Readonly<Record<string, string>> = {
  '/img/hero-inscription.webp': '/img/hero-inscription-dark.webp',
  '/img/hero-mot-de-passe.webp': '/img/hero-mot-de-passe-dark.webp',
  '/img/hero-mon-projet.webp': '/img/hero-mon-projet-dark.webp',
  '/img/hero-mon-projet-accompagnements.webp': '/img/hero-mon-projet-accompagnements-dark.webp',
  '/img/hero-paiement.webp': '/img/hero-paiement-dark.webp',
  '/img/msg-hero.webp': '/img/msg-hero-dark.webp',
  '/img/mpo-advisor.png': '/img/mpo-advisor-dark.png',
  '/img/mpo-profile-ready.png': '/img/mpo-profile-ready-dark.png',
  '/img/mpo-test-clipboard.png': '/img/mpo-test-clipboard-dark.png',
}
