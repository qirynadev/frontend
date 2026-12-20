/**
 * Types transverses du domaine.
 *
 * Rappel : ces types décrivent ce que **l'application veut consommer**, pas ce
 * que l'API renvoie aujourd'hui. Les écarts sont absorbés par `core/adapters/`.
 */

/** Métadonnées SEO d'une page publique (cf. Lot 6). */
export interface SeoMeta {
  title: string
  description: string
  image: string | null
}

/** Pays normalisé. L'API renvoie tantôt `{ name }`, tantôt `{ id, name, iso_alpha_2 }`. */
export interface Country {
  /** Identifiant numérique back-office — `null` quand l'API ne le fournit pas. Sert à `GET /schools/{countryId}/{areaId}`. */
  id: string | null
  name: string
  /** ISO 3166-1 alpha-2 en majuscules, ou `null` si l'API ne l'a pas fourni. */
  code: string | null
  /**
   * Indicatif téléphonique international, sans `+` (`"33"`, `"225"`).
   *
   * `international_phone` côté API. Sert le sélecteur d'indicatif du
   * formulaire profil : le pays étant saisi juste avant le téléphone,
   * l'indicatif se déduit sans rien demander de plus à l'utilisateur.
   */
  phoneCode: string | null
  /**
   * Drapeau **SVG** servi par le back-office
   * (`/vendor/blade-flags/country-fr.svg`).
   *
   * Rempli par la couche serveur, qui seule connaît l'hôte de l'API. `null`
   * quand le code pays manque — la carte affiche alors un aplat neutre plutôt
   * qu'une image cassée.
   */
  flag: string | null
}

/** Prix normalisé. L'API renvoie `amount` en nombre et `payment_type` en chaîne. */
export interface Price {
  /** Montant en unité principale (euros), pas en centimes. */
  amount: number
  currency: 'EUR'
  /** `once` = paiement unique, `subscription` = abonnement. */
  mode: 'once' | 'subscription'
}

/** Élément de liste « ce qui est inclus » (formules, fiches). */
export interface FeatureItem {
  title: string
  /** HTML, potentiellement vide. */
  description: string
  icon: string | null
  included: boolean
}

/** Entrée de menu de navigation. */
export interface MenuEntry {
  id: string
  title: string
  slug: string
  badge: string | null
}

export interface MenuSection {
  /** Libellé de la section tel qu'administré côté back-office. */
  label: string
  entries: MenuEntry[]
}

export interface Menu {
  destinations: MenuSection
  courses: MenuSection
  living: MenuSection
  mba: MenuSection
  profiling: MenuSection
}

export interface SocialLink {
  /** Normalisé en minuscules : l'API mélange `facebook` et `Instagram`. */
  name: string
  url: string
}

export interface SiteSettings {
  name: string
  description: string
  email: string
  phone: string
  /** Numéro WhatsApp saisi dans les paramètres du site, `''` tant qu'il n'y en a pas. */
  whatsapp: string
  stripePublicKey: string | null
  analyticsId: string | null
  /** Pixel Meta (Clés & Intégrations du back-office), chargé seulement après l'accord marketing. */
  metaPixelId: string | null
  socials: SocialLink[]
  locales: Array<{ code: string; label: string }>
  /**
   * Logo sur fond clair, téléversé dans les réglages du back-office
   * (directives-backend §25). `null` tant que rien n'est téléversé : l'app
   * affiche alors `public/img/logo.webp`. Le logo sombre attend le thème
   * sombre de Kader et n'est pas encore lu.
   */
  logoLight: string | null
  /**
   * Logo administré pour fond sombre (`site.logo_dark`), lu depuis le
   * 2026-09-20 : le pied de page desktop est sombre, le logo foncé y
   * disparaissait. `null` : repli sur le fichier local.
   */
  logoDark: string | null
  /** Favicon administré (§25). `null` : les icônes statiques de `public/` restent. */
  favicon: string | null
  /** Images et pictos remplacés depuis le back-office (« Images du site »). */
  themeImages: Record<string, ThemeImageOverride>
}

/**
 * Remplacement d'une image du site, par thème. La clé est l'adresse que le
 * site emploie d'ordinaire : `/img/hero-inscription.webp`, ou l'URL du
 * back-office pour une image de contenu (diapositive, domaine…).
 */
export interface ThemeImageOverride {
  light: string | null
  dark: string | null
}

/**
 * Identité visuelle administrée, seule — ce qu'il faut à toutes les pages
 * avant leur rendu, sans charger le catalogue entier (menu, accueil…).
 */
export interface Branding {
  logoLight: string | null
  /** Variante pour fond sombre — pied de page desktop. */
  logoDark: string | null
  favicon: string | null
  /** Lu par `ThemeImg`, sur toutes les pages. */
  images: Record<string, ThemeImageOverride>
}

/**
 * Indices anti-robots joints aux formulaires publics (`useBotGuard`), vérifiés
 * par le serveur du site (`server/utils/bot-guard.ts`).
 */
export interface BotGuardFields {
  /** Champ piège : vide pour un humain. */
  _hp: string
  /** Millisecondes écoulées depuis l'affichage du formulaire. */
  _elapsed: number
  /** Jeton Cloudflare Turnstile, s'il est configuré (`server/utils/turnstile.ts`). */
  _turnstile?: string
}
