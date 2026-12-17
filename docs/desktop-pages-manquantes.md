# Pages mobile sans adaptation desktop

Relevé du **16 décembre 2026**, d’après `app/pages/` et `app/desktop-pages/`.

Version lisible pour le propriétaire du projet (titres + URL, parcours) : [`desktop-manquants-proprietaire.md`](./desktop-manquants-proprietaire.md).

**Desktop adapté** = un écran dédié 1728 (`desktop-pages/*.vue`, branché en `hidden shell:block`).  
**Non adapté** = le layout mobile s’affiche dans le shell desktop (nav + footer), sans maquette 1728.

Hors périmètre : `/dev/*`, `/compte` (redirect vers `/reglages`).

---

## Synthèse

| | Nombre |
|---|---|
| Routes produit mobile | 40 |
| Avec un vrai écran desktop | 29 (dont 5 fiches pays) + Messages, mes cours, professeurs |
| **Encore non adaptées** | **~10 routes** (suivi Mon projet restant, FAQ, fiches pays hors 5) |
| Partiel (desktop seulement pour certains cas) | destinations hors 5 pays · `/offres` hors offre domaine |

Le trou principal n’est plus l’accueil, l’auth, le logement, les réglages, Messages, ni mes cours / professeurs : ce sont **le suivi Mon projet restant** (orientation, logement, créneau, certification, visio) et **la FAQ**.

---

## Déjà adaptés (rappel)

| Parcours | Routes desktop |
|---|---|
| Accueil / auth | `/` · `/connexion` · `/inscription` · `/mot-de-passe` |
| Destinations (5 pays) | `/destinations/france` · `/chine` · `/canada` · `/angleterre` (`royaume-uni`) · `/etats-unis` (`usa`) |
| Écoles | `/destinations/[slug]/ecoles` · `/destinations/[slug]/ecoles/[school]` |
| Langues (landing) | `/langues` · variante temporaire `/langues?langue=francais` |
| Orientation (entrée) | `/orientation` |
| Logement | `/logement` · `/logement/[slug]` · `/logement/[slug]/decouverte` |
| Offre domaine / MBA | `/offres/[slug]` si `kind === 'domain'` |
| Succès paiement | `/paiement-reussi` · `/langues/.../paiement-reussi` · `/orientation/paiement-reussi` · `/logement/paiement-reussi` |
| Mon projet | `/mon-projet` · `/mon-projet/admission` · `/mon-projet/langues` (hub + vide) · `/mon-projet/langues/…/professeur` (grille + vide) |
| Messages | `/messages` |
| Réglages + légal | `/reglages` et sous-pages · `/pages/cookies` · `/pages/privacy` · `/pages/cgu` |

---

## 1. Destinations / écoles

| Route | Desktop aujourd’hui | Besoin |
|---|---|---|
| `/destinations` | Layout mobile (grille 3 col.) dans le shell | **Pas à concevoir** : sur desktop les pays s’ouvrent depuis la navbar |
| `/destinations/[slug]` hors FR / CN / CA / UK / US | Layout mobile de la fiche pays | Même composition que Chine / France, ou au moins le chrome boxed |

Les listes d’écoles et fiches école **ont** un desktop, y compris pour un pays sans fiche 1728 (on y arrive via l’URL ou le CTA mobile).

---

## 2. Langues

Tunnel mobile :

```
/langues  →  /langues/{slug}/objectifs  →  /offres/{slug}  →  paiement  →  /mon-projet
```

| Route | Desktop aujourd’hui |
|---|---|
| `/langues` | **Adapté** (landing + formules). `/langues?langue=francais` = variante temporaire style Chine |
| `/langues/[slug]/objectifs` | **Pas à concevoir** — niveaux / objectifs déjà sur la landing FR |
| `/offres/[slug]` (cours de langue) | **Pas à concevoir** — formules déjà sur `/langues?langue=francais`. La route `/offres/{langue}` reste un vestige téléphone |
| `/langues/[slug]/paiement-reussi` | Adapté (`desktop-pages/paiement-reussi.vue`) |

À porter en priorité : **objectifs**, puis un vrai `/offres` langues 1728 si on sort du checkout direct depuis la landing.

---

## 3. Orientation

Tunnel mobile :

```
/orientation  →  /orientation/formules?path=moi|enfant  →  paiement  →  /mon-projet
```

| Route | Desktop aujourd’hui |
|---|---|
| `/orientation` | **Adapté** (profilage) |
| `/orientation/formules` | **Pas à concevoir** — formules déjà sur `/orientation` desktop |
| `/orientation/paiement-reussi` | Adapté |

Sans `/orientation/formules` desktop : le CTA ordinateur paie depuis `/orientation`. La route téléphone reste un vestige.

---

## 4. Logement

Tunnel mobile **adapté** de bout en bout (`desktop-pages/logement.vue` + succès paiement). Rien à lister ici.

---

## 5. Mon projet (le trou le plus large)

Le hub, l’admission, **mes cours** et **le choix du professeur** sont desktop. **Deux cartes du hub** (logement, orientation) et la suite langues (créneau, certification, visio) restent téléphone.

```mermaid
flowchart TD
  Hub["/mon-projet — desktop"]
  Hub --> Admission["/mon-projet/admission — desktop"]
  Hub --> Orientation["/mon-projet/orientation — mobile"]
  Hub --> Logement["/mon-projet/logement — mobile"]
  Hub --> Langues["/mon-projet/langues — desktop"]
  Langues --> Certif["/mon-projet/langues/certification"]
  Langues --> Prof["/mon-projet/langues/{id}/professeur — desktop"]
  Prof --> Creneau["/mon-projet/langues/{id}/planifier"]
  Langues --> Visio["/mon-projet/langues/visio/{id}"]
  Apercu["/mon-projet/apercu — mobile, hors cartes"]
```

| Route | Rôle mobile | Desktop |
|---|---|---|
| `/mon-projet` | Hub 4 cartes | **Adapté** |
| `/mon-projet/admission` | Suivi école + documents | **Adapté** |
| `/mon-projet/orientation` | Bilan, jalons, PDF test | **Non adapté** |
| `/mon-projet/logement` | Chronologie + formule achetée | **Non adapté** |
| `/mon-projet/langues` | Cours planifiés / à planifier, test de niveau | **Adapté** (boxed + vide « Aucun cours ») |
| `/mon-projet/langues/certification` | Étape certification | **Non adapté** |
| `/mon-projet/langues/[courseId]/professeur` | Choix du professeur | **Adapté** (grille + vide « Aucun professeur ») |
| `/mon-projet/langues/[courseId]/planifier` | Créneau | **Non adapté** |
| `/mon-projet/langues/visio/[planningId]` | Appel Zoom | **Non adapté** (plein écran mobile, toujours sombre) |
| `/mon-projet/apercu` | Aperçu illustratif maquette, **pas** le hub réel | **Non adapté** — non lié depuis les cartes du hub |

Les 4 cartes cliquables du hub (`useProjetData`) :

| Carte | Destination |
|---|---|
| Intégrer une école | `/mon-projet/admission` (desktop) |
| Trouver un logement | `/mon-projet/logement` (**mobile**) |
| Apprendre une langue | `/mon-projet/langues` (desktop) |
| Orientation | `/mon-projet/orientation` (**mobile**) |

Après un achat, le CTA succès envoie sur `/mon-projet` (desktop). École et langues restent en large ; orientation et logement retombent sur le téléphone.

Figma desktop encore utile : fiche coach `617:662` (la grille professeurs `601:2406` est branchée).

---

## 6. Messages, CMS

| Route | Desktop |
|---|---|
| `/messages` | **Adapté** — split liste / fil boxed |
| `/pages/[slug]` (FAQ et pages CMS hors cookies / privacy / cgu) | **Non adapté** — `RichText` + topbar mobile |

---

## 7. Liste opérationnelle (à intégrer)

1. **Mon projet — restant** : créneau · certification · visio · `/mon-projet/orientation` · `/mon-projet/logement` (y compris leurs états vides)
2. **CMS générique** : `/pages/[slug]` (FAQ)
3. **Fiches pays hors FR / CN / CA / UK / US**
4. **Aperçu illustratif** : `/mon-projet/apercu` (basse priorité)

**Pas à concevoir** : `/destinations`, `/langues/…/objectifs`, `/offres/{langue}`, `/orientation/formules`.

---

## 8. États vides (aucun contenu)

Quand l’API n’a rien à montrer, le desktop doit avoir **son** écran vide (boxed 1728), pas le `QEmptyState` téléphone dans le chrome.

| Route | Titre vide | Desktop vide |
|---|---|---|
| `/mon-projet/langues` | Aucun cours de langue | **Oui** — plateau 3 tickets + CTA formules |
| `/mon-projet/langues/…/professeur` | Aucun professeur disponible | **Oui** — 5 silhouettes + CTA conseiller |
| `/messages` | Sélectionnez une conversation | **Oui** — panneau droit boxed |
| `/mon-projet/orientation` | Aucune orientation en cours | **Non** — `QEmptyState` mobile |
| `/mon-projet/logement` | Aucun logement en cours | **Non** — `QEmptyState` mobile |
| `/mon-projet/langues/…/planifier` | Aucun créneau disponible | **Non** — `QEmptyState` mobile |
| `/mon-projet/admission` | Aucune admission en cours | Partiel — boxed mais `QEmptyState` |
| `/langues` (catalogue vide) | Aucune langue disponible | Partiel — `QEmptyState` dans la landing |
| `/logement` (catalogue vide) | Aucune destination logement | Partiel — `QEmptyState` dans le boxed |

Hors périmètre (pas de page desktop à dessiner) : vide `/destinations`, `/langues/…/objectifs`, `/orientation/formules`, `/offres/{langue}`.

Certification et visio : **tout** l’écran est encore téléphone, pas seulement le vide.

---

## Fichiers de référence

- Branchement desktop : `app/desktop-pages/README.md`
- Layout 1728 : `docs/desktop-layout.md`
- Mapping Figma (daté sept. 2026, compteurs périmés) : `docs/parite-mobile-desktop.md`
