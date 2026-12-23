# À tester — projets en cours et en attente

Le projet 1 est codé sur la bêta. Pour les autres, ne rien réaliser sans nouvelle demande.

## 1. Contacts, envois et conversations (codé sur la bêta en 2.3.0, revu en 2.4.0)

Demandes : octobre 2026 (« Envoyer à… », Reçues et Envoyées, blocage), retour à la personne qui a recommandé, puis décembre 2026 (« comme si on s'ajoutait, comme sur Instagram », messagerie ; puis tout au même endroit par personne, recos refusées à retrouver, pseudo à l'inscription). Ce que fait l'app : AMELIORATIONS.md §23 et §24.

**Décisions du 22 décembre 2026**

- Messages toujours rattachés à une reco, pas de discussion libre.
- Âge minimum : 15 ans, confirmé en choisissant son pseudo, donc à l'inscription pour les nouveaux comptes.
- Site des lieux par Nominatim : reste éteint.
- Conformité de base (projet 2), nom et adresse de contact : au moment de l'app du Play Store, pas sur la bêta.

**Ce qui reste**

1. Règles à publier dans la console : `firestore.rules`, en entier. Celles de la console, relevées le 22 décembre 2026, y sont intactes. 438 accès comparés avant et après : rien ne change pour À tester ni pour Lecture, hors des nouvelles collections.
2. Index à créer dans la console : collection `shares`, `members` (tableau contient) puis `lastAt` (décroissant), portée Collection. [Lien qui remplit tout](https://console.firebase.google.com/v1/r/project/athos-apps/firestore/indexes?create_composite=Cklwcm9qZWN0cy9hdGhvcy1hcHBzL2RhdGFiYXNlcy8oZGVmYXVsdCkvY29sbGVjdGlvbkdyb3Vwcy9zaGFyZXMvaW5kZXhlcy9fEAEaCwoHbWVtYmVycxgBGgoKBmxhc3RBdBACGgwKCF9fbmFtZV9fEAI), jamais essayé sur la vraie console.
3. Essai avec trois comptes de test, sur iPhone et Android.
4. Publication : recopier la bêta dans `Atester` (mêmes fichiers, `IS_BETA` s'éteint tout seul selon l'adresse).

Tant que les règles ne sont pas publiées, l'app répond « Les échanges ne sont pas encore ouverts » et tout le reste marche.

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

## 2. Conformité de base

Reportée à l'app du Play Store (décision du 22 décembre 2026).

- Page Confidentialité (elle doit nommer le responsable des données), conditions d'utilisation et mentions légales, accessibles depuis la connexion et les Réglages, avec une adresse de contact (exception à prévoir dans `sw.js`, qui répond `index.html` à toute navigation).
- Suppression dans l'app, avec le mot de passe : les données d'À tester seulement, ou le compte entier (partagé avec Lecture).
- Âge minimum confirmé à l'inscription, mot de passe plus solide (8 caractères de trois sortes au moins).
- Badge officiel d'Apple à côté des pochettes de podcasts.
- Hors code : registre des traitements (modèle simple de la CNIL), comptes inactifs depuis deux ans (prévenir, puis supprimer), fuite de données à signaler sous 72 heures.
- À fournir à ce moment-là : nom et adresse de contact. Âge minimum : 15 ans.

## 3. Application native et site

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
