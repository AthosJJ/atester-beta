# À tester — projets en cours et en attente

Le projet 1 est en ligne depuis la 2.5.1. Le projet 2 et le début du projet 3 sont sur la bêta (2.7.0). Pour le reste, ne rien réaliser sans nouvelle demande ; les nouveautés vont d'abord sur la bêta.

## 1. Contacts, envois et conversations (en ligne depuis la 2.5.1)

Demandes : octobre 2026 (« Envoyer à… », Reçues et Envoyées, blocage), retour à la personne qui a recommandé, puis décembre 2026 (« comme si on s'ajoutait, comme sur Instagram », messagerie ; puis tout au même endroit par personne, recos refusées à retrouver, pseudo à l'inscription). Ce que fait l'app : AMELIORATIONS.md §23 et §24. Règles publiées dans la console en décembre 2026 (`firestore.rules`), celles d'avant y sont intactes.

**Décisions du 22 décembre 2026**

- Messages toujours rattachés à une reco, pas de discussion libre.
- Âge minimum : 15 ans, confirmé en choisissant son pseudo, donc à l'inscription pour les nouveaux comptes.
- Site des lieux par Nominatim : reste éteint.
- Conformité de base (projet 5), nom et adresse de contact : au moment de l'app du Play Store, pas sur la bêta.

**Ce qui reste**

- Index facultatif tant qu'il y a peu d'envois (sans lui, l'app les lit tous au lieu des 60 derniers) : collection `shares`, `members` (tableau contient) puis `lastAt` (décroissant), portée Collection. [Lien qui remplit tout](https://console.firebase.google.com/v1/r/project/athos-apps/firestore/indexes?create_composite=Cklwcm9qZWN0cy9hdGhvcy1hcHBzL2RhdGFiYXNlcy8oZGVmYXVsdCkvY29sbGVjdGlvbkdyb3Vwcy9zaGFyZXMvaW5kZXhlcy9fEAEaCwoHbWVtYmVycxgBGgoKBmxhc3RBdBACGgwKCF9fbmFtZV9fEAI), jamais essayé sur la vraie console.

**Données** (tout est nouveau, rien d'existant n'est modifié)

- `usernames/{pseudo en minuscules}` → `{ uid }` et `profiles/{uid}` → `{ pseudo }` : jamais l'e-mail.
- `apps/atester/links/{uid1_uid2}` (comptes triés) → `members`, `by` (qui a demandé), `state` (`pending` ou `accepted`), `pseudos`, `at`. Supprimé quand on refuse, retire ou bloque.
- `apps/atester/shares/{id}` → `kind` (`reco` : à découvrir ; `avis` : ce qu'on a pensé d'une reco), `members` (expéditeur puis destinataire), `item`, `text`, `added`, `thread` (100 messages au plus : `by`, `text`, `rating`, `at`), `at`, `lastAt`, `lastBy`. Un seul document par envoi : une lecture suffit pour tout afficher.
- `item` : catégorie, sous-catégorie, titre, lien, détails publics en JSON de 6 000 caractères au plus. La liste des champs permis (`PUBLIC` dans `js/store/social.js`) sert à l'envoi et à la réception.
- `apps/atester/reports/{id}` → signalement avec copie de la conversation. L'app les écrit, ils ne se lisent que dans la console.
- Privé, déjà couvert par la règle actuelle : `users/{uid}/apps/atester/blocks/{uid}`, et dans le document de l'app `terms` (âge confirmé), `pseudoDue` (inscription à terminer, effacé avec le pseudo) et `social` (`pseudo`, `contacts` : compte → personne, `blocked`, `dismissed`, `seenAt`, `seen`). Aucun champ nouveau sur les fiches ni les personnes : les versions plus anciennes les réécrivent en entier.

**Règles** : bloc « Échanges d'À tester » de `firestore.rules`. Vérifiées sur l'émulateur : 181 contrôles avec trois comptes, un intrus et un compte neuf ; chaque condition retirée une à une fait échouer un contrôle, sauf trois doubles sécurités.

**Limites connues**

- Un envoi fait hors ligne puis refusé par le serveur (contact retiré entre-temps) disparaît de la conversation sans message.
- Annuler « Testé » ne retire pas ce qui a déjà été dit au contact.
- Supprimer une reco d'une conversation la retire chez les deux, avec ses messages ; l'app prévient avant.
- « Plus anciens » peut s'afficher dans une conversation alors que rien de plus ancien n'existe avec cette personne ; il disparaît après la recherche.
- Les messages ne sont pas chiffrés de bout en bout : ils se lisent dans la console.

## 2. Recos sur le profil (sur la bêta depuis la 2.6.0, cœurs depuis la 2.7.0)

Demandes : « des options de « recommandations publiques » sur le profil des personnes », puis « un compteur, comme un like sur Instagram ». Ce que fait l'app : AMELIORATIONS.md §27 et §28.

**Décision du 23 décembre 2026** : visibles par ses contacts seulement. La note est au choix de chacun, éteinte au départ.

**Données** (tout est nouveau, rien d'existant n'est modifié)

- `apps/atester/picks/{uid}` → `items` (texte JSON de 250 000 caractères au plus : 30 fiches au même format que l'`item` d'un envoi, avec `at` et `rating` si la note est montrée) et `at`. Un document par compte, donc une seule lecture par visite.
- `apps/atester/likes/{uid}` → `ids` (1 000 fiches aimées au plus), lu par ses contacts ; `apps/atester/hearts/{uid}` → `n` (fiche → nombre) et `last` (la dernière touchée), lu par les contacts de ce profil. Toujours écrits ensemble.
- Privé, dans `social` : `picks` (fiche → moment du choix), `showRatings`, `picksSeen` (contact → jusqu'où j'ai regardé).

**Règles** : blocs `picks`, `likes` et `hearts` de `firestore.rules`, à publier dans la console. Jamais lus en liste. Vérifiées sur l'émulateur : 294 contrôles au total, et 501 demandes comparées avant et après, sans changement hors de ces blocs.

**Ce qui reste**

- Passer sur la version de base après essai.
- Une page ouverte à tous par un lien viendrait après le site et la conformité (projets 4 et 5) : il faut alors modérer, traiter les signalements et protéger les mineurs.

## 3. Donner envie d'y revenir (idées du 23 décembre 2026)

Demande : « un système qui permet d'augmenter l'attractivité de l'app à l'usage ». Du plus simple au plus lourd ; les quatre premières ne demandent ni règle, ni serveur, ni forfait payant.

1. **Au hasard** : sur la bêta depuis la 2.6.0 (AMELIORATIONS.md §27).
2. **Bilan** du mois ou de l'année : sur la bêta depuis la 2.6.0.
3. **À côté de toi** : à l'ouverture de Lieux, les adresses à tester les plus proches en tête, sans avoir à choisir le tri « Distance ».
4. **Tes recos ont plu** : dans Échanges, combien de recos envoyées ont été testées et aimées (« Le dire à… » le fournit déjà).
5. **À voir ensemble** : ce que deux contacts veulent voir tous les deux (après le projet 2).
6. **Notifications** : le plus efficace pour faire revenir, mais il faut un serveur (forfait Blaze) ou l'app native.

Avis : ensuite la 4, qui se nourrit des profils et des envois. À éviter : points, classements et séries de jours, qui poussent à remplir l'app plutôt qu'à s'en servir.

## 4. Sécurité et hébergement (à préparer, demande du 23 décembre 2026)

**Où sont les choses**

- Les fichiers de l'app : GitHub Pages, gratuit, en HTTPS. Le code est public et ne contient aucun secret.
- Les comptes et les fiches : chez Google (Firebase). Aucun serveur à louer ni à entretenir. Les règles décident qui lit quoi, les mots de passe ne passent jamais par nous.

**Risques et parades**

| Risque | Parade | Prix |
| --- | --- | --- |
| Compte GitHub volé : on change l'app de tout le monde | Double authentification, codes de secours gardés hors du téléphone | Gratuit |
| Compte Google volé : toute la base | Pareil | Gratuit |
| Mot de passe trop simple | L'app exige déjà 8 caractères à l'inscription. La même règle dans la console (Authentication › Paramètres) l'imposerait aussi hors de l'app ; vérifier d'abord que Lecture l'accepte | Gratuit |
| Robot qui crée des comptes ou lit en masse : le quota gratuit du jour est épuisé, la synchronisation s'arrête jusqu'au lendemain (9 h à Paris), sans facture. L'app garde les fiches du téléphone et envoie les changements ensuite | App Check sur Firestore (reCAPTCHA Enterprise, 10 000 vérifications gratuites par mois) : seule l'app est servie. À coder et à essayer sur la bêta. Il vaut pour tout le projet Firebase : l'activer seulement quand Lecture l'a aussi et que chaque téléphone est à jour, sinon ils n'ont plus accès à leurs données. Pour la connexion elle-même, il faut une option payante de Firebase | Gratuit |
| Données perdues (erreur dans une mise à jour, fausse manœuvre) | Aujourd'hui, « Exporter » dans les Réglages, compte par compte. Sauvegarde automatique de toute la base : forfait Blaze seulement | Quelques centimes |
| Clé Google Books recopiée (tout compte connecté peut la lire) | Dans la console Google Cloud (API et services › Identifiants), la limiter à deux adresses : `https://athosjj.github.io` et `https://athosjj.github.io/*`. Sans nom de dossier, car le navigateur ne transmet que le domaine (vérifié sur l'app et la bêta) ; vaut aussi pour Lecture. Y ajouter le nom de domaine le jour venu. Clé TMDB : la remplacer dans Firestore en cas d'abus | Gratuit |
| Texte piégé reçu d'un autre compte | Déjà vérifié champ par champ et affiché comme du texte ; ajouter une politique de sécurité du contenu (CSP) dans `index.html` | Gratuit |
| Facture imprévue, une fois sur Blaze | Alerte de budget : elle prévient, elle ne coupe pas Firestore | Gratuit |

**Hébergement**

- Rester sur GitHub Pages tant que l'app est gratuite. Ses limites : pas d'activité commerciale, environ 100 Go par mois (une installation ou une mise à jour pèse 0,7 Mo).
- Avec un nom de domaine, deux hébergeurs gratuits à cette taille, certificat compris. Cloudflare Pages : se branche sur le dépôt GitHub, publie à chaque envoi comme aujourd'hui, trafic illimité (conseillé). Firebase Hosting : même console que les données, 10 Go par mois, puis le site s'arrête jusqu'au mois suivant.
- Les données ne déménagent pas : seule l'adresse change. Ce que cela demande à chacun est au projet 6.

**Ordre conseillé**

1. Maintenant : double authentification sur GitHub et Google, clé Google Books limitée au site.
2. Avant d'ouvrir l'app à plus de monde : App Check (dans Lecture aussi) et CSP, d'abord sur la bêta.
3. Avec le site : nom de domaine, hébergeur, pages de confidentialité (projet 5).
4. Avec Blaze (app native, notifications) : sauvegardes automatiques, alerte de budget.

Sources : [limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/), [Firebase Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing), [App Check](https://firebase.google.com/docs/app-check), [sauvegardes Firestore](https://firebase.google.com/docs/firestore/backups), [budgets](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills). Relevées le 23 décembre 2026.

## 5. Conformité de base

Reportée à l'app du Play Store (décision du 22 décembre 2026).

- Page Confidentialité (elle doit nommer le responsable des données), conditions d'utilisation et mentions légales, accessibles depuis la connexion et les Réglages, avec une adresse de contact (exception à prévoir dans `sw.js`, qui répond `index.html` à toute navigation).
- Suppression dans l'app, avec le mot de passe : les données d'À tester seulement, ou le compte entier (partagé avec Lecture).
- Âge minimum confirmé à l'inscription, mot de passe plus solide (8 caractères de trois sortes au moins).
- Badge officiel d'Apple à côté des pochettes de podcasts.
- Hors code : registre des traitements (modèle simple de la CNIL), comptes inactifs depuis deux ans (prévenir, puis supprimer), fuite de données à signaler sous 72 heures.
- À fournir à ce moment-là : nom et adresse de contact. Âge minimum : 15 ans.

## 6. Application native et site

En attente (décision du 22 décembre 2026) : d'abord les échanges sur la bêta.

**Décidé**

- Une vraie application, recodée, pas le site embarqué.
- Budget possible : 10 € par mois. Il faudra un site avec son nom de domaine.

**À trancher**

- Outil pour les données : Firebase ou autre, à l'étude. Avis donné : garder Firebase (hors ligne inclus sur Android et iPhone, gratuit à cette échelle, comptes et Lecture déjà dessus, notifications Android par FCM dans tous les cas). Supabase : hors ligne à ajouter, 25 $ par mois après le forfait gratuit.
- Nom définitif : il fixe le domaine et l'identifiant de l'app sur le Play Store, qui ne change plus ensuite.
- Région de la base Firestore : à lire dans l'onglet Données, elle ne se change plus.

**À prévoir**

- Un seul code pour Android et iPhone (React Native avec Expo) : comptes, données et règles gardés, écrans réécrits.
- Notifications : forfait Blaze pour Cloud Functions (plafond de dépense possible ; pour Firestore, une alerte seulement).
- Changement d'adresse : chacun réinstalle l'app et se reconnecte, les fiches restent dans Firestore. Laisser à l'ancienne adresse une dernière version qui indique la nouvelle, sinon le service worker garde l'ancienne. Ajouter le domaine aux domaines autorisés d'Authentication, et à la clé Google Books si elle est limitée par site.
- Site : présentation, confidentialité, suppression du compte, liens d'invitation qui ouvrent l'app (fichiers de vérification à la racine du domaine).

**Avant de publier sur les stores**

- Google Play : 12 testeurs pendant 14 jours, formulaire Sécurité des données, lien web de suppression du compte, catégorie « Style de vie » plutôt que « Social ».
- App Store : l'app doit apporter plus que le site (notifications, partage, widget), sinon refus probable ; compte de démonstration.
- Remplacer le serveur public de Photon, réservé aux recherches très occasionnelles.
- Synchronisation par différences : aujourd'hui chaque ouverture relit toutes les fiches (forfait gratuit : 50 000 lectures par jour, Lecture comprise).
