# À tester — projets en cours et en attente

Le projet 1 est en ligne depuis la 2.5.1. Le projet 2 et le début du projet 3 sont sur la bêta (2.8.0). Pour le reste, ne rien réaliser sans nouvelle demande ; les nouveautés vont d'abord sur la bêta.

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

## 2. Profil et coups de cœur (sur la bêta depuis la 2.6.0, cœurs en 2.7.0, onglet « Mon profil » en 2.8.0)

Demandes : « des options de « recommandations publiques » sur le profil des personnes », puis « un compteur, comme un like sur Instagram », puis « l'onglet Personnes devrait devenir mon profil », avec les contacts comme des followers. Ce que fait l'app : AMELIORATIONS.md §27 à §29.

**Décision du 23 décembre 2026** : visibles par ses contacts seulement. La note est au choix de chacun, éteinte au départ.

**Données** (tout est nouveau, rien d'existant n'est modifié)

- `apps/atester/picks/{uid}` → `items` (texte JSON de 250 000 caractères au plus : 30 fiches au même format que l'`item` d'un envoi, avec `at` et `rating` si la note est montrée) et `at`. Un document par compte, donc une seule lecture par visite.
- `apps/atester/likes/{uid}` → `ids` (1 000 fiches aimées au plus), lu par ses contacts ; `apps/atester/hearts/{uid}` → `n` (fiche → nombre) et `last` (la dernière touchée), lu par les contacts de ce profil. Toujours écrits ensemble.
- `apps/atester/pages/{uid}` → `contacts` (leur nombre, jamais qui) et `photo` (40 000 caractères au plus) si son propriétaire la montre.
- Privé, dans `social` : `picks` (fiche → moment du choix), `showRatings`, `picksSeen` (contact → jusqu'où j'ai regardé), `sharePhoto`.

**Règles** : blocs `picks`, `likes`, `hearts` et `pages` de `firestore.rules`, à publier dans la console. Jamais lus en liste. Vérifiées sur l'émulateur : 336 contrôles au total, et 522 demandes comparées avant et après la 2.8.0, sans changement hors du nouveau bloc.

**Ce qui reste**

- Passer sur la version de base après essai.
- Ma photo dans la barre d'onglets, à la place de l'icône : idée, pas faite.
- Une page ouverte à tous par un lien viendrait après le site et la conformité (projets 4 et 5) : il faut alors modérer, traiter les signalements et protéger les mineurs.

## 3. Donner envie d'y revenir (idées du 23 décembre 2026)

Demande : « un système qui permet d'augmenter l'attractivité de l'app à l'usage ». Du plus simple au plus lourd ; les quatre premières ne demandent ni règle, ni serveur, ni forfait payant.

1. **Au hasard** : sur la bêta depuis la 2.6.0 (AMELIORATIONS.md §27).
2. **Bilan** : sur la bêta depuis la 2.6.0. Jugé maladroit, il s'ouvre depuis « testées » sur Mon profil depuis la 2.8.0.
3. **À côté de toi** : à l'ouverture de Lieux, les adresses à tester les plus proches en tête, sans avoir à choisir le tri « Distance ».
4. **Tes recos ont plu** : dans Échanges, combien de recos envoyées ont été testées et aimées (« Le dire à… » le fournit déjà).
5. **À voir ensemble** : ce que deux contacts veulent voir tous les deux (après le projet 2).
6. **Notifications** : le plus efficace pour faire revenir, mais il faut un serveur (forfait Blaze) ou l'app native.

Avis : ensuite la 4, qui se nourrit des profils et des envois. À éviter : points, classements et séries de jours, qui poussent à remplir l'app plutôt qu'à s'en servir.

## 4. Sécurité et hébergement (à préparer, demandes du 23 décembre 2026)

La liste à cocher de l'utilisateur est dans une page privée, « Guide Play Store ». Rien n'est encore codé pour ce projet.

**Où sont les choses**

- Les fichiers de l'app : GitHub Pages, gratuit, en HTTPS. Le code est public et ne contient aucun secret.
- Les comptes et les fiches : chez Google (Firebase). Aucun serveur à louer ni à entretenir. Les règles décident qui lit quoi, les mots de passe ne passent jamais par nous.

**Risques et parades**

| Risque | Parade | Prix |
| --- | --- | --- |
| Compte GitHub volé : on change l'app de tout le monde | Double authentification (en place, à vérifier sur les deux comptes), codes de secours gardés hors du téléphone | Gratuit |
| Compte Google volé : toute la base | Pareil | Gratuit |
| Mot de passe trop simple | L'app et Lecture exigent déjà 8 caractères à l'inscription. La même règle dans la console (Sécurité › Authentication › Paramètres) l'imposerait aussi hors des apps ; sans mise à jour forcée à la connexion | Gratuit |
| Robot qui crée des comptes ou lit en masse : le quota gratuit du jour est épuisé, la synchronisation s'arrête jusqu'au lendemain (9 h à Paris), sans facture. L'app garde les fiches du téléphone et envoie les changements ensuite | App Check sur Firestore, étapes plus bas : seule l'app est servie. Pour la connexion elle-même, il faut une option payante de Firebase | Gratuit |
| Données perdues (erreur dans une mise à jour, fausse manœuvre) | Aujourd'hui, « Exporter » dans les Réglages, compte par compte. Sauvegarde automatique de toute la base : forfait Blaze seulement | Quelques centimes |
| Clé Google Books recopiée (tout compte connecté peut la lire) | Dans la console Google Cloud (API et services › Identifiants), la limiter à deux adresses : `https://athosjj.github.io` et `https://athosjj.github.io/*`. Sans nom de dossier, car le navigateur ne transmet que le domaine (vérifié sur l'app et la bêta) ; vaut aussi pour Lecture. Y ajouter le nom de domaine le jour venu ; l'app Android aura sa propre clé. Clé TMDB : la remplacer dans Firestore en cas d'abus | Gratuit |
| Texte piégé reçu d'un autre compte | Déjà vérifié champ par champ et affiché comme du texte ; ajouter une politique de sécurité du contenu (CSP) dans `index.html` | Gratuit |
| Facture imprévue, une fois sur Blaze | Alerte de budget : elle prévient, elle ne coupe pas Firestore | Gratuit |

**App Check, dans l'ordre**

1. L'utilisateur crée une clé dans Google Cloud (projet athos-apps, Fraud Defense, l'ancien reCAPTCHA) : type Web, domaine `athosjj.github.io` et le futur domaine, sans compte de facturation (10 000 vérifications gratuites par mois).
2. Il la déclare dans Firebase (Sécurité › App Check) : app web, reCAPTCHA Enterprise, jeton de 7 jours. À tester, la bêta et Lecture partagent la même inscription : une seule clé suffit.
3. Code, d'abord sur la bêta : `initializeAppCheck` dans `js/services/firebase.js`, module ajouté à la liste SDK de `sw.js`, rien sur les émulateurs. Il colle la clé lui-même. Elle est publique par nature : exception à écrire alors dans CLAUDE.md, comme pour la configuration Firebase.
4. Ensuite, avec son accord, la version de base et Lecture. Regarder les chiffres deux semaines : presque toutes les demandes doivent être « vérifiées ».
5. Appliquer seulement quand la version de base, la bêta, Lecture et l'app Android (Play Integrity) envoient toutes leur jeton. Tout le reste est alors refusé, données comprises.

**Code public**

- Sans licence dans le dépôt, tous les droits sont réservés : on peut le voir et le dupliquer sur GitHub, pas le réutiliser. Une copie peut être retirée sur demande (DMCA). Le code d'un site reste lisible par ses visiteurs, même avec un dépôt privé.
- Du code écrit par une IA n'est protégé que pour ce qui vient des choix de l'auteur (rapport du CSPLA, juillet 2026), à prouver : garder les échanges, les captures et les versions. e-Soleau de l'INPI : 15 €, 5 ans, prouve une date.
- Dépôt privé : sur le forfait gratuit de GitHub, le site s'arrête ; GitHub Pro (environ 4 $ par mois) le garde. Sinon Cloudflare Pages, avec le nom de domaine. L'app Android ira dans un dépôt privé dès le départ.
- Ce fichier se lit aussi : le déplacer dans un dépôt privé si l'utilisateur le demande (l'historique garde les anciennes versions).

**Hébergement**

- Rester sur GitHub Pages tant que l'app est gratuite. Ses limites : pas d'activité commerciale, environ 100 Go par mois (une installation ou une mise à jour pèse 0,7 Mo).
- Avec un nom de domaine, deux hébergeurs gratuits à cette taille, certificat compris. Cloudflare Pages : se branche sur le dépôt GitHub, publie à chaque envoi comme aujourd'hui, trafic illimité (conseillé). Firebase Hosting : même console que les données, 10 Go par mois, puis le site s'arrête jusqu'au mois suivant.
- Les données ne déménagent pas : seule l'adresse change. Ce que cela demande à chacun est au projet 6.

**Ordre conseillé**

1. Maintenant : clé Google Books limitée au site, règle des 8 caractères dans la console, clé App Check.
2. Avant d'ouvrir l'app à plus de monde : App Check (dans Lecture aussi) et CSP, d'abord sur la bêta.
3. Avec le site : nom de domaine, hébergeur, pages de confidentialité (projet 5).
4. Avec Blaze (app native, notifications) : sauvegardes automatiques, alerte de budget.

Sources : [limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [visibilité d'un dépôt](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility), [licences](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/), [Firebase Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing), [App Check, clé](https://firebase.google.com/docs/app-check/recaptcha-keys), [App Check, web](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider), [App Check, appliquer](https://firebase.google.com/docs/app-check/enable-enforcement), [sauvegardes Firestore](https://firebase.google.com/docs/firestore/backups), [budgets](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills). Relevées le 23 décembre 2026.

## 5. Conformité de base

Reportée à l'app du Play Store (décision du 22 décembre 2026), que l'utilisateur pense commencer fin janvier 2027.

- Page Confidentialité (elle doit nommer le responsable des données), conditions d'utilisation et mentions légales, accessibles depuis la connexion et les Réglages, avec une adresse de contact (exception à prévoir dans `sw.js`, qui répond `index.html` à toute navigation). Conditions acceptées avant de publier ou d'envoyer quoi que ce soit.
- Suppression dans l'app, avec le mot de passe, et par une page web (exigée par Google Play) : les données d'À tester seulement, ou le compte entier (partagé avec Lecture). Penser au pseudo, au profil, aux contacts, aux envois, et à `picks`, `likes`, `hearts` et `pages`.
- « Signaler » : possible dans une conversation, à ajouter sur les profils (photo, coups de cœur).
- Âge minimum confirmé à l'inscription, mot de passe plus solide (8 caractères de trois sortes au moins) : changer d'abord les messages des deux apps, puis la règle dans la console.
- Badge officiel d'Apple à côté des pochettes de podcasts.
- Hors code : registre des traitements (modèle simple de la CNIL), comptes inactifs depuis deux ans (prévenir, puis supprimer), fuite de données à signaler sous 72 heures, signalements à lire et décisions à expliquer.
- À fournir à ce moment-là : nom et adresse de contact. Âge minimum : 15 ans.

**Réponses aux formulaires de Google** (à relire une fois l'app codée)

- Catégorie « Style de vie » (« Social » ajoute les règles de protection de l'enfance) ; public 16-17 ans et 18 ans et plus ; pas de publicité ; contenu échangé entre utilisateurs ; accès limité, avec un compte de test.
- Sécurité des données, obligatoire : e-mail, identifiant du compte, pseudo. Au choix : recos, notes, avis, noms et photos des personnes, sa propre photo (vue par ses contacts s'il le veut), messages, position (« Je suis devant » enregistre l'endroit exact dans la fiche ; la recherche d'adresses envoie une position arrondie à un kilomètre environ).
- Le texte des recherches part chez TMDB, Google Books, Apple et Photon, sans le compte : à déclarer aussi, par prudence. Firebase est un prestataire, ce n'est pas un partage au sens de Google.

## 6. Application native et site

Prévue dans un mois environ (23 décembre 2026) ; les 12 testeurs sont trouvés. Ne rien coder avant la demande.

**Décidé**

- Une vraie application, recodée, pas le site embarqué.
- Budget possible : 10 € par mois. Il faudra un site avec son nom de domaine.

**À trancher**

- Outil pour les données : Firebase ou autre, à l'étude. Avis donné : garder Firebase (hors ligne inclus sur Android et iPhone, gratuit à cette échelle, comptes et Lecture déjà dessus, notifications Android par FCM dans tous les cas). Supabase : hors ligne à ajouter, 25 $ par mois après le forfait gratuit.
- Nom définitif : il fixe le domaine et l'identifiant de l'app sur le Play Store, qui ne change plus ensuite. « À tester » décrit ce que fait l'app : l'INPI peut le refuser comme marque (190 € pour une classe).
- Région de la base Firestore : à lire dans l'onglet Données, elle ne se change plus.

**À prévoir**

- Un seul code pour Android et iPhone (React Native avec Expo) : comptes, données et règles gardés, écrans réécrits.
- Notifications : forfait Blaze pour Cloud Functions (plafond de dépense possible ; pour Firestore, une alerte seulement).
- Changement d'adresse : chacun réinstalle l'app et se reconnecte, les fiches restent dans Firestore. Laisser à l'ancienne adresse une dernière version qui indique la nouvelle, sinon le service worker garde l'ancienne. Ajouter le domaine aux domaines autorisés d'Authentication, et à la clé Google Books si elle est limitée par site.
- Site : présentation, confidentialité, suppression du compte, liens d'invitation qui ouvrent l'app (fichiers de vérification à la racine du domaine).

**Google Play, dans l'ordre** (compte personnel ; compter cinq semaines entre l'app terminée et sa sortie)

1. Compte : 25 $ une seule fois, pièce d'identité et carte au nom légal, téléphone Android pour la vérification. Déclaration « non-commerçant » tant que l'app est gratuite et sans publicité : seuls le nom, le pays et l'e-mail de l'app sont publics.
2. App : Android 16 (API 36) au moins, Play Integrity pour App Check, compte de test toujours ouvert pour Google, icône de 512 px, bannière de 1024 × 500, deux à huit captures, nom de 30 caractères au plus.
3. Test fermé : 12 testeurs inscrits 14 jours d'affilée, chacun avec un téléphone Android et un compte Google. En prévoir trois de plus.
4. Demande d'accès à la production (questionnaire en trois parties), puis dernier contrôle. Google annonce 7 jours ou moins par contrôle, le plus souvent.
5. Gratuite à la sortie, elle ne pourra plus devenir payante à l'achat. Payante ou avec publicité : TMDB demande un accord écrit, GitHub Pages ne convient plus, l'adresse et le téléphone deviennent publics.

**Avant de publier sur les stores**

- App Store : l'app doit apporter plus que le site (notifications, partage, widget), sinon refus probable ; compte de démonstration.
- Remplacer le serveur public de Photon, réservé aux recherches très occasionnelles.
- Synchronisation par différences : aujourd'hui chaque ouverture relit toutes les fiches (forfait gratuit : 50 000 lectures par jour, Lecture comprise).

Sources : [compte](https://support.google.com/googleplay/android-developer/answer/6112435?hl=fr), [statut de commerçant](https://support.google.com/googleplay/android-developer/answer/17594752?hl=fr), [12 testeurs](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr), [suppression du compte](https://support.google.com/googleplay/android-developer/answer/13327111?hl=fr), [contenu des utilisateurs](https://support.google.com/googleplay/android-developer/answer/9876937?hl=fr), [Sécurité des données](https://support.google.com/googleplay/android-developer/answer/10787469?hl=fr), [niveau d'API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=fr). Relevées le 23 décembre 2026, par extraits.
