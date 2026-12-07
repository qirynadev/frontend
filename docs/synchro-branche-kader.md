# Travailler sur `main-sync-app` sans prendre de retard

Consignes pour Kader, décembre 2026.

## 1. Les branches du dépôt `qiryna-front`

| Branche | Qui y pousse | Ce que déclenche un push |
|---|---|---|
| `main-sync-app` | **Kader** | Rien, c'est ta branche de travail |
| `app` | Victor et l'équipe | Déploiement automatique sur my.qiryna.com |
| `danube` | Victor et l'équipe | Déploiement automatique sur danube.qiryna.com |
| `main` | Victor et l'équipe | Déploiement automatique sur **qiryna.com (production)** |
| `mobile-capacitor` | Prosper | Application mobile |

**Ne pousse jamais sur `app`, `danube` ni `main`.** Chaque push met le site en ligne. Pousse uniquement sur `main-sync-app` ; c'est nous qui récupérons ton travail.

`app` est la branche de référence. Elle contient tout : ton travail déjà intégré, les vraies données de l'API, les paiements, le suivi, les correctifs. `danube` et `main` ne sont que des copies d'`app`.

## 2. Pourquoi on perdait du temps

Ta branche partait du 16 octobre, alors qu'`app` avait avancé de plus de 150 commits depuis. Chaque livraison réécrivait donc des fichiers qui avaient changé entre-temps de notre côté. Il fallait reprendre tes écrans à la main pour y remettre nos correctifs, sans perdre les tiens.

**La règle qui règle tout :** récupérer `app` dans ta branche **avant** de travailler et **avant** chaque push. Les conflits restent alors petits, et c'est toi qui les règles, au moment où tu sais ce que tu as voulu faire.

## 3. À faire une seule fois, maintenant

Ta livraison du 4 novembre (page desktop « Français », année et effectif sur la liste d'écoles) est déjà intégrée dans `app`. Ta branche peut donc avancer directement jusqu'à `app`, sans aucun conflit :

```bash
git fetch origin
git switch main-sync-app
git status                       # doit afficher « rien à valider »
git merge --ff-only origin/app
git push origin main-sync-app
```

- Si `git status` montre des fichiers modifiés, mets-les de côté avec `git stash` avant le `merge`, puis récupère-les avec `git stash pop` après.
- Si `git merge --ff-only` refuse (« Not possible to fast-forward »), c'est que tu as des commits locaux qui ne sont pas encore poussés. Lance `git merge origin/app` à la place et règle les conflits avec la section 5. En cas de doute, préviens Victor avant de pousser.

## 4. La routine de chaque jour

**En début de journée, avant de coder :**

```bash
git fetch origin
git switch main-sync-app
git merge origin/app
```

**Avant chaque push (au moins une fois par jour) :**

```bash
git add -A
git commit -m "Ce que j'ai fait"
git fetch origin
git merge origin/app             # récupérer ce qui a bougé pendant la journée
npm run test                     # doit finir en vert
npm run build                    # attrape les balises mal fermées
git push origin main-sync-app
```

Ensuite, préviens Victor que c'est poussé. Pour lui faciliter l'intégration :

- **Pousse souvent, en petits lots.** Une journée de travail se relit en quelques minutes. Trois semaines, c'est une demi-journée de fusion.
- **Un commit par sujet**, avec un message clair (« Page logement desktop : nouvelle grille »).
- **Jamais de `git push --force`** et jamais de `git reset` sur une branche déjà poussée.

## 5. Régler un conflit

Pendant `git merge origin/app`, dans ta branche, « ours » désigne **ta** version et « theirs » la version d'`app`.

**Les fichiers de données et de logique : prendre la version d'`app`.**
Ce sont `server/`, `app/core/`, `app/composables/`, `app/utils/`, `app/plugins/`, `app/middleware/`, `tests/` et `nuxt.config.ts`. Nous seuls les modifions en principe. Garde la version d'`app` :

```bash
git checkout --theirs -- server/ app/core/    # exemple
git add server/ app/core/
```

**Les écrans (`app/pages/`, `app/desktop-pages/`, `app/components/`) : combiner.**
Garde ta mise en page, mais ne retire pas ce qui vient d'`app` dans le `<script>` : appels aux dépôts (`courseRepo`, `schoolRepo`…), composables (`useCheckout`, `useAdmissionData`…), suivi (`track(...)`), tests de niveau. Si tu as un doute, garde les deux versions et signale-le dans le message de commit.

**Les traductions (`i18n/locales/fr.json` et `en.json`) : ne jamais choisir un camp en bloc.**
Garde les clés des deux côtés. Un test les contrôle :

- les clés sont **triées par ordre alphabétique**, à tous les niveaux : ajoute une clé à sa place, pas en fin de bloc ;
- `fr.json` et `en.json` ont **exactement les mêmes clés** ;
- aucune balise HTML et aucun texte vide dans une traduction.

```bash
npx vitest run tests/i18n-locales.spec.ts
```

Si le tri est cassé, demande à Cursor de « trier récursivement les clés de fr.json et en.json par ordre alphabétique sans changer aucune valeur ».

Une fois tous les conflits réglés :

```bash
git add -A
git commit                       # garde le message de fusion proposé
npm run test
```

## 6. Les règles qui évitent les reprises

1. **Ne remplace pas une donnée réelle par une donnée en dur.** Si un écran affiche une valeur venant de l'API (prix, nom d'école, niveau, liste de formules…), garde-la, même si la maquette montre un autre texte. S'il manque une donnée à l'API, mets une maquette provisoire et indique-le dans `docs/` ou dans le commit. Nous la brancherons.
2. **Images :** ajoute `loading="lazy" decoding="async"` sur chaque `<img>`, sauf l'image principale du haut de page, qui prend `fetchpriority="high"`. Les versions mobile et desktop sont montées ensemble : sans `lazy`, un téléphone télécharge aussi toutes les images desktop.
3. **Image modifiée = nouveau nom de fichier.** Les fichiers de `public/img` sont mis en cache pour 10 ans : une image remplacée sous le même nom ne change pas chez les visiteurs.
4. **Textes :** toujours en clé de traduction, en français **et** en anglais, jamais écrits en dur dans le gabarit.
5. **Mobile et desktop sont des fichiers séparés.** Un écran existe dans `app/pages/...` (mobile) et dans `app/desktop-pages/...` (desktop). Une décision de contenu ou de parcours (un bouton retiré, un lien changé) vaut pour les deux : vérifie l'autre version.
6. **Thème sombre (mobile) :** utilise tes jetons de thème, pas de couleur écrite en dur.
7. **`npm run build` avant chaque push.** Une balise en trop ou manquante passe les tests mais casse le déploiement.

## 7. En cas de blocage

Ne force rien. Si une fusion t'échappe, annule-la (`git merge --abort`) : ta branche revient exactement à son état d'avant. Pousse-la telle quelle et préviens Victor. Il vaut mieux une branche en retard qu'un historique réécrit.
