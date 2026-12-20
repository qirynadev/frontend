# Démarrer et rester à jour (main-sync-app)

Mode d’emploi local, 11 décembre 2026.  
Consignes officielles de Victor : [`synchro-branche-kader.md`](./synchro-branche-kader.md).  
Message court de Kader : [`message-kader.md`](./message-kader.md).

On travaille et on pousse **uniquement** sur `main-sync-app`.  
Jamais de push sur `app`, `danube` ou `main` (chaque push met le site en ligne).

---

## État au 11 décembre 2026

Rattrapage fait : `main-sync-app` = `app` = `8c39719`.  
Livraison du 4 novembre (landing français + année/effectif des écoles) déjà dans `app`.  
Node 24 installé (`.node-version`). Serveur local : `http://localhost:3000/`.

Sur ce clone, `git fetch origin` ne met à jour **que** `main`. Il faut donc fetcher `app` explicitement (commandes ci-dessous).

### Contrôle local (11/12, après `npm install` + `npm run dev`)

| URL | Résultat |
|---|---|
| `/langues?langue=francais` | 200 |
| `/destinations` | 200 |
| `/connexion` | 200 |
| `/orientation` | 200 |
| `/logement` | 200 |
| `/mon-projet` | 302 (redirection login, normal) |
| `/` (accueil desktop) | **500** — `Cannot read properties of undefined (reading 'orientation')` dans `app/desktop-pages/index.vue` (`catalog.home?.sectionImages.orientation`). `sectionImages` est absent du catalogue local. Bug déjà présent sur `app`, pas un effet du merge. |

---

## Message à Victor (après le rattrapage)

À envoyer tel quel, ou à adapter si l’accueil 500 est déjà connu de leur côté :

```
Salut Victor,

J’ai appliqué tes consignes de synchro.

- Branche de travail : main-sync-app uniquement (rien poussé sur app / danube / main).
- Fast-forward jusqu’à app (8c39719), sans conflit.
- main-sync-app est poussée, alignée sur app.
- npm install (Node 24) + serveur local OK.

Contrôle rapide en local :
- /langues?langue=francais, /destinations, /connexion, /orientation, /logement : OK
- /mon-projet redirige bien vers la connexion
- Accueil desktop (/) : 500 — catalog.home.sectionImages.orientation est undefined dans app/desktop-pages/index.vue. C’est déjà dans app, pas un fichier que je viens de modifier.

Je peux avancer sur les écrans desktop. Dis-moi si tu veux que je corrige l’accueil (un optional chaining sur sectionImages) avant.

Kader
```

---

## 1. Une seule fois (déjà fait le 11/12)

```bash
cd frontend-v2

# Fichiers locaux non commités : les mettre de côté
git stash push -u -m "docs locales"

git fetch origin refs/heads/app:refs/remotes/origin/app \
                 refs/heads/main-sync-app:refs/remotes/origin/main-sync-app
git switch main-sync-app
git status                       # doit afficher « nothing to commit »
git merge --ff-only origin/app
git push origin main-sync-app

git stash pop                    # récupérer les docs locales
```

Si `--ff-only` refuse : des commits locaux ne sont pas encore dans `app`. Faire `git merge origin/app` et suivre la section conflits de [`synchro-branche-kader.md`](./synchro-branche-kader.md). Bloqué : `git merge --abort`, prévenir Victor.

---

## 2. Chaque matin, avant de coder

```bash
cd frontend-v2
git fetch origin refs/heads/app:refs/remotes/origin/app
git switch main-sync-app
git merge origin/app
```

---

## 3. Installer et lancer le site en local

Après un gros merge (comme celui du 11/12) :

```bash
cd frontend-v2
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
nvm use          # lit .node-version → Node 24

node -v          # doit commencer par v24
npm install
npm run dev      # http://localhost:3000/
```

Le `.env` local doit pointer vers **`https://myadmin.qiryna.com/api`**.  
L’ancienne adresse `admin.stage.qiryna.com` ne répond plus (renommée le 1er nov. 2026) : le catalogue échoue et l’accueil desktop peut afficher *Cannot read properties of undefined (reading 'orientation')*. Après un changement de `.env`, relancer `npm run dev`.

Les clés Turnstile / code d’accès vides = contrôles éteints en local, c’est normal.

### Vérifier que ça tourne

Dans un autre terminal :

```bash
curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -sS -o /dev/null -w "%{http_code}\n" "http://localhost:3000/langues?langue=francais"
curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/destinations
curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/connexion
```

Attendu : `200` partout. Ouvrir aussi le navigateur : accueil, `/langues?langue=francais`, une destination, connexion.

---

## 4. Avant chaque push (au moins une fois par jour)

```bash
git add -A
git commit -m "Ce que j'ai fait"

git fetch origin refs/heads/app:refs/remotes/origin/app
git merge origin/app

npm run test
npm run build
git push origin main-sync-app
```

Puis prévenir Victor. Petits lots, un commit par sujet. Jamais de `push --force` ni de `reset` sur une branche déjà poussée.

---

## 5. Conflits (rappel)

Pendant `git merge origin/app` : **ours** = notre branche, **theirs** = `app`.

| Zone | Quoi faire |
|---|---|
| `server/`, `app/core/`, `app/composables/`, `app/utils/`, `app/plugins/`, `app/middleware/`, `tests/`, `nuxt.config.ts` | Prendre **`app`** |
| Écrans (`app/pages/`, `app/desktop-pages/`, `app/components/`) | Garder **notre mise en page**, sans retirer les données d’`app` |
| `fr.json` / `en.json` | **Les deux jeux de clés**, tri alphabétique, mêmes clés FR et EN |

Bloqué : `git merge --abort`, prévenir Victor.

---

## 6. Règles de code

- Ne pas remplacer une donnée API par un texte en dur.
- `<img>` : `loading="lazy" decoding="async"`, sauf le hero (`fetchpriority="high"`).
- Image changée = **nouveau nom de fichier**.
- Textes via i18n FR **et** EN.
- Un changement de parcours vaut pour mobile **et** desktop.
- Thème sombre mobile : jetons, pas de hex en dur.
- `npm run build` avant chaque push.

Page `/langues?langue=francais` : V2 à valider, modèle pour les autres landings.
