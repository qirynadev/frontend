# Directives back-office/API restantes — reconnexion mocks → réel (2026-08-22)

Suite à la session de reconnexion des écrans `mon-projet` et `offres` sur la
branche `app` (voir `MEMORY.md` / commits du jour). Pour chaque point : ce qui
manque côté API, et la forme attendue pour pouvoir compléter l'écran.

**Règle de cette session (précisée par le responsable le 2026-08-22)** : tant
que le produit est en développement (pas en production), la **qualité**
éditoriale d'une donnée réelle (texte de test, lorem ipsum, faker) n'est
**jamais** un motif pour rester en mock — si le champ existe côté API dans un
format exploitable, on le câble tel quel. Seule l'**absence totale** de la
donnée justifie de documenter une directive backend ci-dessous.

Convention : 🔴 aucune donnée du tout, rien à câbler · 🟡 donnée réelle câblée
telle quelle, qualité éditoriale à parfaire côté back-office (n'empêche pas le
fonctionnement) · 🔵 question de sémantique/produit à trancher.

## Feuille de route au 2026-09-14 — chantiers back-office restants

Recoupé le 2026-09-14 avec `git log origin/staging` du back-office : tout ce qui
a été poussé depuis le 2026-09-08 est déjà reporté (§1 à §28). Les bugs §10
(`lc_country_id` à l'inscription) et §18 (`phone` du contact public) sont
corrigés côté API (`?? null`, présents sur `staging` et `main`) — contournements
du BFF retirés le 2026-09-14 (`account/index.post.ts`, `messages/public.post.ts`).

Page partageable pour Prosper, même contenu : https://claude.ai/code/artifact/592d97f2-2505-4e74-b968-1fc23353496e

### Nécessaires au lancement mobile

| Chantier | Constat dans le code | Attendu |
|---|---|---|
| Suppression de compte | Aucun endpoint dans `routes/api.php`. | Endpoint authentifié + règle de conservation à valider (commandes payées, factures). |
| « Être rappelé » | Rien n'existe (ni modèle, ni route). | Enregistrer la demande et la faire arriver au back-office, comme la messagerie. Après l'écran de Kader. |
| E-mails transactionnels | 6 gabarits (`resources/views/emails`) et 10 notifications (`app/Notifications`). | Contenu et présentation harmonisés d'un e-mail à l'autre. |
| Test de niveau langue (§22, §24) | ✅ Livré le 2026-10-11 : le test se passe dans le LMS, le back-office expose `level_test` par commande et refuse la réservation tant qu'il n'est pas passé. | Rien : voir §24. Reste hors LMS, `LEVEL_TEST` est coché à l'achat comme avant. |
| Tarification | Double saisie : prix affiché en base, prix Stripe à part. | Décision du promoteur (source du prix), puis mise en œuvre. |

### Importants, non bloquants

| Chantier | Constat | Attendu |
|---|---|---|
| Notifications push | `app/Notifications/PushNotification.php` n'est utilisé nulle part ; aucun service d'envoi installé. | Choisir les événements déclencheurs, puis l'infrastructure d'envoi. |
| Contact visiteur | `POST /send-email` envoie un e-mail sans rien enregistrer. | Persister le message comme ceux de la messagerie. |
| Préférences logement | Pas de colonne école, ville, nombre d'occupants — regroupés dans `special_requirements`. | Colonnes dédiées. |
| Fin du parcours langue (§22.2, §5) | Pas d'évaluation de mi-parcours, pas de certificat déposable, pas de notification. | Dépôt par l'équipe contre une commande, notification, endpoint de statut. |
| Sortie de `/all-data` (§12) | Menu et accueil lisent encore le dump. | Endpoints dédiés. |
| RDV conseiller (§6) | Rien n'existe. | Seulement si un système de rendez-vous est prévu. |

### Questions produit (pas du code)

- §7 : règle d'agrégation des étapes quand un client a plusieurs commandes de langue.
- §23 : affichage des documents remis au client — attend la page de Kader.
- Plusieurs achats de la même offre — attend le design.

### Données et réglages (pas de développement)

- Activation de l'application Facebook chez Meta.
- Textes de remplissage : 5 domaines (§1), diplômes de test sur des profils professeurs (§3).
- Objectifs des formules de langue identiques d'une formule à l'autre ; objectif « Avancé » à revoir ; formule « Free » à confirmer.
- Recette : relier 3 objectifs anglais à leur version française, cocher « vérifié » sur les professeurs contrôlés.

### À nettoyer

- `DashboardController` contient un profil d'exemple codé en dur, avec des données personnelles (nom, e-mail, téléphone, date de naissance) : à retirer du code.

### Améliorations de gestion du back-office (nice to have)

Vérifiées dans le code : l'historique des statuts de commande (`OrderStatusHistory`) et les filtres de la liste des commandes (statut, service, recherche client) existent déjà.

1. Tableau de bord réel : commandes par statut et service, chiffre d'affaires, file « à vérifier », documents reçus.
2. Fiche client complète — il n'existe qu'une liste : commandes, messages, documents, bilans.
3. Alertes à l'équipe : nouvelle commande, documents déposés, message client, demande de rappel.
4. Export des commandes (CSV ou Excel) et filtre par période — seule la newsletter s'exporte.
5. Signal de traduction manquante sur les fiches traduisibles.
6. Garde-fou avant publication : textes de remplissage et champs vides.
7. « Voir côté client » depuis une école, une offre ou une formule.
8. Contrôle de cohérence prix saisi / prix Stripe, tant que les deux coexistent.

## État au 2026-09-11 — livraisons back-office non reportées jusqu'ici

Entre le 2026-08-31 et le 2026-09-07, Prosper a livré dans `qiryna-backoffice`
une série de directives, toutes présentes sur `staging` et `main`. Ce fichier
n'en avait enregistré presque aucune : plusieurs points restaient marqués 🔴
alors que l'API les servait déjà. Recoupé le 2026-09-11 avec l'historique du
back-office et testé sur la recette.

| § | Livré | Commit back-office | Reste côté front |
|---|---|---|---|
| 4 | champ `verified` du professeur, distinct de l'e-mail | `460d56b` | câblé le 2026-09-11 |
| 14 | retour Stripe d'un achat de langue | `5077cc9`, `121410b` | rien |
| 16 | visio professeur migrée en UI Toolkit v2.5 | `9b9ef90`, `3d666ae` | rien — séance réelle validée par le responsable le 2026-09-11 |
| 17 | notifications de commande et de planning écrites dans le fil | `591cc9a` | rien, l'onglet est déjà câblé |
| 18 | `POST /send-email` sans `phone` | `591cc9a` | rien |
| 19 | champ `points_forts` des écoles | `b9aa982` | déjà câblé |
| 21 | `GET /schools/by-slug/{slug}`, `GET /areas-of-studies/offer/by-slug/{slug}` | `b9aa982`, doublons corrigés `2056ed0` | câblé le 2026-09-11 |
| 22.1 | réservation E-Testing aussi pour les commandes de langue | `b9aa982` | — |
| 23 | `deliverables[]` sur chaque commande de `/payment/list` | `dc38682` | affichage en attente de la page de Kader |
| 25 | `logo_light`, `logo_dark`, `favicon` dans `/all-data` | `0ee8fe0` | logo clair + favicon câblés le 2026-09-11 ; logo sombre avec le thème sombre de Kader |

**Règle tirée de cet oubli** : avant de lister un point comme bloquant,
relire `git log` du back-office sur `staging`, pas seulement ce fichier.

## 1. 🟡 Offres domaine — prestations (`OfferTierCard`, mode `domain`)

**Câblé** (2026-08-22) : `OfferTierCard.vue` affiche désormais `tier.features`
en priorité (repli sur la liste fixe `DOMAIN_OFFER_FEATURE_IDS` uniquement si
l'offre n'a encore aucune prestation renseignée). Contenu réel vérifié en
direct sur les 8 domaines (`GET /all-data` → `offers[].items[].title`) :

| Domaine | Qualité éditoriale constatée |
|---|---|
| Ingénierie | ✅ 4 items rédigés et distincts |
| Management | ⚠️ réel mais **item 3 dupliqué** (la phrase "Dossier de candidature — …candidatures." apparaît deux fois collée) |
| MBA | ✅ 7 items rédigés |
| Sciences exactes | texte de remplissage (« Enim sunt aut rerum », « Et laboriosam iure »…) |
| Architecture | texte de remplissage (« Qui rerum est est a »…) |
| Droit | texte de test (« Lorem ipsum… », « tierco element to include here ») |
| Sciences humaines | texte de remplissage, 1 seul item (« Sed tempor voluptas ») |
| Médecine | la même ligne « Lorem ipsum dolor sit amet… » répétée 4 fois |

**Ce qu'il faut, à terme (pas bloquant)** : sur les 5 domaines encore en texte
de remplissage, un contenu éditorial réel et distinct (4 à 5 lignes, format
libre court comme sur Ingénierie/MBA) ; et sur Management, retirer la
duplication de l'item 3. `offer-domain-features.ts` (repli Figma) peut être
retiré une fois les 8 domaines à niveau.

## 2. ✅ Résolu par le §20 : fiche école — grade et durée de formation

`GET /all-data` → `schoolSheets[*].schools[*].formations[]` : vérifié sur les
1011 formations renvoyées (toutes écoles/destinations confondues), le champ
ne porte que `{title, description, description_en}` — **aucun champ
`grade` ni `duration`/`duration_label`**, sur aucune des 1011 lignes. Rien à
câbler ici, contrairement au point 1 : la donnée n'existe pas du tout, ce
n'est pas une question de qualité.

**Ce qu'il faut** : exposer `grade` (ex. « Grade Master », « Grade Bachelor »)
et `duration` (ex. « 2 ans », « 12 à 18 mois ») par formation. En attendant,
`app/config/formation-meta-mock.ts` (`resolveFormationMeta`) infère une valeur
plausible depuis le titre (Bachelor/Master/MBA/Mastère) — déjà en place,
documenté, pas de changement nécessaire côté front tant que l'API ne porte
pas ces champs.

## 3. 🟡 Professeur — qualification (`formations[0].diploma`)

**Câblé** (2026-08-22) : `Teacher.qualification` lit `formations[0].diploma`
tel quel. Qualité éditoriale vérifiée sur les deux coachs de test :

- Pierre Mouton → `diploma: "Master"` (réel, exploitable)
- Wing Meyers → `diploma: "Animi nobis expedit"` (texte de test/faker)

**Ce qu'il faut, à terme (pas bloquant)** : que chaque profil coach publié
porte un diplôme/certification réel avant la mise en production.

## 4. ✅ Livré (back, `460d56b`) et câblé : badge professeur « vérifié » distinct de l'e-mail

**Câblé le 2026-09-11.** Le badge suit désormais le contrôle de profil posé
par un admin (fiche professeur du back-office), plus la confirmation d'e-mail.
`/courses/{id}/teachers` le sert sous `verified` ; `/user/plannings/teachers/
{courseId}` sérialise le modèle brut et le sert sous `is_verified` — le front
lit les deux. Conséquence visible : sur la recette, aucun des deux
professeurs n'est encore coché, donc le badge a disparu jusqu'à ce qu'un
admin les valide.


**Câblé** (2026-08-22) : `Teacher.verified` = `email_verified_at !== null`.
Fonctionne (les deux coachs de test l'ont, donc le badge s'affiche), mais ce
champ est une confirmation d'e-mail technique posée à la création du compte,
pas un contrôle de profil (diplômes/identité vérifiés par un humain) — tout
nouveau compte coach aura `verified: true` dès sa création, sans contrôle
réel.

**Question produit, pour la suite** : si le badge doit un jour représenter
une vraie vérification de profil (pas juste un e-mail confirmé), il faudra un
champ dédié côté back-office (`is_verified_coach` ou équivalent) alimenté par
un contrôle humain distinct de la confirmation d'e-mail.

## 5. 🔴 Certification langue (`/mon-projet/langues/certification`)

Aucun endpoint API ne couvre ce parcours (statut de certification, date
d'obtention, lien de téléchargement) — rien de disponible à câbler, pas une
question de qualité. L'écran reste 100 % Figma (`langueCertificationPct`/
`langueCertificationSteps`, tous deux à `done`/100 % en dur).

**Ce qu'il faut** : un endpoint exposant, par langue/commande, l'état réel de
la certification (non commencée / en cours / obtenue + lien du certificat) si
ce parcours doit devenir un vrai suivi plutôt qu'un écran vitrine.

## 6. 🔴 `/mon-projet/apercu` — RDV conseiller

Trois éléments sans aucune contrepartie API (pas une question de qualité,
rien n'existe) :
- Date « Prochain RDV » (actuellement `12 mai 2026` en dur dans le template).
- CTA « Prendre rendez-vous » (non lié, aucune action).
- Compteur « À venir » (toujours `1`, aucune notion de commande "à venir"
  côté `/payment/list` — seuls `pending`/`confirmed`/`failed` existent).

**Ce qu'il faut** : si un système de prise de rendez-vous conseiller existe ou
est prévu côté back-office, exposer au minimum le prochain RDV programmé (date,
lien) et un compteur de RDV à venir pour ce client.

## 7. 🔵 `/mon-projet/langues` — étapes de parcours (Inscription → Certification)

Les 4 étapes affichées en haut de `/mon-projet/langues` (`langueProgressSteps`)
sont 100 % statiques (aucune commande, aucun calcul). Une vraie checklist par
commande existe pourtant (`Order.checklist`, type `Course` → 5 étapes,
alimentée pour les commandes créées après le 17/08/2026 — vérifié sur le
compte de test : plusieurs commandes langue ont bien `checklist.length === 5`).

**Ce qui bloque un câblage direct — pas une question de qualité, une question
de règle métier** : cet écran fusionne **plusieurs** commandes par langue
(règle confirmée le 2026-08-17 — deux achats d'Anglais deviennent une seule
carte). Si ces commandes ont des checklists à des stades différents, quelle
règle afficher (la plus avancée ? la plus récente ? une moyenne) ? **Question
produit à trancher avant tout câblage** — en l'absence de règle validée, la
barre reste statique plutôt que d'inventer une agrégation.

## 8. ✅ Corrigé : `POST /client-data/store` refuse toute commande logement confirmée

**Corrigé côté API** (commit `6f15259`, *« fix(client-data): reconnaît les
commandes réellement payées »*, poussé sur `staging` le 2026-08-27 — donc
déployé sur `admin.stage.qiryna.com`). `store()` et `checkStatus()`
reconnaissent maintenant les commandes réellement payées (statuts
`OrderTrackingStatusEnum`), plus la chaîne littérale `'paid'` qui ne
correspondait à aucune valeur stockée en base. Le formulaire de préférences
logement (`logement/paiement-reussi.vue`) devrait fonctionner de bout en
bout désormais — **à revérifier en direct avec une commande réelle** avant
de considérer le sujet clos côté front.

<details>
<summary>Détail original du bug (pour mémoire)</summary>

**Reproduit en direct** (2026-08-24) sur une commande `CostOfLiving` réelle,
statut `Vérifié` (`e65f8a4b…`, `966b839a…`) : `POST /client-data/store` (et
donc le nouveau formulaire de préférences de `logement/paiement-reussi.vue`,
tout juste câblé côté front) répond **404 « Commande introuvable »**, y
compris en appelant l'API directement (donc pas un problème de relais côté
front) :

```
curl -X POST https://admin.stage.qiryna.com/api/client-data/store \
  -H "Authorization: Bearer <token compte de test>" \
  -d '{"order_id":"966b839a-6e0b-42bd-903d-3cc3cc74d4f9","planned_arrival_date":"2026-09-01"}'
→ 404 {"message":"Commande introuvable","status":false}
```

**Cause probable** : `ClientDataController::store()` (`qiryna-backoffice`)
filtre la commande avec `->where('status', 'paid')` — une valeur littérale
anglaise — alors que `/payment/list` (et donc l'état réel d'une commande vue
par le client) renvoie des libellés français (`Vérifié`, `En attente de
vérification`…) via `OrderTrackingStatusEnum`. Le même genre d'écart avait
déjà été trouvé et corrigé côté front (`toOrderStatus`, voir mémoire projet)
— ici c'est côté API que la comparaison de statut est fausse, sur un
mécanisme d'écriture cette fois (pas juste de lecture). `checkStatus()`
utilise apparemment le même filtre et serait probablement affecté de la même
façon (non testé directement, mais code identique sur ce point).

**Ce qu'il faut** : corriger la comparaison de statut dans `store()` (et
vérifier `checkStatus()`) pour reconnaître les commandes réellement payées,
quel que soit le libellé exact stocké — cohérent avec ce que `/payment/list`
considère déjà comme confirmé. Tant que ce n'est pas corrigé, **aucune**
commande logement ne peut enregistrer ses préférences, même si le
formulaire front est fonctionnel et correctement câblé.

</details>

## 9. ✅ Contact (`/reglages/contact`) — résolu en utilisant le bon endpoint

**Un premier câblage** (2026-08-27) utilisait `POST /send-email` (public,
aucune session) — fonctionnel (201, e-mail envoyé) mais son code source
porte `// TODO: #56 save email in database` : rien n'était enregistré en
base, donc rien de visible dans le back-office lui-même, seulement dans une
boîte mail.

**Corrigé en trouvant le bon endpoint, déjà existant** : `POST /user/messages`
(`MessageController::sendMessage`) fait exactement ce qu'il faut — il crée un
vrai enregistrement `Messaging` (`sender_id` = le client connecté,
`receiver_id` = un admin) **et** appelle en interne le même `MessageAction::
sendEmail`. Confirmé en lisant `MessageController.php` (web/Inertia, route
nommée `messages.index`) : son écran `Messages/Index` charge **tous** les
`Messaging::with(['sender','receiver'])->oldest()->get()` sans filtre — c'est
la rubrique « Messagerie » du back-office, et elle affichera bien les
messages du formulaire de contact. Vérifié en direct (2026-08-27) : message
réellement créé et visible via `GET /user/messages`.

**Reste un point mineur, pas bloquant** : `POST /user/messages` n'a qu'un
champ `text` — le sujet choisi par le client n'apparaît que dans le corps du
message (regroupé par le front), pas dans une colonne dédiée. Si un jour la
« Messagerie » doit filtrer/trier par sujet, une colonne `subject` sur
`Messaging` serait utile — pas nécessaire pour que ça fonctionne aujourd'hui.

**Le `TODO #56` sur `/send-email` reste d'actualité pour son propre usage**
(la page `/reglages/mentions`/autres appels publics sans session pourraient
encore s'en servir un jour) mais n'est plus un blocage pour le contact
client, qui passe maintenant par `/user/messages`.

## 10. ✅ Corrigé : `POST /auth/register` plantait sur toute inscription

**Corrigé côté API** (commit `c691ef7`, *« fix(auth): repli ?? null sur les
champs optionnels non fournis à l'inscription/mise à jour »*, poussé sur
`staging` le 2026-08-27 — déployé). Corrige `register()` **et**, par la même
occasion, `updateUserData()` (`address`/`city` — le risque repéré ci-dessous
était donc réel, maintenant traité aussi). Testé par un test Pest dédié côté
API (inscription sans `lc_country_id` → 201).

Le contournement front (`server/api/bff/account/index.post.ts`, envoi
explicite de `lc_country_id: null`) reste en place — inoffensif et redondant
maintenant que l'API ne plante plus sans lui, pas nécessaire de le retirer.

<details>
<summary>Détail original du bug (pour mémoire)</summary>

**Reproduit en direct** (2026-08-27, signalé par le responsable après un
test réel) : l'inscription d'un nouveau client échoue systématiquement.

```
POST /auth/register {"email":"...","password":"...","first_name":"Test","last_name":"Qiryna", ...}
→ 500 {"message":"Undefined array key \"lc_country_id\""}
```

**Cause** : `AuthController::register` (`qiryna-backoffice`) valide
`lc_country_id` comme facultatif (`'lc_country_id' => 'nullable'`) mais
l'utilise ensuite sans repli :

```php
$profil = Profile::create([
    ...
    'lc_country_id' => $data['lc_country_id'],   // plante si la clé est absente
    ...
]);
```

Notre formulaire d'inscription ne demande pas le pays et n'envoie donc
jamais cette clé — `$data['lc_country_id']` n'existe pas dans le tableau,
PHP lève une erreur non interceptée par la validation (`nullable` autorise
une valeur *nulle*, pas une clé *absente*).

**Contourné côté front en attendant** (`server/api/bff/account/index.post.ts`,
2026-08-27) : on envoie désormais `lc_country_id: null` explicitement à
chaque inscription — confirmé en direct que ça suffit (201, compte créé).
Mais c'est un contournement, pas une correction : n'importe quel autre
client de cette API (mobile, intégration tierce) qui n'envoie pas cette clé
plante de la même façon.

**Ce qu'il faut** : `'lc_country_id' => $data['lc_country_id'] ?? null,`
(une ligne). **À vérifier par la même occasion** — `updateUserData` (même
fichier, méthode « mettre à jour mon profil », utilisée par `/compte`) a
exactement le même risque sur `address`/`city`/`photo` (accédés sans repli,
alors que les règles de validation associées sont commentées/absentes) :
non reproduit ni testé cette fois-ci, mais mérite le même correctif
préventif tant qu'on est dans ce fichier.

</details>

## 11. ✅ Corrigé : achat d'une fiche école (domaine) impossible — 404 « Domaine d'étude introuvable »

**Reproduit en direct** (2026-08-27) : `POST /payment/init` échouait
systématiquement pour toute offre domaine (testé sur Management), avec
« Domaine d'étude introuvable ». Le legacy (`./legacy`, app pré-refonte)
fonctionnait correctement sur ce même parcours — comparaison qui a permis de
localiser précisément le problème.

**Corrigé côté API** (commit `5c39435`, *« fix(offer): résout la 404 "Domaine
d'étude introuvable" à l'achat d'une offre école »*, poussé sur `staging`
le 2026-08-27 — déployé), **deux bugs distincts** :

1. `Offer::areaOfStudy()` appelait `$this->morphTo('model')` — ce premier
   argument sert à la fois de préfixe de colonnes (`model_type`/`model_id`,
   correct) **et** de clé de relation pour l'eager loading. Avec `'model'`
   comme clé, `->with('areaOfStudy')` (utilisé par `/all-data`) peuplait
   `relations['model']` au lieu de `relations['areaOfStudy']`, qui restait
   `null` — d'où `offers[].area: null` pour les 8 offres domaine, malgré un
   lien réel et correct en base. Corrigé en nommant explicitement la
   relation et les colonnes séparément : `morphTo('areaOfStudy',
   'model_type', 'model_id')`.
2. `AreaController::getOffer()` faisait `respondWithSuccess($offer->resource)`
   — `->resource` déballe le modèle Eloquent brut et contourne
   `OfferResource::toArray()`, là où `'area' => $this->areaOfStudy` doit
   s'exécuter. Corrigé en retirant `->resource`.

Testé par l'équipe backend via Tinker (reproduction isolée de chaque bug) et
deux nouveaux tests Pest. **Revérifié côté front le 2026-08-27** : `/all-data`
renvoie désormais `offers[].area.id` correctement peuplé (confirmé en direct
sur l'offre Management), et un clic réel sur « Démarrer mon accompagnement »
redirige bien vers Stripe (`buy.stripe.com`) — le parcours d'achat école est
rétabli de bout en bout, sans aucun changement nécessaire côté front
(`toDomainOfferPage` utilisait déjà `area.id` en priorité).

## 12. Optimisation API — sortir progressivement de `/all-data`

Rappel de l'intention déjà écrite dans `server/utils/catalog.ts` (« le seul
fichier à modifier quand l'API sera découpée ») : `/all-data` pèse 4,4 Mo et
sert de source unique pour du contenu qui n'a souvent aucun rapport entre
lui. Chaque fois qu'un écran de cette session s'appuie dessus, la demande
d'endpoint dédié correspondante :

- ✅ **Variante allégée `/all-data?lite=1`** - faite directement le
  2026-10-04 (back-office `FrontendDataController`, front `catalog.ts`) : la
  réponse complète pesait 6,3 Mo pour 606 écoles, dont 82 % pour
  `presentation`, `points_forts`, `formations` et `details`. L'allégée les
  remplace par `excerpt` et `formation_count` (-84 % brut, -89 % compressé,
  mesuré sur 561 écoles). La variante complète reste disponible et inchangée ;
  clés de cache centralisées dans `App\Support\FrontendDataCache`.
- ✅ **Formations d'école** — résolu le 2026-08-31 (voir point 20) :
  `GET /schools/{id}/formations` existe désormais, `grade`/`duration`
  compris, câblé côté front (`[school].vue` ne dépend plus de `/all-data`
  pour son onglet Formations).
- 🔴 **Fiche école complète, prestations d'offre domaine** — routes déjà
  disponibles (`GET /schools/{id}`, `GET /areas-of-studies/offer/{id}`),
  mais **bloquées par un problème de résolution slug→UUID** commun aux
  deux : voir point 21.
- **Listes destinations/écoles** : `GET /school-files` existe (fiches pays,
  sans pagination) mais réutilise `SchoolFileResource`, qui embarque
  toujours chaque école en entier (formations/détails/présentation) — pas
  plus léger que `/all-data` pour lister des écoles. Le vrai allègement des
  listes vient de `GET /schools/{countryId}/{areaId}` (déjà utilisé par
  `ecoles/index.vue`, paginé 5 par page). À confirmer avec Prosper que
  `/school-files` est bien pensé pour les seules infos pays (titre, stats,
  bandeau), pas pour transporter les écoles rattachées.

**Pas concerné, déjà dédié** : les professeurs (`/teachers`, `/user/plannings/
teachers/{courseId}`) ont déjà leurs propres endpoints — le champ `teachers`
présent dans `/all-data` n'est pas consommé par ce front et peut être ignoré
sans risque (à confirmer avec le back-office si son retrait de `/all-data` est
possible côté API, dans la même logique d'allègement).

## 13. ✅ Câblé : dépôt de pièces admission (`/mon-projet/admission?tab=document`)

**Corrige une conclusion erronée d'une session précédente** (« aucun endpoint
n'expose de suivi par pièce, `ClientPostPurchaseData` n'est qu'un formulaire
global ») : en relisant `ClientDataController::store()` en entier (pas
seulement les champs `diplomas`/`additional_documents`/`is_complete` déjà
repérés), **quatre pièces ont bien une colonne de fichier dédiée** —
`id_document_path`, `transcripts_path`, `language_certificate_path`,
`cover_letter_path`. Vérifié en direct sur `stage.qiryna.com` (comptes de
test, 2026-08-27) : upload réel via `multipart/form-data`, fichier persisté
sur le disque `public` (`client-documents/{user}/{order}/…`) et
téléchargeable (`GET /storage/...` → 200). Câblé côté front dans
`admissionDocumentsRepo`/`MpaDocsCard.vue`.

**Trouvé par la même occasion, sans lien avec l'onglet Document** : le bug du
point 8 (`->where('status', 'paid')`) était déjà corrigé côté back-office au
moment de cette session (commit `6f15259`, poussé le matin même du
2026-08-27) — `POST /client-data/store` fonctionne désormais pour de vraies
commandes, tous types confondus (vérifié aussi sur une commande admission).

**Les deux limites ci-dessous sont résolues** (`qiryna-backoffice` commit
`1b38ef2`, 2026-08-28 — citant explicitement ce point 13 dans son message) :

1. ✅ **Envoi unique, verrouillage immédiat** — résolu. `store()`/
   `storeViaToken()` ne posent plus `is_complete=true` à chaque appel : un
   nouveau champ `finalize` (booléen) sépare « enregistrer les pièces
   fournies » (absent/`false` — le dossier reste ouvert, le client peut
   revenir envoyer/remplacer d'autres pièces) de « clôturer le dossier »
   (`true` — pose `is_complete`/`completed_at`, tout envoi suivant refusé en
   400). Un admin peut aussi rouvrir/refermer un dossier depuis
   `Order/Edit.vue` (`POST commandes/{id}/client-data/toggle-complete`).
   **Front reconstruit en conséquence** (2026-08-28) : `MpaDocsCard.vue`
   envoie chaque pièce indépendamment dès qu'elle est choisie
   (`admissionDocumentsRepo.uploadDocument`), avec un bouton séparé
   « Finaliser mon dossier » (`admissionDocumentsRepo.finalize`) — plus de
   sélection groupée forcée avant un unique envoi.
2. ✅ **`diploma`/`recommendation` sans colonne dédiée** — résolu. Deux
   nouvelles colonnes `diploma_path`/`recommendation_path` (migration
   `2026_08_28_120000_...`), sur le même modèle que les quatre autres pièces ;
   validation, `store()`, préremplissage et affichage/téléchargement
   back-office mis à jour. **Front reconstruit en conséquence** : le
   contournement par préfixe de nom de fichier dans `additional_documents[]`
   est retiré (`admission-documents.adapter.ts` lit directement
   `diploma_path`/`recommendation_path`, comme les quatre autres pièces).

**Statut par pièce (validé/en attente/à téléverser) approximé, pas exact** :
il n'existe aucun suivi de vérification **par pièce**, ni côté API ni côté
back-office lui-même — `Order/Edit.vue` (page admin) n'a qu'un statut de
**commande** entière (« Vérifié »/« En attente de vérification »/« Annulé »).
Le front réutilise ce statut de commande pour toutes les pièces déjà
envoyées : `Vérifié` → badge « Validé », sinon → badge « En attente ». C'est
une lecture honnête d'un champ réel, pas une vérité par document — si un jour
la vérification doit vraiment se faire pièce par pièce, il faudrait un statut
dédié par colonne (`id_document_status`, etc.) plutôt que le seul statut de
commande.

**Point annexe découvert en testant** : `store()` exige que la commande soit
`en attente de vérification` ou `vérifiée` (`whereIn('status', […])`) — une
commande encore `en attente de paiement` (paiement non abouti) est refusée en
404 « Commande introuvable », **normal et voulu**, mais ce front n'a
actuellement aucun moyen de distinguer ces deux « en attente » différents
pour choisir la bonne commande à afficher sur cet écran à route fixe (déjà
documenté comme limitation dans `useAdmissionData.ts` — non traité ici,
simplement confirmé qu'il peut se manifester en pratique).

## 14. ✅ Corrigé (back, `5077cc9`) : retour Stripe après paiement langue

**Reproduit en direct** (2026-08-29, signalé par le responsable après un
achat réel) : un cours de langue payé (commande `b89ba93d-aad8-49cb-
9463-303c43da076f`, `service_type: App\Models\Course`, cours « Apprendre
l'anglais », `slug: anglais`) redirige après Stripe vers `/paiement-
reussi?order_id=…` (écran générique, domaines d'étude) au lieu de
`/langues/anglais/paiement-reussi?order_id=…` (son propre écran).

**Ce n'est pas un manque de code** : `PaymentController::buildSuccessPath()`
(commit `838bf75`, 2026-08-17) route déjà correctement par `service_type` —
`Course` → `/langues/{slug}/paiement-reussi`, `CostOfLiving` → `/logement/
paiement-reussi`, `Profilage` → `/orientation/paiement-reussi`, école →
`/paiement-reussi` (repli documenté seulement si le slug ne se résout pas).
Vérifié que ce n'est pas la cause ici : le cours `f38db26d-…` de la commande
existe bien via `GET /courses` avec un slug réel (`anglais`), pas de repli à
attendre. `838bf75` est un ancêtre direct de `6f15259`
(`git merge-base --is-ancestor 838bf75 6f15259` → vrai), commit dont j'ai
déjà vérifié en direct qu'il est bien actif sur `stage.qiryna.com` (session
du 2026-08-27, bug de statut `client-data`) — donc `buildSuccessPath()`
*devrait* déjà tourner en production.

**Cause non identifiée côté front** : soit un déploiement qui n'a pas
effectivement pris ce commit malgré son ancienneté (12 jours) et malgré
`6f15259`, plus récent, confirmé actif — soit un comportement d'exécution
qui diverge de la lecture statique du code (cache d'opcode, config
`qiryna.front_url` d'un autre environnement, etc.). Aucun des deux n'est
diagnosticable depuis le front — ni logs serveur, ni accès déploiement.

**Ce qu'il faut** : vérifier côté back-office que `buildSuccessPath()`
tourne réellement sur l'instance qui sert `stage.qiryna.com` (logs de
`[PAYMENT] 🌐 URL de redirection Stripe`, déjà en place dans
`createPayment()`, devraient suffire à trancher immédiatement — la ligne
loggue `success_url` avant l'appel Stripe).

**Contourné côté front en attendant** (`app/pages/paiement-reussi.vue`,
2026-08-29) : cet écran générique redirige maintenant lui-même vers le bon
tunnel (`langues/{slug}`, `logement`, `orientation`) dès que la commande
validée n'est pas une commande école — `order.serviceType`/`serviceSlug`
suffisent, déjà disponibles côté front. **Un filet de sécurité, pas une
correction du fond** : ça évite l'écran trompeur au client tout de suite,
mais laisse un aller-retour de navigation évitable, et ne dit rien sur la
cause réelle tant qu'elle n'est pas confirmée côté back-office.

**Détail sans lien direct, repéré au passage** : le front calcule déjà
`PaymentIntent.returnPath` par tunnel (`useCheckout.ts`) mais ne l'envoie
jamais à `POST /payment/init` (`server/api/bff/payment/init.post.ts` ne le
transmet pas) — code mort aujourd'hui, sans incidence tant que le
back-office calcule sa propre URL sans lire de champ client. À garder en
tête seulement si un jour le back-office décide de laisser le front piloter
cette URL plutôt que de la déduire lui-même de `service_type`.

## 15. ✅ Câblé, clé stable livrée : objectifs d'apprentissage par langue

**Mise à jour du 2026-09-11 — clé stable (`qiryna-backoffice` `8cd05a0`,
sur `staging`).** La réserve 1 ci-dessous est levée : la clé est désormais
stockée dans chaque objectif et figée à sa création. Hors du français, la
fiche langue du back-office propose « Traduction de l'objectif », qui relie
chaque objectif à sa version française et lui en donne la clé. Le lien est
explicite, pas positionnel : en recette, le deuxième objectif anglais de
l'anglais correspond au troisième français.

**Action admin restante, trois objectifs anglais à relier** (les objectifs
saisis avant ce correctif gardent le slug de leur titre tant que la fiche
n'est pas réenregistrée) :

| Langue | Objectif anglais | À relier à |
|---|---|---|
| Français | International exams | Examens internationaux |
| Anglais | International exams | Examens internationaux |
| Anglais | Professional English | Anglais professionnel |

L'objectif « Conversation » du français partage déjà la clé `conversation`
dans les deux langues. Côté front, rien à changer : la clé reste une chaîne,
et `goalVisual()` reconnaît les clés françaises.


Les 6 objectifs de cet écran (Examens internationaux, Conversation, …
Professionnel, Remise à niveau, Admission internationale, Autre) étaient
100 % éditoriaux côté front. **Ils sont administrables depuis le
2026-09-11** : `CourseResource` expose `objectives[]`
(`key`, `title`, `description`, `popular`) et le front les affiche
(`Course.objectives`, `course.adapter.ts`, `objectifs.vue`). Merci.

**Réponse à la question produit laissée ouverte ici** : les objectifs sont
**propres à chaque langue**, pas globaux — le catalogue de recette en compte
6 pour l'anglais, 3 pour le français, 2 pour l'allemand et 2 pour l'espagnol,
avec les certifications réelles de chaque langue (DELF/DALF,
Goethe-Zertifikat, DELE…). Le choix `GET /courses/{slug}` porteur de ses
objectifs est le bon, rien à changer de ce côté.

**Réserve 1 — `key` est dérivée du titre traduit, donc elle change avec la
locale.** La ressource fait `str()->slug($o['title'])` : le même objectif
répond `examens-internationaux` en `lang: fr` et `international-exams` en
`lang: en`. Or cette clé part dans l'URL de l'étape suivante
(`/offres/{slug}?objectif={key}`) puis dans la commande (`options.goal`,
`useCheckout.ts`). Conséquences concrètes :

- un lien partagé en français puis rouvert en anglais transporte une clé
  introuvable dans la liste anglaise ;
- deux commandes du même objectif s'enregistrent sous deux valeurs
  différentes, ce qui interdit tout regroupement statistique côté back-office ;
- le libellé « Professionnel » contient le nom de la langue enseignée
  (`anglais-professionnel`, `francais-professionnel`), donc la clé varie
  aussi d'une langue à l'autre pour un objectif identique.

**Ce qu'il faudrait** : un identifiant stable, stocké une fois à la création
de l'objectif et indépendant des traductions (un `uuid`, ou un slug saisi par
l'admin dans une seule langue de référence), renvoyé tel quel dans `key`
quelle que soit l'en-tête `lang`. Le titre traduit reste dans `title`, il
n'a pas à servir d'identifiant.

**Réserve 2 — traductions anglaises incomplètes.** En `lang: en`, seuls
l'anglais et le français ont des objectifs saisis ; l'allemand et l'espagnol
en renvoient zéro. Ce n'est pas un bug, c'est du contenu à saisir. En
attendant, le front retombe sur la liste éditoriale de
`config/language-goals.ts` (6 cartes génériques interpolant le nom de la
langue) plutôt que d'afficher un écran vide — ce repli reste en place
justement pour ce cas.

**Volontairement hors périmètre de l'API** : l'icône et la teinte de pastille
restent des assets front, résolus depuis `key` par `goalVisual()`. Une clé
inconnue prend la pastille neutre d'« Autre » au lieu de casser l'écran.

## 16. ✅ Corrigé (back, `9b9ef90`) : visio de l'espace professeur, SDK Zoom migré en v2.5

**Pas un bug de `qiryna-front`** — reproduit par le responsable en direct
(2026-08-30) sur `admin.stage.qiryna.com/espace-professeur/meeting/{id}`,
qui vit entièrement dans `qiryna-backoffice` (`resources/js/Pages/
AuthTeacher/Meeting.vue`), une application distincte de ce dépôt. Signalé
ici uniquement parce que ça bloque le même parcours (séance de cours) que
la visio élève tout juste câblée côté front, et que je n'ai ni accès de
déploiement ni le code source modifiable de ce dépôt-là depuis ici.

**Symptôme** : en rejoignant une séance en tant que professeur, la page
affiche indéfiniment un spinner de chargement, avec un bandeau Zoom natif
« UIKit : la version actuelle du SDK n'est plus prise en charge, veuillez
passer à la dernière version. » — la session ne se connecte jamais.

**Cause probable** : `qiryna-backoffice/package.json` épingle `@zoom/
videosdk-ui-toolkit` en `^1.10.8-2` — un composant de plus haut niveau que
le `@zoom/videosdk` (SDK brut) utilisé côté front pour l'élève, propre au
côté professeur (`uitoolkit.joinSession(...)` dans `Meeting.vue`).
`npm view @zoom/videosdk-ui-toolkit versions` liste la dernière version
publiée à `2.5.0-1` : la ligne `1.x` est plusieurs versions majeures
derrière, cohérent avec un rejet côté service Zoom plutôt qu'une panne
locale.

**Ce qu'il faut** : dans `qiryna-backoffice`, monter `@zoom/
videosdk-ui-toolkit` vers une version `2.x` récente, vérifier que `config`
(`videoSDKJWT`/`sessionName`/`userName`/`features`/`language`) et l'API
`uitoolkit.joinSession/onSessionClosed/onSessionJoined` n'ont pas changé de
signature entre les deux versions majeures, puis redéployer. Le SDK brut
utilisé côté élève (`@zoom/videosdk`, front) n'est pas concerné — versions
et paquets différents, aucune action nécessaire de ce côté.

## 17. ✅ Corrigé (back, `591cc9a`) : onglet « Notification » alimenté par les événements de commande

**Câblé** (2026-08-30) : `/messages` a désormais deux onglets réels — Messages
(`GET /user/messages`, déjà utilisé par `/reglages/contact`) et Notification
(`GET /user/notifications`, `unread-count`, `{id}/read`, tous déjà exposés côté
`qiryna-backoffice` et fonctionnels). Rien de mock : les deux onglets affichent
ce que l'API renvoie, vide compris.

**Ce qui manque** : `NotificationController`/`AppNotification` existent et
fonctionnent, mais un seul déclencheur les utilise —
`MessageController::sendMessage` (nouveau message reçu). Tous les autres
événements listés par le produit pour cet onglet (confirmation d'achat/
paiement, mise à jour de statut de commande, confirmation d'inscription à une
formation, rappel avant séance) ont chacun leur classe `Notification` dédiée
(`OrderCompletedNotification`, `OrderVerificationStatusNotification`,
`PlanningReminderNotification`, `CourseExpiryWarningNotification`…) mais leur
`via()` ne renvoie que `['mail']` — rien n'est écrit dans la table
`notifications`, donc rien n'apparaîtra jamais dans ce flux tant que ces
classes ne gagnent pas `'database'` dans leur `via()` (comme
`AppNotification`, qui est déjà générique et conçue pour ça d'après son
commentaire source : *"Use for any event that should appear in a user's
notification feed (new message, order update, etc.)"*).

**Ce qu'il faut, côté `qiryna-backoffice`** : pour chaque événement que le
produit veut voir dans ce flux, soit ajouter `'database'` au `via()` de la
notification existante (avec un `toArray()`/`toDatabase()` qui produise
`{type, title, body, url}`, la forme lue par `NotificationResource`), soit
faire `->notify(new AppNotification(...))` en plus de l'e-mail au même endroit
que l'action déclenchante — exactement le patron déjà en place dans
`MessageController::sendMessage`. Sans ça, l'onglet restera généralement vide
pour un compte qui n'a jamais reçu de message d'un conseiller, même actif sur
la plateforme (commandes payées, formations en cours…).

## 18. ✅ Contourné : `POST /send-email` plante sans le champ `phone`

**Reproduit en direct** (2026-08-30, en rendant `/reglages/contact`
accessible sans connexion — voir commit du jour) : notre nouvelle route
publique n'envoyait pas de champ `phone` (le formulaire ne le demande pas),
et `POST /send-email` répondait **500** (page d'erreur Laravel brute, pas un
422 de validation).

```
curl -X POST https://admin.stage.qiryna.com/api/send-email \
  -d '{"first_name":"Test","last_name":"Automatique","email":"...","subject":"general","message":"..."}'
→ 500 Internal Server Error
```

**Cause** : même motif exactement que le point 10 (`lc_country_id`).
`FrontendDataController::sendEmail()` valide `phone` en `nullable` (optionnel),
mais `MessageAction::sendEmail()` y accède ensuite sans repli :

```php
Notification::route('mail', ...)->notify(
    new ContactMailNotification(
        ...
        phone: $inputs['phone'],   // plante si la clé est absente
        ...
    )
);
```

`attachment`/`image`, juste en dessous, ont bien `?? null` — seul `phone` en
est privé. Confirmé qu'envoyer `phone: ""` explicitement suffit (201, e-mail
bien reçu par le réglage `site.email`).

**Contourné côté front** (`server/api/bff/messages/public.post.ts`) : envoie
désormais `phone: ''` à chaque appel. **Ce qu'il faut, côté API** :
`'phone' => $inputs['phone'] ?? null,` (une ligne, comme le correctif déjà
appliqué à `lc_country_id`) — le contournement front reste inoffensif après
correction, pas la peine de le retirer.

## 19. ✅ Livré (back, `b9aa982`) et câblé : champ dédié « Points forts » (fiche école)

**Pas un bug côté front** — corrigé le 2026-08-31 : la fiche école
(`/destinations/{slug}/ecoles/{ecole}`, onglet « Points forts ») n'affichait
que le libellé du champ (littéralement « Points Forts »), jamais son contenu
réel. `School.details[]` est un mécanisme de champs additionnels
**génériques** (libellé + description libres, saisis par l'admin), pas un
champ dédié — l'admin utilise la convention `title: "Points Forts"` pour ce
qui doit apparaître dans cet onglet, mais rien ne garantit cette
orthographe/cette convention dans le temps (accent, casse, pluriel…). Le
front fait maintenant `details.find(d => d.title.trim().toLowerCase() ===
'points forts')`, tolérant sur la casse — mais une faute de frappe de
l'admin dans le libellé (« Point fort », « Points forts de l'école »…) fait
silencieusement disparaître le contenu de l'onglet, sans erreur nulle part.

**Suggestion** (remontée par le responsable) : un vrai champ dédié
`points_forts` (ou équivalent) sur `SchoolFile`/`School`, au même titre que
`description`/`subtitle`, plutôt que de dépendre d'une convention de nommage
dans un champ générique. Fiabilise l'onglet et évite qu'un renommage anodin
dans l'admin casse silencieusement l'affichage.

## 20. ✅ Résolu : `grade`/`duration` par formation + endpoint dédié (fiche école)

Écrit initialement le 2026-08-31 comme suggestion (chaque formation n'avait
que `title`/`description` côté back-office, un mock front devinait grade/
durée depuis le titre — retiré le même jour, `-` en repli). **Déjà résolu
au moment de l'écriture** : le commit `591cc9a` (Prosper, poussé sur
`staging` la veille) avait ajouté exactement ces deux champs **et** un
endpoint dédié, `GET /schools/{id}/formations` — la suite du point 12
ci-dessus (formations d'école) était donc déjà traitée sans qu'on le sache.

Câblé côté front le jour même :
- `server/api/bff/schools/[id]/formations.get.ts` (nouveau) : relaie
  l'endpoint dédié, adapté via `toFormations()` (déjà exportée).
- `schoolRepo.formations(schoolId, locale)`.
- `[school].vue` : l'onglet Formations vient de cet appel dédié, plus de
  `/all-data` — `School` (contrat) ne porte plus `formations` du tout.

**Piège rencontré en vérifiant** : juste après le push, la route répondait
encore avec la forme **paginée** de `GET /schools/{countryId}/{areaId}`
(route préexistante — `/schools/{n'importe quoi}/{n'importe quoi}` la
matchait aussi, y compris `/schools/{uuid}/formations`), signe que le
déploiement n'avait pas encore rattrapé le commit. Revérifié quelques
minutes plus tard : réponse correcte (`[{title, description, grade,
duration}]`). Si un futur endpoint fraîchement ajouté par le back-office
semble ignorer son propre code, revérifier après quelques minutes avant de
conclure à un bug plutôt qu'à un déploiement encore en cours.

## 21. ✅ Livré (back, `b9aa982`) et câblé : routes par slug pour la fiche école et la page offre

**Câblé le 2026-09-11.** La fiche école et la page d'offre de domaine lisent
désormais ces deux routes, plus `/all-data`. Les formations de la fiche,
qui partaient vers l'API sans cache à chaque visite, sont mises en cache
avec la même politique que le dump. Si l'une de ces routes tombe, le BFF
retombe sur le dump en cache.

**Correctif back-office associé (`2056ed0`)** : sur les slugs en double, la
route renvoyait la première traduction venue, donc parfois une autre école
que celle de la liste. Elle retient maintenant l'école active de plus petit
`id`, la règle de `dedupeBySlug`, et n'expose plus les écoles inactives.
Vérifié sur la recette : les 20 doublons ouvrent la même école que la liste.

**Ce que ça ne change pas** : le navigateur ne téléchargeait déjà pas le
dump, le BFF le garde en cache mémoire. Le gain est la fraîcheur des fiches,
la demi-seconde d'attente des formations en moins, et deux consommateurs du
dump en moins. Le dump reste nécessaire au menu, à l'accueil et aux listes.


Plan de priorité transmis par Prosper (par le responsable, 2026-08-31) pour
sortir la fiche école et la page offre de `/all-data`, dans l'ordre :

1. Fiche école → `GET /schools/{id}` + `GET /schools/{id}/formations` — 85 %
   du poids d'un coup. Formations déjà câblées côté front (point 20).
2. `/offres/[domaine]` → `GET /areas-of-studies/offer/{id}` — 13 % de plus.
3. Listes destinations/écoles → `GET /school-files` + `GET /schools/
   {countryId}/{areaId}` — déjà utilisé pour ce second endpoint.

**Ce qui bloque les points 1 et 2** : ces deux routes n'acceptent que
l'UUID — `SchoolAction::get()` fait `School::find($schoolId)`,
`OfferAction::get()` fait `Offer::find($offerId)`, aucune des deux ne
cherche par slug. Le front, lui, route ces deux écrans **par slug**
(`/destinations/{destSlug}/ecoles/{schoolSlug}`, `/offres/{offerSlug}`) —
un choix voulu pour des URL lisibles et partageables, à ne pas changer pour
router par UUID à la place (casserait les liens déjà partagés et le
référencement, ces deux écrans ayant un SEO réel — `useContractSeo`/
`useSchoolSchemaOrg`). Aucune route de résolution slug→UUID n'existe
aujourd'hui pour ni l'une ni l'autre ressource.

**Demande** : un petit endpoint de résolution par slug pour chacune des
deux ressources — par exemple :

- `GET /schools?slug={slug}` (ou `/schools/by-slug/{slug}`) → l'école
  complète directement (économise un aller-retour côté front, qui a de
  toute façon besoin de la fiche entière juste après).
- Pour l'offre, l'équivalent : `GET /areas-of-studies/offer/by-slug/{slug}`
  — ou si plus simple côté back-office, un moyen de la retrouver depuis le
  domaine d'études (l'offre est déjà rattachée à un `AreaOfStudy`).

Une fois ces deux résolutions disponibles, les deux écrans peuvent
abandonner `/all-data` en entier (pas seulement les formations).

**Décidé avec le responsable (2026-08-31)** : ne pas contourner côté front
en attendant (ex. faire transiter l'UUID via la navigation interne depuis
les pages de liste) — remonter le besoin à Prosper plutôt que maintenir un
contournement.

## 22. 🔴 Parcours cours de langue : étapes de checklist fictives après la planification (22.1 livré)

Analyse du parcours client complet (relu avec le responsable, 2026-09-01),
confronté au code front **et** back-office. Tout ce qui précède la
planification des séances fonctionne réellement (achat, paiement, e-mail de
confirmation, choix du professeur, réservation de créneau, rappel avant
séance, visio Zoom). À partir de là, trois maillons sont **fictifs** :

**1. Le test de niveau n'est jamais réellement déclenché pour une commande
de langue.** `ETestingAction::bookForOrder()` (réservation d'une évaluation
externe PT‑TESTS) existe et fonctionne, mais dans
`StripeWebhookController::handleCheckoutCompleted()` :

```php
if ($newStatus === OrderTrackingStatusEnum::VERIFIED && $order->service_type === Profilage::class) {
    ...->bookForOrder($order);
}
```

Filtré sur `Profilage::class` uniquement — jamais `Course::class`. Aucun
e-mail « passez votre test de niveau » n'est donc jamais envoyé pour une
commande de langue. Le modèle `Formula` (utilisé par les commandes `course`
comme par `profilage`) porte déjà les mêmes champs `etesting_type`/
`etesting_refs` : probablement réutilisable directement, à condition qu'une
formule de langue ait ce paramétrage renseigné en admin.

Symptôme révélateur côté checklist — `OrderChecklistStepEnum::courseSteps()`
marque `LEVEL_TEST` **« terminé » automatiquement à l'achat** :
```php
// Cours : inscription + test de niveau terminés à l'achat, "cours en cours" actif, reste à venir.
Course::class => [OrderChecklistStepEnum::courseSteps(), 3, 4],
```
Le pourcentage affiché côté front (`orderChecklistProgress`, câblé le
2026-08-31) est un reflet honnête de cette donnée — mais la donnée
elle-même compte un test jamais passé comme fait.

**2. `MIDTERM_EVALUATION` et `FINAL_CERTIFICATION` ne sont l'un ni l'autre
reliés à quoi que ce soit de réel.** Aucune notification n'existe pour
« résultat d'évaluation disponible » ni « certification disponible »
(`app/Notifications/` ne contient que paiement, rappel de séance, expiration
de cours, statut de vérification). Aucun mécanisme ne permet à l'équipe
Qiryna de déposer un résultat d'évaluation ou un certificat de fin de
formation contre une commande — voir point 23, ce besoin est commun aux
autres parcours.

**3. `mon-projet/langues/certification.vue` (front) est un mockup, pas un
écran incomplet.** `100%` codé en dur, 4 étapes toutes « done » codées en
dur, bouton « Voir mon rapport » sans action, page non paramétrée par
commande (pas de `courseId`/`orderId` dans la route). À reconstruire une
fois les points 1 et 2 réglés — inutile avant.

**Aujourd'hui, le seul chemin vers 100 %** : bascule manuelle par un employé
depuis le back-office (`Order/Edit.vue`, `OrderController::
updateChecklistItem`, déjà fonctionnel pour n'importe quelle étape) — rien
n'automatise `midterm_evaluation`/`final_certification`.

## 23. ✅ Livré (back, `dc38682`) : documents remis au client sur chaque commande — affichage front en attente

En vérifiant le point 22, le même trou se retrouve **à l'identique** sur
les autres parcours à checklist — pas la peine d'attendre une relecture
narrative de chacun, le code des checklists suffit à le confirmer :

- **Logement** (`OrderChecklistStepEnum::livingSteps()`) : `HOUSING_SHEET`
  (fiche logement), `NEIGHBORHOOD_SHEET` (fiche quartier) et
  `CONTRACT_SIGNED` (contrat signé) sont des étapes qui, par nature,
  devraient chacune livrer un document — recherché dans tout le code
  (front + back), **aucune des trois n'a de mécanisme de dépôt/consultation,
  seulement le libellé de l'étape**.
- **Admission école** (`schoolSteps()`) : `ADMISSION_OBTAINED` (dernière
  étape) — l'obtention d'une admission s'accompagne normalement d'une
  lettre d'acceptation ou d'un document équivalent délivré par l'école,
  aujourd'hui sans aucune place pour l'accueillir.
- **Langue** (`courseSteps()`) : rapport de test de niveau, certificat de
  fin de formation — voir point 22.
- **Orientation** : seul cas déjà résolu, mais par un mécanisme différent —
  `ETestingEvaluation`/`orientationEvaluationRepo.pdf()` sert des PDF
  **générés par le service externe PT‑TESTS**, pas déposés par un employé.
  Ne couvre donc que ce que PT‑TESTS produit lui-même, rien qu'un
  conseiller Qiryna voudrait ajouter à la main.

**Ce qui existe déjà et ne convient pas à ce besoin** :
`ClientPostPurchaseData`/`ClientDataController` est un mécanisme de dépôt
de documents, mais dans le sens **client → dossier** (pièce d'identité,
diplôme, certificat de langue *fourni par le candidat* pour son admission).
Le besoin ici est inverse : **Qiryna/l'équipe → client**, un document ou
résultat que le client doit recevoir/consulter, pas fournir.

**Suggestion** : un mécanisme générique par commande plutôt que quatre
solutions ad hoc — par exemple une table `order_deliverables` (ou un champ
JSON sur `Order`, au même modèle que `SchoolFile.stats`/`details`) avec au
minimum `order_id`, `label` (libellé libre ou lié à un `step_key` de
checklist), `type` (rapport, certificat, document), `file_path` ou
`external_url`, `delivered_at` — visible et gérable depuis `Order/Edit.vue`
côté admin, exposé en lecture par l'API pour l'espace client. Un seul
mécanisme, réutilisable pour la fiche logement, la fiche admission, le
rapport de langue et tout futur parcours à checklist.

**Sur la suite** : le responsable a proposé deux options — (a) attendre et
faire la même relecture de parcours client pour chacun des 3 autres
parcours existants avant d'élaborer un chantier back-office consolidé, ou
(b) avancer cas par cas. Vu que la vérification ci-dessus n'a demandé
qu'une relecture des checklists déjà en main (pas une nouvelle narration
complète par parcours), **cas par cas est déjà possible sans attendre** :
les besoins concrets par parcours sont listés ci-dessus, suffisants pour
lancer un chantier back-office unique et bien élaboré dès maintenant,
plutôt que quatre demandes séparées dans le temps.

## 24. ✅ Livré (2026-10-11) : verrou « test de niveau » avant planification (`/mon-projet/langues`), réel, par le LMS

**Ce qui est en place.** Le test de niveau se passe dans le LMS, application
à part (`qiryna-lms`). Le back-office (`staging`) expose l'état du test sur
chaque commande de langue et refuse toute réservation d'une commande non
testée. Le site ne parle jamais au LMS ; son contrat est décrit dans
`qiryna-backoffice/docs/lms-site.md`.

| Besoin | Côté site |
|---|---|
| État du test d'une commande | `Order.levelTest` (`level_test` de `/payment/list`) : `not_required`, `pending`, `completed`, avec `planningLocked`, `level`, `commercialLevel` |
| Heures non réservables | `UnplannedLesson.planningLocked` (`planning_locked` de `/user/plannings/unplanned`) : ces heures ne sont pas proposées |
| Entrer dans le LMS | `POST /api/bff/lms/sso` (relaie `POST /user/lms/sso`), appelé **au clic** par `useLmsEntry` : l'adresse ne vaut que 60 secondes et une seule fois |
| Retour du LMS | `mon-projet/langues/index.vue` relit l'état toutes les 4 secondes pendant une trentaine de secondes si un test ouvert depuis l'onglet est encore « à passer » |
| Réservation refusée | `planifier.vue` reconnaît le code `level_test_required` (400) et ramène à `/mon-projet/langues` |
| Session du LMS expirée | Page `/lms/entree` : nouvelle adresse d'entrée, puis redirection (connexion de Qiryna d'abord si besoin) |

**Ce que le site ne fait pas, volontairement** : aucun verrou reproduit (il
lit `planningLocked`, le serveur tranche), aucune traduction de niveau,
aucun secret. Un compte hors du mode pilote, ou un environnement où le
branchement est éteint, reçoit `not_required` : rien ne s'affiche et le
parcours reste celui d'avant.

**Reste à faire** : le lien « Mes cours » vers le tableau de bord du LMS
(`target: "courses"`), à poser quand les cours existeront dans le LMS et que
Kader aura dessiné son emplacement ; `mon-projet/langues/certification.vue`
est toujours une maquette (voir §22, point 3).

L'analyse d'origine est conservée ci-dessous pour mémoire.

### Constat d'origine (2026-09-02), résolu

**Demande produit (2026-09-02)** : sur `/mon-projet/langues`, l'accès aux
onglets « cours planifiés »/« à planifier » et au bloc « prochain cours » ne
doit s'ouvrir qu'une fois le test de niveau du client validé — jusque-là,
seule une carte « Votre test de niveau » avec un CTA doit s'afficher.

**Remis en front, mais purement cosmétique** (`mon-projet/langues/index.vue`,
`mockEtape`) : le CTA pose `?etape=2` dans l'URL, sans aucun appel API — état
non persisté (perdu au rechargement sans le paramètre), contournable en
éditant l'URL à la main. Réintroduit tel quel car **le point 22 a déjà établi
qu'aucune donnée réelle n'existe pour distinguer** un client qui a passé son
test de niveau de celui qui ne l'a pas passé : `ETestingAction::bookForOrder()`
n'est jamais déclenché pour une commande `Course` (filtré sur
`Profilage::class` uniquement), et `OrderChecklistStepEnum::courseSteps()`
marque `LEVEL_TEST` « terminé » automatiquement à l'achat, sans rapport avec
un test réellement passé.

**Ce qu'il faut pour remplacer ce mock par un vrai verrou** — reprend
exactement la correction déjà proposée au point 22 :
1. Débrider `StripeWebhookController::handleCheckoutCompleted()` pour
   déclencher `ETestingAction::bookForOrder()` aussi sur `Course::class` (pas
   seulement `Profilage::class`), à condition qu'une formule de langue porte
   bien `etesting_type`/`etesting_refs` en admin.
2. Exposer un statut réel et interrogeable côté client — soit via
   `GET /etesting/evaluations` (déjà utilisé côté orientation,
   `orientationEvaluationRepo`) filtré par commande, soit un champ dédié sur
   l'`Order`/le `Course` (`level_test_status` ou équivalent) si le test de
   niveau langue ne doit pas forcément passer par PT-TESTS.
3. Une fois ce statut réel disponible, `mockEtape` se remplace par une
   lecture de ce statut (`etat_eval`/équivalent) — le front sait déjà
   dériver un affichage à 3 états depuis ce genre de donnée (voir
   `mon-projet/orientation.vue`/`useOrientationData.ts`, même famille de
   problème côté profilage).

**Tant que ceci n'est pas fait** : le verrou actuel est un théâtre de
validation, pas un contrôle — n'importe quel client peut le contourner en
ajoutant `?etape=2` à l'URL. Acceptable temporairement sur demande explicite
du responsable, mais à ne pas présenter comme un vrai contrôle métier.

## 25. ✅ Livré (back, `0ee8fe0`) : logo clair/sombre et favicon administrables

**Câblé le 2026-09-11, logo clair et favicon seulement.** Une route BFF
`/branding` sert les deux URL, résolues par `app.vue` avant le rendu :
`AppLogo` affiche le logo administré, et les trois balises d'icône sont
remplacées par le favicon administré. Sans fichier téléversé, ou si l'image
ne charge pas, les fichiers statiques de `public/` restent. Les fichiers
téléversés en recette sont identiques octet pour octet aux nôtres : aucun
changement visuel. Le logo sombre attend le thème sombre de Kader, décision
du responsable. Le logo de la barre de navigation desktop
(`/img/desktop/logo-nav.png`) reste statique, il relève du desktop de Kader.


**Contexte (2026-09-04)** : le mode sombre est maintenant fonctionnel côté
front (`app/assets/css/main.css`, `theme.store.ts`). Un point reste bloquant :
le logo est une **image raster figée dans le dépôt**
(`AppLogo.vue` → `public/img/logo.webp`, wordmark noir sur fond transparent),
illisible sur fond sombre — aucune CSS ne peut « éclaircir » un texte déjà
cuit dans les pixels d'un PNG/WebP. Le favicon (`public/favicon.ico`, ajouté
le 2026-09-03) est dans la même situation : un fichier statique, jamais
administrable.

**Ce qu'il faut côté back-office** — trois champs image dans le bloc `site`
déjà existant (`Setting::key = 'site'`, le même mécanisme que
`name`/`email`/`phone` gérés par `SettingController`) :

| Champ | Rôle |
|---|---|
| `logo_light` | Logo affiché en thème clair (remplace l'actuel `logo.webp`) |
| `logo_dark` | Logo affiché en thème sombre — fond transparent, wordmark clair |
| `favicon` | Icône d'onglet — idéalement fournie en `.png` (multi-tailles) plutôt qu'`.ico`, plus simple à uploader/valider côté admin |

**Backend, par analogie avec `SettingController::homeUpdate()`** (seul
endroit du contrôleur qui gère déjà un upload de fichier — `og_image`,
`storeAs('photos/home_page/seo', …, 'public')`) : `SettingController::update()`
ne gère aujourd'hui que des valeurs texte fusionnées telles quelles
(`array_merge($existing, $value)`) — il faut lui ajouter le même traitement
`UploadedFile` que `homeUpdate()`, pour ces trois clés spécifiquement, avant
la fusion dans `site` (stocker le **chemin** retourné par `storeAs()`, pas le
fichier lui-même — supprimer l'ancien fichier au remplacement, comme
`homeUpdate()` le fait déjà pour `slides`/`steps`). Ajouter `logo_light`,
`logo_dark`, `favicon` à `SettingController::PUBLIC_SITE_FIELDS` (page
Paramètres générale, pas « Clés & Intégrations » — ce ne sont pas des
secrets).

**Admin (`resources/js/Pages/Setting/Index.vue`)** : `siteForm` n'a
aujourd'hui que des champs texte (`InputField`) — ajouter trois champs de
type fichier (image) pour `logo_light`/`logo_dark`/`favicon`, avec aperçu de
l'image actuelle comme le fait déjà `Setting/Home.vue` pour `og_image`.

**API publique** : exposer ces trois chemins dans la réponse de
`/all-data` → `settings.site` (déjà lu par `toSiteSettings()` côté front,
`app/core/adapters/common.adapter.ts:131`) — mêmes conventions que les
autres images du site (`Storage::disk('public')->url(...)`, voir
`SchoolResource`/`AreaResource`).

**Côté front, une fois ces champs disponibles** (pas encore fait, à la
charge du front une fois le backend prêt) :
- `SiteSettings` (contrat + `toSiteSettings()`) : ajouter `logoLight`,
  `logoDark`, `favicon` (repli sur `null` → `AppLogo.vue` garde
  `/img/logo.webp` en dur tant que rien n'est renseigné, comme aujourd'hui).
- `AppLogo.vue` : choisir `logoLight`/`logoDark` selon `useThemeStore().htmlAttr`
  résolu (pas juste `preference`, qui vaut aussi « système » — il faut la
  valeur **effective**, y compris quand elle vient de la media query, donc
  probablement `prefers-color-scheme` lu côté client en plus du store).
- Favicon : posé via `app.head.link` (`rel: 'icon'`), remplace l'actuel lien
  statique de `nuxt.config.ts`/`public/favicon.ico`.

**Pas bloquant pour la production** : le logo reste lisible en thème clair
(le mode par défaut), qui restera probablement le choix de la plupart des
visiteurs pour un moment — mais à faire avant de mettre le sélecteur de
thème en avant dans le produit.

## 26. ✅ Réglé dans le code (back-office `b299290`) : en-têtes de cache sur `/storage`

**Mise à jour du 2026-09-11.** Pas besoin de Plesk : Apache sert `/storage`
derrière nginx (ETag au format Apache), donc le `.htaccess` public du
back-office suffit, et il est déployé avec le code. Images de `/storage` :
`public, max-age=86400, stale-while-revalidate=604800` — un jour seulement,
car les réglages et les bandeaux d'accueil réécrivent encore une image sous
le même nom. En prime, les SVG de `/storage` reçoivent une
`Content-Security-Policy` sans script : ceux téléversés avant le nettoyage
du 2026-09-11 ne peuvent plus rien exécuter s'ils sont ouverts directement.
Côté front, l'optimiseur d'images reprend ce `max-age` (commit `ac4bcf1`,
qui corrige aussi le cache de `/_ipx`, bloqué à 60 s jusque-là).

Constat d'origine, conservé :


**Constat du 2026-09-11.** Les fichiers servis par
`admin.stage.qiryna.com/storage/**` — photos et logos d'écoles, logo et
favicon administrés, images d'offres — ne portent aucun `Cache-Control`,
seulement `ETag` et `Last-Modified`. Le navigateur applique alors une durée
de fraîcheur heuristique, puis revalide chaque image par une requête
conditionnelle. Sur mobile, chaque revalidation coûte un aller-retour, image
par image, alors que ces fichiers ne changent presque jamais sous la même URL.

**Ce qu'il faut, côté serveur (Plesk, nginx ou Apache)** : poser sur
`/storage/` un `Cache-Control: public, max-age=604800` au minimum — ce que
le front applique déjà à ses propres images (`routeRules` de
`nuxt.config.ts`). Aucune modification de code Laravel nécessaire.

## 27. ✅ Réglé dans le code (back-office) : jeton de retour de paiement

**Le défaut.** Sur iPhone, le client qui revenait de Stripe tombait sur l'écran
de connexion au lieu de sa confirmation — alors qu'il était forcément connecté
avant de payer, le parcours l'imposant. Android et ordinateur : rien à signaler.

**La cause, hors de notre code.** Le retour de Stripe est une navigation
**inter-site**, et le cookie de session ne fait pas toujours le voyage sur iOS :
prévention du pistage de Safari, ou parcours démarré dans le navigateur intégré
d'une application (Instagram, WhatsApp, Gmail), qui a son propre bocal à
cookies. Sur Android, les onglets personnalisés partagent celui de Chrome — d'où
un défaut visible seulement sur iPhone. Aucun réglage de cookie ne le corrige :
le nôtre est déjà `SameSite=Lax`, `Secure`, `httpOnly`, c'est-à-dire le plus
permissif qui reste sûr.

**Ce qui a été fait, côté back-office** (`PaymentController`, `Order`, migration
`2026_09_12_100000`) :

- `orders.payment_return_token` / `payment_return_token_expires_at` — seule
  l'**empreinte** du jeton est stockée, comme Sanctum le fait pour les siens ;
- l'URL de retour Stripe (premier paiement **et** relance) porte `&rt=<jeton>`.
  **Uniquement l'URL de retour Stripe** : ni les liens des e-mails
  (`MessageAction`), ni la journalisation, ni le parcours d'une offre gratuite
  — celle-ci ne quitte jamais le site, sa session est intacte ;
- `POST /api/payment/return-session` (publique, `throttle:20,1`) échange le
  jeton contre un jeton de session **du propriétaire de la commande**. Usage
  unique, une heure de validité, effacé à la première utilisation.

**Côté front** : `server/middleware/payment-return.ts` consomme `rt` avant tout
rendu, repose le cookie de session, puis redirige vers l'URL nettoyée — le jeton
ne reste ni dans la barre d'adresse, ni dans l'historique, ni dans un `Referer`.
Une session déjà valide n'est jamais remplacée ; un jeton refusé ne bloque rien
et le parcours retombe sur le comportement antérieur.

**Ordre de déploiement** : le back-office d'abord. Le front livré seul ne casse
rien — l'échange échoue en silence et le comportement reste celui d'avant.

## 28. ✅ Codé (back-office, `staging`) : formules de langue déclinées par niveau

**Le besoin.** Le parcours langue fait choisir un niveau (débutant,
intermédiaire, avancé) avant d'afficher les offres, et les offres montrées
dépendent de ce choix. Sur les maquettes reçues, les trois formules — Volta,
Ogooué, Zambèze — gardent nom, prix, heures, badge et prestations d'un niveau à
l'autre ; seul l'encart **« Votre objectif »** change (« Passer de A1 à A2.1… »,
« Décrocher l'IELTS 6.5… »).

**Le choix.** Pas neuf formules recopiées (prix et prestations dériveraient au
premier changement), mais trois formules et une déclinaison légère par niveau,
qui ne porte que ce qui varie.

**Ce qui a été ajouté** (migration `2026_09_13_100000`) :

- vocabulaire fixe, commun à toutes les langues : `beginner`, `intermediate`,
  `advanced` (`App\Enums\LanguageLevelEnum`) — libellés et icônes côté front ;
- `formula_translations.scope_label` : « Un palier », « Deux paliers et
  préparation d'examen » ;
- `formula_levels` : `level`, `status`, `position` — communs à toutes les
  langues ;
- `formula_level_translations` : `goal` — traduit comme le reste du
  back-office, une ligne par locale, saisi langue par langue depuis le
  sélecteur du formulaire. Bornes CECRL et examens visés, un temps prévus,
  retirés le jour même à la demande du responsable : l'objectif les dit déjà en
  toutes lettres (migration `2026_09_13_120000`) ;
- l'accroche de la carte (`description`) devient saisissable dans le formulaire
  des formules de cours : elle existait en base mais n'y était pas éditable.

**Contrat API** (`GET /courses`, `GET /courses/{slug}`) :

```json
{
  "available_levels": ["beginner", "intermediate"],
  "formulas": [{
    "title": "Volta",
    "description": "Débloquer ce qui vous freine, et le prouver.",
    "scope_label": "Un palier",
    "amount": 290,
    "nbr_hours": 55,
    "levels": [
      { "key": "beginner", "active": true,
        "goal": "Passer de A1 à A2.1 : tenir une conversation simple du quotidien" }
    ]
  }]
}
```

- `available_levels` : niveaux couverts par au moins une formule active de la
  langue, dans l'ordre d'affichage. **N'afficher que ceux-là** — pas de niveau
  sans offre derrière.
- `levels[].active: false` : déclinaison masquée au client (exposée pour que le
  back-office puisse la rééditer). **Le front filtre sur `active`.**
- Formule **sans aucune** déclinaison active : proposée à tous les niveaux,
  comme avant.

**Paiement** (`POST /payment/init`, `service_type: course`) : envoyer la clé du
niveau dans `options.level`. Si la formule est déclinée, le niveau doit en faire
partie, sinon **422**. La commande conserve `options.level` et
`options.level_goal` — de quoi afficher l'objectif dans le suivi et les
e-mails. L'ancien libellé libre
(« Débutant », « Beginner ») reste accepté et normalisé en clé : un front pas
encore mis à jour n'est pas bloqué dès que l'admin décline ses formules.

**Côté front — branché (2026-09-13)** :

- `/langues` : bloc « Quel est votre niveau actuel ? » sous la grille, limité
  aux `availableLevels` de la langue sélectionnée (`LevelCard`,
  `config/language-levels.ts`) ; absent pour une langue non déclinée ;
- le niveau voyage dans l'URL (`?niveau=`) : `/langues` → objectifs →
  `/offres/{slug}`, et revient avec les liens de retour ;
- `/offres/{slug}` : onglets « Où vous en êtes », paliers filtrés (un palier non
  décliné reste visible à tous les niveaux), encart « Votre objectif » et
  étiquette de portée sur la carte (`OfferTierCard`) ;
- paiement : `options.level` envoyé seulement si le palier propose ce niveau
  (`useCheckout`).

**Écartés pour l'instant** : prix ou produit Stripe par niveau (même prix sur
les maquettes, et la décision sur la source du prix est en attente) ; référence
E-Testing par niveau (le catalogue du prestataire n'a pas encore de test de
langue) — l'un comme l'autre s'ajouterait à `formula_levels` sans rien casser.

## 29. 🔴 Page destination desktop : trois manques de contenu côté back-office

Depuis le 2026-09-20, **un seul écran desktop sert toutes les destinations**
(`desktop-pages/destination.vue`, design de `/destinations/france`). Il est
alimenté par l'API : nom, accroche, image, statistiques, domaines, présentation
HTML, logos d'écoles. Les cinq écrans écrits pays par pays (France, Chine,
Canada, Angleterre, USA) ont été supprimés — ils affichaient d'ailleurs des
chiffres périmés (« 3 500+ établissements » côté front contre « 97+ » servi par
l'API pour la France, « 5e destination » contre « 7ème »). Les autres pays,
dont l'Allemagne, retombaient jusque-là sur la mise en page mobile.

Ne restent en dur que les illustrations (icônes de statistiques et de domaines,
absentes de l'API) et les quatre arguments rédigés pour les cinq pays d'origine.

Trois choses manquent pour que cet écran rende aussi bien que les cinq écrans
dessinés. Aucune ne bloque : l'écran s'adapte et masque ce qui est vide.

### 29.1 ✅ Réglé côté contenu : statistiques complétées

`SchoolFile.stats` accepte jusqu'à quatre paires valeur + libellé, sans
imposer ni l'une ni l'autre. L'Allemagne en a quatre, dont deux inutilisables :

Constaté le 2026-09-20 : l'Allemagne avait quatre entrées dont deux vides
(valeur sans libellé, et l'inverse). **Complété depuis côté back-office** — les
quatre paires sont servies (« 2800+ universités et collèges accrédités »,
« 380 000 étudiants internationaux », « 21e destination d'études dans le
monde », « 1 500 programmes de Bachelor/Master »), et l'écran les affiche
toutes.

Le garde-fou reste en place : le front n'affiche que les paires complètes,
`SchoolFile.stats` n'imposant ni valeur ni libellé. Rien à faire de plus.

### 29.2 Image de destination inexploitable en bandeau (contenu)

L'image de l'Allemagne est une capture d'écran (`capture-decran-2025-05-25-a-072957.png`,
1900×1640, à dominante blanche). Affichée en bandeau large (1728×480), elle ne
donne rien. **Action : téléverser une photographie large** (2000×800 environ,
sujet centré), comme pour les cinq pays dessinés.

### 29.3 ✅ Aucun manque : le champ existait, le front ne le lisait pas

**Erreur de ma part, corrigée le 2026-09-20.** J'avais demandé un champ
`highlights` par destination pour les quatre arguments illustrés. Il existe
depuis le 2026-08-14 (`school_file_translations.highlights`, migration
`2026_08_14_090000`), il est traduit, administrable dans Destination →
Modifier, exposé par `SchoolFileResource` et **servi pour les six
destinations**, quatre entrées chacune, titre + texte.

C'est le front qui l'ignorait : l'adaptateur ne le lisait pas et l'écran
affichait quatre textes écrits en dur, pays par pays — d'où l'impasse sur
l'Allemagne. Corrigé : `Destination.highlights` traverse désormais contrat,
adaptateur et écran, et les textes en dur ont été supprimés.

Deux autres champs sont servis et toujours ignorés par le front, à voir si on
les exploite : `subtitle` (sous-titre éditorial de la fiche) et `stats_note`
(note sous les statistiques). Leur contenu actuel en recette ressemble à du
remplissage (« c'est lorem, ipsum toujours ...vic » pour l'Allemagne) — à
arbitrer côté contenu avant de les afficher.

**Rappel de méthode** : relire l'API en entier avant de conclure qu'un champ
manque. Même erreur que celles listées dans
`feedback_reread_backend_before_concluding_gap`.

## 30. ✅ Codé (back-office, `staging`, `1a0db5f`) : images des sections de l'accueil bureau

L'accueil bureau illustre quatre sections — orientation, fiches écoles,
langues, hébergement — avec des fichiers livrés en dur dans le front
(`public/img/desktop/home/*-photo.*`) : les changer demandait un déploiement,
alors que le bandeau du hero, lui, était déjà administré.

Quatre colonnes ajoutées sur `home_pages` — `orientation_image`,
`schools_image`, `languages_image`, `housing_image` — **hors traduction** :
une photographie ne dépend pas de la langue, et un champ traduit obligerait
à la téléverser une fois par locale, au risque d'un écran vide en anglais.

`/api/home` et `/api/all-data` les exposent sous `homeData.section_images`,
URL absolue ou `null` :

```json
"section_images": {
  "orientation": "https://admin.stage.qiryna.com/storage/photos/home_page/sections/x.webp",
  "schools": null,
  "languages": null,
  "housing": null
}
```

Le formulaire `/cms/home` reçoit les quatre vignettes juste après
« Image du Hero ». Tant qu'aucune image n'est téléversée, le front garde le
visuel de la maquette : rien ne casse, l'écran change dès le premier envoi.

**À faire côté contenu** : téléverser les quatre visuels depuis `/cms/home`.

Deux correctifs au passage dans `SettingController::homeUpdate` :
`$homePage->save()` manquait, ce qui laissait l'observateur de cache jamais
déclenché sur une simple mise à jour de l'accueil ; et le remplacement d'une
image passe désormais par le disque `public` — `Storage::delete()` sans disque
vise `local` et n'effaçait donc jamais l'ancien fichier (même biais sur les
diapositives, les étapes et l'image Open Graph, non touchées ici).

## 31. ✅ Codé (back-office, `staging`, `59c1c00`) : newsletter, e-mail de confirmation fragile et uniquement en français

> Mise en œuvre le 2026-09-28 conformément aux points ci-dessous, avec 8 tests
> Pest (`tests/Feature/Api/NewsletterSubscriptionTest.php`). Écart : le
> paramètre de la notification s'appelle `lang` et non `locale`, car
> `Notification::$locale` existe déjà dans Laravel. En plus : `lang/fr.json`
> traduit le bas de message du gabarit de mail Laravel (« Si le bouton ne
> fonctionne pas... », « Cordialement »), ce qui profite aussi aux autres
> e-mails rendus en français. Reste à faire : `FRONT_URL` (31.3).

Le champ newsletter du pied de page desktop est branché depuis le 2026-09-28
(front `535a47b`) sur `POST /api/newsletter`. Le lien de l'e-mail revient sur
`FRONT_URL/newsletter-confirmation?token=...`, que le front traite
(`server/routes/newsletter-confirmation.get.ts` : validation du jeton via
`GET /api/newsletter-confirmation`, puis retour à l'accueil avec un avis).
Deux défauts restent côté back-office.

### 31.1 L'envoi n'est pas en file d'attente, et un échec bloque l'adresse

Aujourd'hui, dans `FrontendDataController::newsletter()` :

1. la validation `unique:newletters` refuse toute adresse déjà présente en
   base, **confirmée ou non** ;
2. la ligne est créée (`status = false`, `token` aléatoire) ;
3. `MessageAction::sendNewsletterConfirmation()` envoie l'e-mail **de façon
   synchrone** : `NewsletterConfirmationNotification` importe `ShouldQueue`
   mais ne l'implémente pas.

Si le SMTP échoue à l'étape 3, la requête part en 500 alors que la ligne existe
déjà. L'utilisateur voit une erreur, réessaie, reçoit « Cet email est déjà
utilisé », et ne reçoit jamais le lien : l'adresse est bloquée sans recours.

**À faire :**

- **Mettre l'envoi en file d'attente** :
  `class NewsletterConfirmationNotification extends Notification implements ShouldQueue`.
  Le worker existe déjà (`routes/console.php` : `queue:work --stop-when-empty
  --tries=3` chaque minute via `schedule:run`, `QUEUE_CONNECTION=database`).
  Un SMTP momentanément indisponible ne fait alors plus échouer la requête,
  et l'envoi est retenté 3 fois.
- **Ne refuser que les adresses confirmées.** Remplacer `unique:newletters`
  par une règle en deux temps :
  - adresse absente : création, comme aujourd'hui ;
  - adresse présente avec `status = false` (jamais confirmée) : **nouveau
    `token`**, mise à jour de `lang` avec la locale courante, **renvoi** de
    l'e-mail, réponse `201` identique à une première inscription ;
  - adresse présente avec `status = true` : `422` avec
    `responses.newsletter.taken`, comme aujourd'hui.

  Ainsi, un e-mail perdu (échec d'envoi, spam, lien expiré) se rattrape en se
  réinscrivant depuis le pied de page.
- **Ajouter la clé manquante** `responses.newsletter.unsaved`, utilisée par le
  contrôleur mais absente de `lang/fr/responses.php` et `lang/en/responses.php`
  (le client reçoit la clé brute).
- **Tests Pest** (avec `Notification::fake()`) :
  - première inscription → `201`, notification envoyée à l'adresse
    (`assertSentOnDemand`) ;
  - réinscription d'une adresse non confirmée → `201`, jeton changé,
    notification renvoyée ;
  - réinscription d'une adresse confirmée → `422` ;
  - la notification implémente `ShouldQueue`.

**Contrat inchangé pour le front** : `201` en cas de succès, `422` avec un
`message` traduit sinon. Aucune modification front nécessaire.

### 31.2 L'e-mail est rédigé en français seulement

`NewsletterConfirmationNotification::toMail()` écrit ses lignes en dur en
français, sans `->subject()` : l'objet affiché est alors celui que Laravel
déduit du nom de classe (« Newsletter Confirmation Notification »), en
anglais, quelle que soit la langue.

La langue de l'inscrit est pourtant connue : la colonne `newletters.lang` est
remplie avec `app()->getLocale()`, lui-même tiré de l'en-tête `lang` que le
front envoie à chaque appel (`LanguageMiddleware`). Le site est en `fr` ou `en`
(en-tête `lang: en` sur `/en/...`).

**À faire :**

- Passer la langue à la notification :
  `new NewsletterConfirmationNotification(email: $email, token: $token, lang: $saved->lang)`
  (même principe que `PostPurchaseDataCollectionNotification::$userLocale`).
  `sendNewsletterConfirmation()` reçoit donc la locale en plus.
- Dans `toMail()`, suivre le modèle déjà en place dans le projet
  (`PlanningReminderNotification`, `OrderVerificationStatusNotification`) :
  `$this->locale === 'fr' ? $this->toMailFrench() : $this->toMailEnglish()`,
  chacun avec **son `->subject()`**, sa salutation, son texte et le libellé
  de son bouton. Toute locale inconnue retombe sur le français.
  Proposition de textes :
  - FR : objet « Confirmez votre inscription à la newsletter Qiryna » ;
    « Bonjour, », « Merci de vous être inscrit à la newsletter Qiryna.
    Confirmez votre adresse pour recevoir nos conseils et bons plans. »,
    bouton « Confirmer mon inscription », puis « Si vous n'êtes pas à
    l'origine de cette demande, ignorez simplement cet e-mail. »
  - EN : subject "Confirm your Qiryna newsletter subscription" ; "Hello,",
    "Thank you for subscribing to the Qiryna newsletter. Confirm your address
    to receive our tips and deals.", button "Confirm my subscription", then
    "If you did not request this, you can simply ignore this email."
- **Lien** : garder le chemin **sans préfixe de langue** et porter la langue
  en paramètre, **seulement pour une locale autre que le français** :
  - FR : `FRONT_URL/newsletter-confirmation?token=XXX`
  - EN : `FRONT_URL/newsletter-confirmation?token=XXX&lang=en`

  Le front traite déjà `lang` (front, 2026-09-28) : après validation, il
  renvoie sur `/` ou `/en` avec l'avis dans la bonne langue. Ne **pas**
  utiliser `localizedPath()` ici : `/en/newsletter-confirmation` n'existe pas
  côté front.
- Test Pest : une inscription avec l'en-tête `lang: en` produit un e-mail dont
  l'objet est en anglais et dont le lien contient `&lang=en`.

### 31.3 Prérequis d'environnement

`FRONT_URL` doit être renseigné en recette et en production avec l'hôte du
front (`https://my.qiryna.com` ou `https://danube.qiryna.com` selon
l'environnement, puis `https://qiryna.com` à la mise en ligne). Sans cela, la
valeur par défaut `https://qiryna.com` s'applique, et le lien de confirmation
mène à un site qui n'est pas encore en ligne.

## 32. ✅ Codé (back-office, `staging`) : page destination entièrement administrable

Demande du responsable (2026-10-14) : 100 % des textes de la page destination
modifiables depuis l'admin, icônes comprises, et des mots du grand titre mis en
couleur par une syntaxe claire. Arbitrages : champs orphelins rangés sans
toucher au design, icônes choisies dans une bibliothèque, textes réglés par
pays avec repli sur le texte actuel, mots en couleur entre astérisques.

- **`school_file_translations.page_texts`** (JSON, traduit) : `heading`,
  `cta_label`, `domains_title`, `domains_text`, `why_title`, `schools_title`,
  `banner_title`, `banner_text`, `banner_button`, `trust[3]`. Servi par
  `SchoolFileResource` à forme fixe, `null` = texte des traductions du site.
  `heading` : « Étudier en \*France\* » met « France » en couleur
  (`app/utils/emphasis.ts`, même règle dans l'aperçu du formulaire).
- **`school_files.icons`** (JSON, non traduit) : `{stats[4], highlights[4],
  trust[3]}`, chacun `{picto, tint}` ou `null`. L'API ajoute l'`url` du SVG,
  servi par `GET /destination-icons/{picto}/{tint}.svg` (cache d'un an, URL
  versionnée par `config/destination_icons.php`). `null` = icône de la
  maquette. Bibliothèque : 51 pictogrammes Lucide × 8 teintes de la maquette.
- **Formulaire** Destination → Créer / Modifier réorganisé dans l'ordre de la
  page (bandeau, panneau des domaines, chiffres clés, « Pourquoi », engagements,
  écoles, encart final, référencement). « Titre » devient « Accroche » ;
  « Description » devient le texte pour Google (elle ne s'affiche pas sur la
  page). `subtitle` et `stats_note` retirés du formulaire, **données conservées**
  (l'enregistrement ne les écrase plus).
- **Front** : contrat `Destination.texts` / `.trust`, `icon` sur chaque
  statistique et atout ; desktop entièrement branché, mobile pour le titre des
  domaines et les icônes des chiffres. Un catalogue mis en cache par l'ancienne
  version (sans ces champs) garde simplement les textes par défaut.

Restent hors périmètre : les icônes des domaines (réglées dans la fiche de
chaque domaine d'études ; le desktop leur préfère les visuels de la maquette
pour les slugs connus) et le bandeau d'engagements mobile (`TrustStrip`, commun
à tout le site).

## 33. ✅ Codé (back-office, `staging`) : pages langue et logement administrables

Suite du §32, demandée le même jour : « la même chose dans la mesure du
possible pour la page d'une langue et pour la page logement ». Même principe,
réglé par élément (une langue, un pays du logement), avec repli sur l'existant.

- **Socle commun** : `App\Support\PageContent::SCHEMAS` décrit chaque page
  (textes, listes, blocs, zones d'icônes) ; validation, mise en forme et
  formulaire en découlent. La bibliothèque d'icônes devient commune
  (`config/page_icons.php`, 68 pictogrammes, `/page-icons/{picto}/{teinte}.svg` ;
  l'ancienne adresse `/destination-icons/…` reste servie).
- **Langue** (`courses`, `course_translations`) : pastille, grand titre,
  texte, 4 atouts + icônes, photo du bandeau, titre et phrase du panneau de
  niveau, libellés courts des 3 niveaux, bouton, phrase de confiance, note,
  titre des formules, titre et 4 étapes du parcours + icônes.
- **Logement** (`cost_of_livings`, `cost_of_living_translations`) : pastille,
  grand titre, texte, 3 chiffres + icônes (le premier compte les pays tant
  qu'il est vide), photo, 4 difficultés + icônes, méthode en 4 étapes +
  icônes, titre et phrase des formules (`{pays}` remplacé), 3 engagements +
  icônes, panneau des types (titre, phrase, 3 types + icônes, toujours liés
  au même `accommodation_type`), encart final + icône.
- **API** : `page_texts`, `icons` (avec `url`) et `hero_image` sur
  `CourseResource` et `CostOfLivingResource`. **Front** : `CourseSummary.page`
  et `LivingDestination.page` (`app/core/contracts/page-content.ts`), lus par
  `pageText()`, `pageListText()`, `pageIcon()` (`app/utils/page-content.ts`).
  Pages desktop seulement.

Restent hors périmètre : le contenu des formules (réglé dans chaque formule),
les quatre avatars et les étoiles de niveau de la page langue, les pages
mobiles.

## 34. ✅ Codé (back-office, `staging`) : pages formule d'accompagnement et orientation administrables

Demande du responsable (2026-10-24), sur le socle des §32 et §33
(`PageContent::SCHEMAS` : entrées `offer` et `orientation`). Les champs déjà
saisis dans les fiches, jusque-là ignorés par le desktop, sont branchés
d'abord ; les nouveaux champs ne couvrent que ce qui était écrit en dur.

- **Formule d'un domaine** (`offers`, `offer_translations`, page
  `/offres/{slug}`) :
  - existants désormais affichés : `badge_label` (pastille), `hero_image`
    (photo du bandeau), `items` (prestations « Ce qui est inclus » et carte
    de prix ; un astérisque affiche la note) ;
  - nouveaux : grand titre, sous-titre, titres de sections, note, 6 étapes,
    bouton, mention de paiement, encart ; icônes des prestations (10, par
    position, choisies à côté de chaque prestation), des étapes et de
    l'encart ;
  - « Description » devient le texte pour Google (elle n'apparaît pas).
- **Orientation** (`profilages`, `profilage_translations`, page
  `/orientation`) :
  - existantes désormais affichées : les catégories sociales (titre, texte,
    icône) forment le panneau « Votre sélection actuelle » ;
  - nouveaux : pastille, grand titre, texte, 3 chiffres, photo, titres des
    formules, ruban, 3 engagements, panneau, encart de garantie, encart de
    confiance ; icônes des chiffres, engagements et garantie ;
  - titre, description et « cover » du profilage, qui ne servaient qu'au
    référencement et au partage, sont renommés en conséquence.
- **Front** : `OfferPage.page`, `.badge`, `.includes`, `.audiences`
  (facultatifs). Pages desktop seulement.

**À reprendre côté contenu (recette)** : les prestations d'Ingénierie,
Classes Prépa, Architecture, Management, Science Politique et Médecine sont du
faux texte et s'affichent maintenant sur leur page ; Droit et MBA sont
propres. Les formules d'orientation (Profilage → Formules) gardent leurs
accroches de maquette.

## 35. ✅ Codé (back-office, `staging`) : images et pictos par thème

Écran **CMS > Images du site** : version claire et version sombre des images livrées avec le site, et version sombre des images de contenu (bannière de l'accueil, icônes de domaines, d'offres et de formules).

`/all-data`, `settings.site.theme_images` (objet vide si rien n'est téléversé) :

```json
{ "/img/hero-inscription.webp": { "light": null, "dark": "https://…/storage/photos/site_images/…webp" } }
```

La clé est l'adresse que le site emploie d'ordinaire : `/img/…`, ou l'URL du back-office pour une image de contenu. Renommer un fichier de `public/img` listé dans `config/site_images.php` (back-office) demande de changer les deux. Lu par `toSiteSettings` puis `resolveThemeImage` (`app/utils/theme-image.ts`).

## Pour mémoire — pas des écarts, aucune action requise

- **Prix professeur « à partir de »** (`docs/mon-projet-professeur-mocks.md`) :
  la maquette Figma elle-même affiche « - », conforme à l'absence de prix par
  professeur côté API (le prix est au niveau de la formule, pas du prof).
- **Pays / drapeau professeur** et **disponibilité** : résolus cette session
  (voir compte-rendu) — `country.name`/`country_flag` et le premier créneau
  libre de `plannings[]` sont réels et fiables, câblés dans
  `planning.adapter.ts` (`toTeacher`) et consommés par `professeur.vue` /
  `planifier.vue` via `app/utils/teacher-availability.ts`.
- **Bonus côté back-office** : en corrigeant les points 8/10/11, l'équipe
  backend a aussi trouvé et corrigé (commit `b218784`, `qiryna-backoffice`)
  un crash de création de créneau professeur sans date (même famille de bug
  — accès à une clé de tableau validée `nullable` sans repli). Pas demandé
  explicitement, trouvé par audit du pattern déjà connu — mentionné ici pour
  traçabilité, aucune action front associée.
