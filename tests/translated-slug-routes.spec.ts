import { describe, expect, it } from 'vitest'
import { findTranslatedSlugRoute, translatedTarget } from '../app/config/translated-slug-routes'

/**
 * Le découpage d'adresse qui décide s'il y a un slug traduisible, et où.
 *
 * Il sert des deux côtés - `server/middleware/slug-locale.ts` pour la
 * redirection 301, `app/composables/useLocaleSwitch.ts` pour le changement de
 * langue - donc une erreur ici casse les deux à la fois : soit un 404 revient
 * sur `/en/destinations/chine`, soit une adresse sans slug se met à recharger
 * la page entière au changement de langue.
 */
describe('findTranslatedSlugRoute', () => {
  it('reconnaît le slug d\'une destination, en français comme en anglais', () => {
    expect(findTranslatedSlugRoute('/destinations/chine')).toMatchObject({
      locale: 'fr',
      kind: 'destination',
      slug: 'chine',
      index: 1,
    })
    expect(findTranslatedSlugRoute('/en/destinations/china')).toMatchObject({
      locale: 'en',
      kind: 'destination',
      slug: 'china',
      index: 1,
    })
  })

  it('garde le slug en position 1 quelle que soit la profondeur', () => {
    const route = findTranslatedSlugRoute('/en/destinations/chine/ecoles/tongji-university')
    expect(route?.segments).toEqual(['destinations', 'chine', 'ecoles', 'tongji-university'])
    expect(route?.segments[route.index]).toBe('chine')
  })

  it('couvre les quatre familles d\'adresses concernées', () => {
    expect(findTranslatedSlugRoute('/langues/anglais/objectifs')?.kind).toBe('course')
    expect(findTranslatedSlugRoute('/offres/ingenierie')?.kind).toBe('offer')
    expect(findTranslatedSlugRoute('/logement/chine/decouverte')?.kind).toBe('offer')
    expect(findTranslatedSlugRoute('/destinations/chine')?.kind).toBe('destination')
  })

  it('ignore ce qui n\'a pas de slug traduisible', () => {
    // Listes : pas de second segment.
    expect(findTranslatedSlugRoute('/destinations')).toBeNull()
    expect(findTranslatedSlugRoute('/en/langues')).toBeNull()
    // Familles hors périmètre.
    expect(findTranslatedSlugRoute('/mon-projet/admission')).toBeNull()
    expect(findTranslatedSlugRoute('/pages/cgu')).toBeNull()
    expect(findTranslatedSlugRoute('/')).toBeNull()
  })

  it('laisse passer le BFF, les ressources de build et les fichiers statiques', () => {
    expect(findTranslatedSlugRoute('/api/bff/destinations/chine')).toBeNull()
    expect(findTranslatedSlugRoute('/_nuxt/entry.js')).toBeNull()
    expect(findTranslatedSlugRoute('/_ipx/w_200/img.webp')).toBeNull()
    expect(findTranslatedSlugRoute('/destinations/chine/_payload.json')).toBeNull()
    expect(findTranslatedSlugRoute('/robots.txt')).toBeNull()
  })

  it('ne prend « en » pour un préfixe de langue que s\'il est en tête', () => {
    // Une destination qui s'appellerait « en » reste un slug, pas une langue.
    expect(findTranslatedSlugRoute('/destinations/en')).toMatchObject({
      locale: 'fr',
      slug: 'en',
    })
  })
})

/**
 * La reconstruction de l'adresse de redirection. Deux pièges s'y cachent : le
 * préfixe de langue, absent en français (langue par défaut) et obligatoire en
 * anglais, et le reste de la requête, que l'utilisateur perd s'il saute - la
 * pagination d'une liste d'écoles filtrée, par exemple.
 */
describe('translatedTarget', () => {
  const chine = findTranslatedSlugRoute('/en/destinations/chine/ecoles')!
  const france = findTranslatedSlugRoute('/destinations/china/ecoles')!

  it('ne redirige pas quand il n\'y a rien à traduire', () => {
    expect(translatedTarget(chine, 'domaine=engineering', null, null)).toBeNull()
  })

  it('remplace le slug en gardant le préfixe de langue', () => {
    expect(translatedTarget(chine, '', 'china', null)).toBe('/en/destinations/china/ecoles')
    expect(translatedTarget(france, '', 'chine', null)).toBe('/destinations/chine/ecoles')
  })

  it('traduit le filtre de domaine sans toucher au reste de la requête', () => {
    expect(translatedTarget(chine, 'domaine=ingenierie&page=2', null, 'engineering'))
      .toBe('/en/destinations/chine/ecoles?domaine=engineering&page=2')
  })

  it('corrige le chemin et le filtre d\'un seul coup', () => {
    expect(translatedTarget(chine, 'domaine=ingenierie', 'china', 'engineering'))
      .toBe('/en/destinations/china/ecoles?domaine=engineering')
  })
})
