# Ce qui manque encore sur ordinateur

Document à destination du propriétaire du projet.  
Relevé du **16 décembre 2026**.

Sur téléphone, le parcours est complet. Sur ordinateur, une partie des écrans a déjà une vraie maquette large (1728 px). **Les pages listées ici n’ont pas encore de conception desktop** : l’utilisateur voit encore la version téléphone, posée dans le cadre du site ordinateur (menu du haut + pied de page).

Ce qu’il faut concevoir : **un écran ordinateur par titre / URL ci-dessous**.

---

## En une phrase

Les grandes portes d’entrée sont prêtes (accueil, connexion, pays via la navbar, langues, orientation avec formules, logement, Mon projet, Messages, réglages).  
**Dès qu’on ouvre le suivi orientation / logement, ou le créneau / la visio après un cours, on retombe encore sur le mobile.**

---

## Déjà en version ordinateur

Pas besoin de concevoir ces écrans (ils existent) :

- Accueil, connexion, inscription, mot de passe oublié
- Étudier en **France, Chine, Canada, Angleterre, États-Unis**
- Liste des écoles et fiche d’une école
- Apprendre une langue (page d’accueil des langues, y compris la variante française temporaire)
- Orientation (page d’entrée « Le bon choix d’orientation change tout »)
- Logement, de la liste des pays jusqu’au paiement
- Paiement réussi (tous les services)
- **Mon projet** (vue d’ensemble) et **Admission école**
- Réglages, mentions, cookies, confidentialité, CGU

---

## Parcours 1 — Mon projet (le plus visible)

L’utilisateur arrive sur **Mon projet** (`/mon-projet`) : l’écran ordinateur existe.

Il clique ensuite sur une carte. **Deux cartes sur quatre ouvrent encore le mobile.**

| Carte cliquée | Titre de la page suivante | URL à concevoir |
|---|---|---|
| Intégrer une école | Admission école | `/mon-projet/admission` — **déjà en desktop** |
| Trouver un logement | Ma progression logement | `/mon-projet/logement` |
| Apprendre une langue | Mes cours de langues | `/mon-projet/langues` — **déjà en desktop** (y compris « Aucun cours ») |
| Orientation | Ma progression (orientation) | `/mon-projet/orientation` |

### Suite du parcours langues (depuis « Mes cours de langues »)

Une fois dans les cours, le mobile enchaîne encore plusieurs écrans, tous sans version ordinateur :

| Étape | Titre à l’écran | URL |
|---|---|---|
| 1. Suivi des cours | Mes cours de langues | `/mon-projet/langues` — **déjà desktop** |
| 2. Choix du professeur | Nos professeurs disponibles | `/mon-projet/langues/…/professeur` — **déjà desktop** |
| 3. Choix du créneau | Choisir un créneau | `/mon-projet/langues/…/planifier` |
| 4. Test final / certification | Mon projet — Test final langue | `/mon-projet/langues/certification` |
| 5. Cours en visio | Séance vidéo | `/mon-projet/langues/visio/…` |

En pratique : **on achète en desktop, on revient sur Mon projet en desktop, puis on suit le cours comme sur un téléphone.**

*(Il existe aussi une ancienne page d’aperçu illustratif, « Mon projet » `/mon-projet/apercu`. Elle n’est pas dans les cartes du hub. Priorité basse.)*

---

## Parcours 2 — Messages

**Déjà en ordinateur** (liste + fil, sans artboard Figma 1728).

| Titre | URL |
|---|---|
| Mes messages | `/messages` — **déjà desktop** |

---

## Parcours 3 — Orientation (achat)

L’entrée **et les formules** sont déjà sur `/orientation`. Pas de page `/orientation/formules` à concevoir sur ordinateur.

```
Le bon choix d'orientation change tout  →  Paiement réussi  →  Mon projet
         /orientation (formules sur la page)     (déjà desktop)     (déjà desktop)
```

## Parcours 4 — Langues (avant l’achat)

La vitrine des langues est en desktop. La landing Français (`/langues?langue=francais`) **porte déjà les niveaux et les formules** : pas d’écran « objectifs » ni « formules » à concevoir à part.

À valider : ce modèle, puis le dupliquer pour l’anglais, l’espagnol, l’allemand.

---

## Parcours 5 — Pages d’information (FAQ, etc.)

Cookies, confidentialité et CGU existent déjà en desktop.  
Les **autres pages du site** (FAQ, pages rédigées dans l’admin) n’ont pas de mise en page ordinateur.

| Titre | URL |
|---|---|
| Information (titre = celui de la page admin, ex. FAQ) | `/pages/faq` et toute URL `/pages/…` hors cookies / privacy / cgu |

---

## Récapitulatif — écrans à concevoir

À coller dans un brief design. Une ligne = un écran ordinateur manquant.

| # | Titre de la page | URL | Parcours |
|---|---|---|---|
| 1 | Choisir un créneau (y compris « Aucun créneau ») | `/mon-projet/langues/…/planifier` | Mon projet |
| 2 | Mon projet — Test final langue | `/mon-projet/langues/certification` | Mon projet |
| 3 | Séance vidéo | `/mon-projet/langues/visio/…` | Mon projet |
| 4 | Ma progression (orientation), y compris vide | `/mon-projet/orientation` | Mon projet |
| 5 | Ma progression logement, y compris vide | `/mon-projet/logement` | Mon projet |
| 6 | Page d’information / FAQ | `/pages/faq` | Contenu |

**Pas à concevoir** : `/destinations`, objectifs, formules langues, `/orientation/formules`.

**Déjà desktop** : mes cours, professeurs (plein + vide), Messages.

La landing `/langues?langue=francais` doit être **validée** : elle servira de modèle aux autres langues (niveaux + formules déjà sur la page). 