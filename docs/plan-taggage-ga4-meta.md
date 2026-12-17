# Plan de taggage — Google Analytics 4 et Pixel Meta

Document à destination de **Victor**.  
Relevé du **11 décembre 2026**, d’après le code actuel de `app` (événements branchés le 1er décembre).

Objectif : mesurer les campagnes (Meta Ads, Google Ads) et le site **sans double comptage**, avec le consentement cookies, et en distinguant les quatre parcours d’achat.

---

## 1. En une phrase

Les balises tournent **dans le site**, pas dans Google Tag Manager.  
GA4 et le pixel Meta reçoivent les mêmes moments clés (voir une offre, commencer à payer, acheter, s’inscrire, contact).  
Le back-office envoie aussi l’achat et l’inscription à **l’API Conversions Meta**, avec le **même identifiant** que le navigateur : Meta ne compte qu’une fois.

Ce plan décrit **ce qui est déjà envoyé**, **comment le lire dans les régies**, et **ce qu’il manque** pour un suivi de campagne fiable.

---

## 2. Architecture (déjà en place)

Pas de GTM. Deux scripts, plus le serveur :

| Outil | Où | Identifiant | Quand il se charge |
|---|---|---|---|
| **GA4** (`gtag.js`) | Navigateur | `settings.site.ga_id` dans le back-office (Clés & Intégrations) | Dès que l’ID est renseigné. Consent Mode v2 : **refus par défaut**, cookies seulement après accord « mesure d’audience ». |
| **Pixel Meta** (`fbevents.js`) | Navigateur | `settings.site.meta_pixel_id` | **Uniquement** si le visiteur accepte le **marketing**. Sinon le script n’est pas chargé (exigence CNIL). |
| **API Conversions Meta** | Back-office | Même pixel | Achat et inscription, dédoublonnés avec le navigateur. |

Le site ne pose pas les identifiants en dur. S’ils sont vides dans le back-office, **rien n’est chargé**.

**Recommandation :** garder ce schéma (pas de GTM pour l’instant). Ajouter GTM en plus = double envoi si on n’y prend pas garde.

---

## 3. Consentement cookies

Cookie `qiryna_cookie_consent`, 6 mois.

| Choix visiteur | GA4 | Pixel Meta | Clics pub (`gclid`, `fbclid`, `_fbp`, `_fbc`) envoyés au back-office |
|---|---|---|---|
| Tout accepter | oui | oui | oui |
| Mesure d’audience seule | oui | non | non |
| Marketing seul | non (sauf pings Consent Mode) | oui | oui |
| Tout refuser / pas encore choisi | non | non | non |

GA4 : Consent Mode v2 (`analytics_storage` = mesure, `ad_storage` / `ad_user_data` / `ad_personalization` = marketing).  
Meta : pas d’équivalent ; le pixel n’existe pas tant que le marketing n’est pas accepté.

**Conséquence campagnes :** un visiteur qui refuse le marketing n’apparaît pas dans le pixel. L’achat peut quand même remonter par l’API Conversions **si** le back-office a l’accord marketing au moment de la commande (champ `acquisition.marketing_consent`).

---

## 4. Attribution (d’où vient le visiteur)

À la **première page** de la visite, le site lit l’URL et la garde le temps de la session :

- campagnes : `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`
- clics pub : `gclid` (Google), `fbclid` (Meta)
- site de provenance (hors Qiryna et hors Stripe)
- page d’arrivée

Règle : **dernier clic campagne**. Une nouvelle campagne remplace la précédente.

Ces données partent au back-office à **l’inscription** et à **l’init du paiement** (`acquisition`).  
Si le visiteur arrive via une pub Meta, accepte les cookies plus tard, le cookie `_fbc` est quand même reconstitué à partir du `fbclid` gardé — sinon l’achat ne serait pas rattaché à l’annonce.

### Nommage UTM à imposer sur les pubs

| Paramètre | Valeur type Meta | Valeur type Google Ads |
|---|---|---|
| `utm_source` | `facebook` / `instagram` | `google` |
| `utm_medium` | `cpc` | `cpc` |
| `utm_campaign` | nom de la campagne Ads (identique des deux côtés) | idem |
| `utm_content` | nom de la créa / ad set | nom de l’annonce |
| `utm_term` | audience ou mot-clé | mot-clé |

Toujours laisser Meta et Google **ajouter tout seuls** `fbclid` / `gclid` (ne pas les retirer des URL).

---

## 5. Événements déjà envoyés

Tous passent par une seule fonction (`track`) : GA4 **et** Meta en même temps, seulement si le script correspondant est chargé (donc avec consentement).

### 5.1 Tableau maître

| Moment | Où sur le site | GA4 | Pixel Meta | Identifiant de déduplication | Une seule fois ? |
|---|---|---|---|---|---|
| Page vue | chaque navigation | **page vue automatique au 1er chargement seulement** (lacune SPA, voir §10) | `PageView` à chaque changement de page | — | non |
| Voir une page de formules | `/offres/{slug}` (écoles / domaines), `/orientation/formules`, `/logement/{pays}` | `view_item` | `ViewContent` | — | une fois par offre affichée |
| Cliquer « payer » (avant Stripe) | bouton de formule, mobile **et** desktop | `begin_checkout` | `InitiateCheckout` | — | à chaque clic (si le visiteur revient, nouvel envoi) |
| Paiement Stripe confirmé | `/paiement-reussi`, `/langues/…/paiement-reussi`, `/logement/paiement-reussi`, `/orientation/paiement-reussi` | `purchase` | `Purchase` | `purchase-{id commande}` | une fois par visite (recharger la page ne recompte pas) |
| Inscription e-mail confirmée (code) | `/inscription` | `sign_up` (`method: email`) | `CompleteRegistration` | `registration-{id compte}` | une fois par visite |
| Formulaire contact envoyé | `/reglages/contact` | `generate_lead` | `Lead` | — | à chaque envoi réussi |
| Commande à **0 €** | écran succès | **non envoyé** (volontaire : ce n’est pas un achat) | idem | — | — |

Les pages desktop d’offres (`/offres/…`, formules orientation, logement) passent par les mêmes pages : `view_item` / `ViewContent` partent bien.

**Exception :** sur `/langues` et `/langues?langue=francais` (desktop), on peut **payer directement** sans passer par `/offres/{langue}`. Dans ce cas : `begin_checkout` part, **pas** `view_item` / `ViewContent`.

### 5.2 Paramètres envoyés aujourd’hui

**Voir une offre** (`view_item` / `ViewContent`)

| Paramètre | Exemple | Sens |
|---|---|---|
| `item_id` / `content_ids` | `language-anglais` | `{type}-{slug}` |
| `item_name` / `content_name` | titre de l’offre | tel que le back-office |
| `item_category` / `content_category` | `language`, `domain`, `living`, `orientation` | type de parcours |
| `content_type` (Meta) | `product` | fixe |

**Commencer le paiement** (`begin_checkout` / `InitiateCheckout`)

| Paramètre | Exemple |
|---|---|
| `item_id` / `content_ids` | `language-anglais-{id formule}` |
| `item_name` | `Anglais - Everest` |
| `value` | montant en euros (ex. `950`) |
| `currency` | `EUR` |

**Achat** (`purchase` / `Purchase`)

| Paramètre | Exemple | Attention |
|---|---|---|
| `transaction_id` (GA4) | id de commande | sert à dédupliquer dans GA4 |
| `value` | `290` | montant réel, pas 0 |
| `currency` | `EUR` | |
| `item_id` / `content_ids` | `course` | **type de service back-office**, pas le slug. Valeurs vues : `course` (langue), et côté API souvent `areaofstudy`, `costofliving`, `profilage` (noms PHP). **Pas assez fin pour une pub « Anglais Everest ».** |
| `item_category` | même valeur | |

**Inscription** : `method: email` seulement (Google / Facebook / LinkedIn ne sont pas distingués).  
**Lead** : `subject` = sujet du message de contact.

---

## 6. Parcours à lire dans les régies

Les quatre tunnels d’achat. En gras : déjà mesuré.

### 6.1 Langues

```
/langues  →  /langues/{langue}/objectifs  →  /offres/{langue}  →  Stripe  →  paiement réussi
   (liste)         (objectif)                  view_item          begin_checkout     purchase
                                               ViewContent        InitiateCheckout   Purchase
```

Desktop français (`/langues?langue=francais`) : on saute souvent objectifs + `/offres` → **pas de ViewContent**.

### 6.2 Orientation

```
/orientation  →  /orientation/formules  →  Stripe  →  /orientation/paiement-reussi
                     view_item               begin_checkout         purchase
```

### 6.3 Logement

```
/logement  →  /logement/{pays}  →  Stripe  →  /logement/paiement-reussi
                   view_item         begin_checkout         purchase
```

### 6.4 École / domaine (accompagnement)

```
/destinations/…  →  /offres/{domaine}  →  Stripe  →  /paiement-reussi
                         view_item           begin_checkout         purchase
```

### 6.5 Compte

```
/inscription (e-mail + code)  →  sign_up / CompleteRegistration
/reglages/contact             →  generate_lead / Lead
```

Connexion, mot de passe oublié, newsletter, visio, Mon projet : **aucun événement** aujourd’hui.

---

## 7. Comment régler les conversions

### 7.1 Google Analytics 4

1. Admin → **Événements** : marquer comme **conversion** :
   - `purchase` (priorité 1)
   - `sign_up`
   - `generate_lead`
   - `begin_checkout` (micro-conversion, pas une vente)
2. Admin → **Paramètres de l’entreprise / devise** : EUR.
3. Lier **Google Ads** à cette propriété GA4, importer `purchase` (valeur = `value`).
4. Explorer → créer un **entonnoir** : `view_item` → `begin_checkout` → `purchase`, ventilé par `item_category`.
5. **DebugView** pour tester (extension GA Debugger, ou `?debug_mode=1` à ajouter plus tard).

Ne pas recréer ces événements dans GTM : ils partent déjà du site.

### 7.2 Pixel Meta (Gestionnaire d’événements)

1. Vérifier que le pixel ID du back-office = le pixel des pubs.
2. Événements standard à utiliser comme **conversion de campagne** :

| Objectif de pub | Événement | Fenêtre |
|---|---|---|
| Vente | `Purchase` | 7 j clic / 1 j vue (ou 1 j clic selon budget) |
| Inscription | `CompleteRegistration` | 7 j clic |
| Lead (contact) | `Lead` | 7 j clic |
| Optimisation haut de tunnel | `ViewContent` ou `InitiateCheckout` | 1 j clic |

3. Activer **API Conversions** (déjà prévue côté back-office) et contrôler que `eventID` = `purchase-{commande}` / `registration-{compte}` des deux côtés. Sans ça, Meta **double** les ventes.
4. Outil **Tester les événements** (navigateur + serveur) avant de lancer une campagne.
5. Catalogue produits : aujourd’hui `content_ids` à l’achat = type (`course`), **pas** un SKU de formule. Un catalogue Meta « une formule = un produit » **ne matcherait pas** tant qu’on n’enrichit pas l’événement (voir §10).

### 7.3 Google Ads (si campagnes Search / Demand Gen)

- Importer la conversion GA4 `purchase` (pas une balise Ads en plus sur le site).
- Enhanced conversions : pas encore envoyé (e-mail hashé). Possible plus tard via le back-office, pas en dur dans la page.

---

## 8. Ce qui manque pour une mesure vraiment efficace

Classé par impact. Rien de tout cela n’est bloquant pour *lancer* une pub « optimisation Purchase », mais ça fausse les lectures fines.

### P0 — à traiter avant de juger les campagnes

| Sujet | Pourquoi | Proposition |
|---|---|---|
| **Même ID GA4 recette et production** | Le trafic de test (my.qiryna.com, local) se mélange à qiryna.com. Les taux d’achat deviennent faux. | Deux propriétés : `G-…` prod, `G-…` recette. Ou un **flux** / filtre par hôte. Décision back-office. |
| **Achat trop pauvre** | On ne sait pas *quelle* langue / *quel* pays / *quelle* formule a été vendue, seulement le type (`course`, etc.). Impossible d’optimiser une pub « Français » vs « Logement Canada ». | Ajouter dans `purchase` : `item_id` = slug ou id de formule, `item_name` = nom, `item_category` = `language` / `living` / `orientation` / `domain`, `item_variant` = nom du palier. **Même chose côté API Conversions.** |
| **Pages vues GA4 en navigation interne** | GA4 ne rappelle pas `page_view` quand on change de page sans recharger (SPA). Le pixel Meta le fait. Les chemins GA4 sont sous-évalués. | Envoyer `page_view` (page_path, page_title) à chaque navigation, comme le pixel. |
| **ViewContent absent sur `/langues` desktop** | Le modèle de landing (dont `/langues?langue=francais`) paie sans `/offres/…`. Meta ne voit pas le haut du tunnel. | Appeler le même `view_item` / `ViewContent` dès que les formules s’affichent sur ces pages. |

### P1 — pour piloter les pubs par étape

| Sujet | GA4 | Meta | Où |
|---|---|---|---|
| Liste d’offres | `view_item_list` | `ViewContent` (liste) ou rien | `/langues`, `/destinations`, `/logement` |
| Objectif de langue | `select_content` (`content_type: language_goal`) | événement standard `CustomizeProduct` ou custom `SelectGoal` | `/langues/{langue}/objectifs` |
| Connexion | `login` | — (pas d’équivalent utile) | `/connexion` |
| Inscription sociale | `sign_up` `method: google\|facebook\|linkedin` | `CompleteRegistration` + `status` / method | aujourd’hui toujours `email` |
| Newsletter | `sign_up` `method: newsletter` **ou** événement `generate_lead` dédié | `Lead` ou `Subscribe` | pied de page |
| Fiche école | `view_item` `item_category: school` | `ViewContent` | `/destinations/{pays}/ecoles/{école}` |

### P2 — plus tard, pas pour le lancement ads

- Réservation visio / créneau (`Schedule`)
- Entrée LMS
- Ajout au panier (`add_to_cart` / `AddToCart`) : le site n’a pas de panier, le clic formule = déjà `begin_checkout`
- Recherche interne (s’il y en a une)
- `add_payment_info` : paiement chez Stripe, hors site

Ne **pas** inventer un `AddToCart` en plus de `InitiateCheckout` : ça doublerait l’étape unique « je clique pour payer ».

---

## 9. Règles pour ne pas casser la mesure

1. **Un seul envoi par conversion réelle** : achat et inscription déjà protégés (`trackOnce` + `eventID` Meta).
2. **Ne jamais recoller une balise GTM / pixel Ads** sur les mêmes pages sans retirer celles du site.
3. **Image ou pixel dans un e-mail** : hors sujet ici ; les e-mails Brevo ne doivent pas renvoyer `Purchase`.
4. **Commande gratuite** : ne pas la compter en `Purchase` (déjà le cas).
5. **Valeur** : toujours en **euros**, nombre (290), pas « 290 € ».
6. **Texte** : les noms d’événements GA4 / Meta restent en anglais (standard des régies). Les libellés du site restent en i18n FR/EN.
7. **Mobile et desktop** : un événement de parcours vaut pour les deux (déjà vrai pour checkout / achat / inscription). Toute nouvelle balise doit être posée dans le composable partagé, pas seulement dans un écran.

---

## 10. Contrôle qualité (avant une campagne)

Checklist à faire sur **qiryna.com** (prod) **et** sur recette, avec cookies **acceptés** :

1. Back-office : `ga_id` et `meta_pixel_id` renseignés, pixel = celui du compte pub.
2. Ouvrir le site en navigation privée → bannière cookies visible → refuser : **aucun** cookie `_ga` / `_fbp`.
3. Tout accepter → `_ga` et `_fbp` apparaissent.
4. Parcourir une formule → Stripe **test** → écran succès.
5. **GA4 DebugView** : `view_item` (si page `/offres`…), `begin_checkout`, `purchase` avec `transaction_id` et `value`.
6. **Meta Tester les événements** : `PageView`, `ViewContent` (selon page), `InitiateCheckout`, `Purchase` — l’achat doit arriver **navigateur + serveur** avec le **même** `eventID` (`purchase-…`). Si deux `Purchase` sans le même ID = double comptage.
7. Refuser le marketing, accepter la mesure : GA4 oui, pixel non.
8. Inscription e-mail : `sign_up` / `CompleteRegistration` avec `registration-{id}`.

---

## 11. Décisions demandées à Victor

1. **Deux propriétés GA4** (prod vs recette / local) ou un filtre hôte : aujourd’hui le même `G-…` mélange les environnements.
2. **Enrichir `purchase`** (slug + formule + parcours) **en même temps** dans le front et l’API Conversions — sinon les rapports Ads restent bloqués au type `course` / `profilage`.
3. **Confirmer l’API Conversions** en production (jeton, test event, déduplication). Sans elle, ne lancer que des campagnes au pixel navigateur (perte iOS / adblock).
4. **Ne pas installer GTM** tant que le plan ci-dessus n’est pas stable (risque de doublons).
5. **Objectifs de campagne par parcours** : une campagne Meta « Langues » doit optimiser `Purchase` **filtrée** (quand les paramètres seront riches) ou, en attendant, accepter que Meta mélange langues / logement / orientation.
6. Événements P1 (listes, objectifs langue, login, newsletter, fiche école) : à planifier ou à reporter après le lancement ads.

---

## 12. Fichiers concernés (pour l’équipe)

| Rôle | Fichier |
|---|---|
| Envoi GA4 + Meta | `app/utils/tracking.ts` |
| Pixel + PageView + consentement | `app/plugins/meta-pixel.client.ts` |
| GA4 + Consent Mode v2 | `app/plugins/analytics.client.ts` |
| Origine de visite | `app/plugins/attribution.client.ts`, `app/composables/useAttribution.ts` |
| Voir une offre | `app/composables/useTrackOfferView.ts` |
| Achat confirmé | `app/composables/useTrackPurchase.ts` |
| Clic payer | `app/composables/useCheckout.ts` |
| Inscription | `app/pages/inscription.vue` |
| Contact | `app/pages/reglages/contact.vue` |
| IDs back-office | `settings.site.ga_id`, `settings.site.meta_pixel_id` |

---

*Point projet du 1er novembre 2026 : « pas d’événements / pas de pixel » est **obsolète**. Le 1er décembre, pixel, GA4 conversions, attribution et API Conversions (déduplication) ont été branchés. Ce document décrit l’état réel au 11 décembre et le travail restant pour que les campagnes soient lisibles.*
