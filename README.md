# À tester

PWA pour iPhone et Android qui garde les recommandations qu'on te fait (**lieux**, **films et séries**, **livres et podcasts**) avec la personne qui te les a conseillées. On les retrouve par personne, par catégorie ou sur une carte. Chacun se connecte avec son e-mail et retrouve ses données sur tous ses appareils ; l'app fonctionne hors connexion et se synchronise au retour du réseau. HTML, CSS et JavaScript vanilla, sans étape de build, hébergé sur GitHub Pages ; comptes et données avec Firebase (forfait gratuit Spark).

Cahier des charges : [SPEC.md](SPEC.md) · Améliorations ergonomiques intégrées : [AMELIORATIONS.md](AMELIORATIONS.md)

## Fonctionnalités

- **Ajout rapide en un écran** (bouton + central) : catégorie pré-sélectionnée, le clavier s'ouvre quand on touche « Quoi », suggestions dès 3 caractères (lieux via Photon/OpenStreetMap, films et séries via TMDB, livres via Google Books, podcasts via iTunes), « Je suis devant » (position GPS et adresse), personnes récentes en un tap, sous-catégorie devinée, détection des doublons (« Déjà recommandé par Paul — ajouter Marie ? »), brouillon conservé.
- **Lieux** : carte sur fond vectoriel OpenFreeMap, sans clé ni compte (épingles colorées par sous-catégorie, groupes au-delà de 30, recadrage automatique, aperçu flottant, « Me localiser »), repli automatique sur les tuiles OpenStreetMap, zoom à un doigt comme dans Plans (toucher deux fois puis glisser), ou liste avec distances. Itinéraire au choix dans Plans, Google Maps ou Waze, ou directement dans l'app choisie en Réglages ; site web du lieu ou recherche en un geste.
- **Films et séries** : grille d'affiches 2:3, plateformes en France, par abonnement ou gratuites (JustWatch via TMDB), chacune ouvrant le film ou, à défaut, la page « Où regarder » de TMDB.
- **Livres et podcasts** dans un même onglet : puces Livres et Podcasts pour isoler un type et ouvrir ses genres, statuts adaptés (À lire, À écouter). Livres : couverture, auteur, année, pages, lien vers Google Books. Podcasts : pochette, épisode précis, « Ouvrir dans Podcasts ».
- **Personnes** : photo facultative (photothèque ou appareil photo, recadrage dans un cercle), nombre de recommandations, note moyenne, page avec « Ajouter une recommandation de… », renommer, couleur, fusionner, supprimer. La liste s'ouvre depuis Mon profil (2.8).
- **Contacts et envois** : pseudo choisi à l'inscription (au premier échange pour les comptes créés avant), contacts par pseudo exact ou par lien, avec l'accord des deux ; « Envoyer à… » sur chaque fiche, une conversation par personne avec tout ce qui a été envoyé et reçu (une reco refusée peut encore y être ajoutée), « Le dire à… » quand on note une reco reçue ; bloquer, signaler.
- **Mon profil** (dernier onglet depuis la 2.8) : photo, pseudo, nombre de coups de cœur, de contacts et de recos testées, demandes de contact. Ses contacts ouvrent la même page : « Coups de cœur » (jusqu'à 30 fiches choisies, avec sa note si on le veut, à ajouter en un toucher), nombre de contacts, photo si on le veut. Un cœur par personne (2.7) : le nombre pour tous, les noms parmi ses propres contacts.
- **Au hasard** (2.6) : un dé tire une fiche parmi ce qui reste à tester, avec les filtres en cours ; les lieux proches d'abord.
- **Bilan** (2.6), depuis le début, d'une année ou d'un mois : recos reçues et testées, préférés, meilleurs conseils, image à partager. Calculé sur l'appareil.
- **« Pas pour moi »** : écarte une recommandation sans la supprimer ; elle se retrouve dans sa rubrique, en fin de liste. Une étoile l'y range aussi (2.7).
- **Filtres** communs (personne, sous-catégorie, statut, ville, plateforme, favoris, note minimale) combinables, zone de la carte, compteur en direct, valeurs sans résultat grisées, puces retirables, recherche sans accents, tri ; tout est gardé dans l'URL et sur l'appareil.
- **Statuts** : balayage à gauche pour « testé » (note et avis facultatifs), à droite pour favori ; appui long pour les actions rapides ; annulation partout.
- **Compte** : création, connexion, mot de passe oublié, déconnexion (l'appareil efface alors tout ce qu'il gardait du compte). Données synchronisées entre appareils, cache local pour le hors-ligne.
- **Passage depuis la 1.x** : « Importer mes données locales » envoie l'ancien stockage de l'appareil dans le compte, sans doublons, vérifie que tout y est puis propose de vider l'ancien stockage.
- **Sauvegarde facultative** : export JSON par la feuille de partage (Enregistrer dans Fichiers, iCloud Drive), photos des personnes comprises ; import d'un fichier JSON par fusion, sans doublons.
- **Confort** : thèmes clair, sombre ou automatique (palette « Encre »), boutons ronds animés, respect de « Réduire les animations », cibles de 44 px, exemples chargeables et retirables en un geste.

## Déploiement sur GitHub Pages

Tous les chemins sont relatifs : l'app fonctionne servie depuis un sous-dossier.

1. Dans le dépôt : **Settings › Pages › Build and deployment** : *Deploy from a branch*, branche `main`, dossier `/ (root)`.
2. Ouvrir `https://<utilisateur>.github.io/Atester/` en HTTPS.

## Firebase (comptes et données)

Projet Firebase `athos-apps`, forfait gratuit Spark. La configuration web est dans `js/services/firebase.js` : elle est publique par nature, ce sont les règles qui protègent les données.

- **Authentication** : fournisseur « Adresse e-mail/Mot de passe » activé ; `athosjj.github.io` dans les domaines autorisés.
- **Firestore** (région Europe) : données sous `users/{uid}/apps/atester` (document de l'app, sous-collections `recommendations` et `persons`). Lecture utilisera `users/{uid}/apps/lecture`. Entre comptes : `usernames` et `profiles` (pseudos), `apps/atester` (`links`, `shares`, `reports`, `picks`, `likes`, `hearts`).
- **Règles** : contenu de [`firestore.rules`](firestore.rules), à coller dans Firestore Database › Règles, puis Publier. Elles valent pour tout le projet, Lecture comprise.
- **Index** (contacts et envois) : Firestore Database › Index › Composite, collection `shares`, champs `members` (tableau contient) puis `lastAt` (décroissant), portée Collection. Sans lui, l'app lit tous les envois au lieu des 60 derniers.
- **Clés d'API** : créées dans la console, un document par service avec un champ `apiKey` (chaîne). `config/tmdb` pour les films et séries, `config/googlebooks` pour les livres (la même clé sert à Lecture). Sans le document, la saisie se fait à la main.
- **Site des lieux** (facultatif) : document `config/osm`, champ `lookup` = `https://nominatim.openstreetmap.org/lookup`. À créer seulement après avoir lu les [règles d'usage de Nominatim](https://operations.osmfoundation.org/policies/nominatim/) : une demande par seconde au plus pour tous les utilisateurs réunis, pas de recherche au fil de la frappe ni de demandes en série, attribution visible, service à couper si on le demande (supprimer le document suffit). Sans ce document, la fiche propose « Chercher le site web ».

### Publier une mise à jour

1. Incrémenter `CACHE_VERSION` dans `sw.js` **et** `APP_VERSION` dans `js/config.js` (même numéro).
2. Vérifier : `node tools/check-sw.mjs` (tous les fichiers servis sont pré-cachés, versions identiques).
3. Pousser sur `main`. Au prochain lancement en ligne, l'app affiche « Nouvelle version disponible — Recharger ». Réglages › « Mise à jour » force la vérification.

La bêta (dépôt `atester-beta`, `/atester-beta/`) a exactement les mêmes fichiers : l'app reconnaît son adresse et lui donne sa propre session, ses caches et son numéro suivi de « bêta ». Publier une bêta, c'est recopier ses fichiers ici, puis rejouer les vérifications.

## Installation sur iPhone

1. Ouvrir l'URL dans **Safari** (l'app l'explique une fois au premier passage).
2. Partager › **Sur l'écran d'accueil**.
3. L'app s'ouvre en plein écran, on se connecte une fois, puis elle fonctionne hors ligne.

## Installation sur Android

1. Ouvrir l'URL dans **Chrome**, menu ⋮ › **Ajouter à l'écran d'accueil** › **Installer** (ou directement **Installer l'application**). Pas « Créer un raccourci » : le raccourci ouvre l'app dans Chrome, avec sa barre d'adresse.
2. Chrome installe l'app en quelques secondes. Elle apparaît dans la liste des applications ; selon le lanceur, il faut l'en faire glisser vers l'écran d'accueil.
3. L'app installée partage la session de Chrome : pas besoin de se reconnecter.

## Structure

```
index.html              coquille, écrans de lancement iOS
manifest.webmanifest    manifeste (chemins relatifs, sans « id » : chaque adresse a sa propre identité d'app)
sw.js                   service worker : coquille et SDK Firebase versionnés ; carte (style, polices, 500 tuiles) et pochettes (300) en cache
firestore.rules         règles de sécurité Firestore (à publier dans la console Firebase)
css/tokens.css          couleurs et thèmes clair / sombre
css/app.css             composants et animations
js/app.js               démarrage (connexion, synchronisation), thème, clavier iOS, mises à jour
js/router.js            routes par hash (#/lieux, #/reco/:id…)
js/config.js            catégories, sous-catégories par défaut, palettes, version
js/utils.js             texte, dates relatives, couleurs, stockage local
js/store/               synchronisation Firestore (cloud), recommandations, personnes, contacts et envois (social), profils (picks, pages), cœurs (hearts), bilan (recap), filtres, réglages, événements
js/services/            Firebase, compte, clés d'API, ancien stockage, Photon, sites des lieux, TMDB, liens des plateformes, mise à jour des fiches, Google Books, iTunes, sauvegarde, géolocalisation, carte, photos, clavier et viewport iOS, exemples, partage, HTTP
js/views/               connexion, Lieux, Films & séries, Livres & podcasts, Mon profil, contacts, fiches, Échanges, conversation, bilan, ajout, réglages
js/components/          barre d'onglets, onglets de texte, panneaux, filtres, cartes, contacts, envoi, coups de cœur, cœurs, « Au hasard », image du bilan, avatars, recadrage photo, itinéraire, notes, toasts, gestes, icônes
vendor/                 Leaflet 1.9, Leaflet.markercluster 1.5, MapLibre GL 6, maplibre-gl-leaflet (hors ligne, sans CDN ; le SDK Firebase vient du CDN officiel et est gardé par le service worker)
icons/                  icônes 64, 180, 192, 512, maskable, écrans de lancement, logos TMDB et Google
tools/                  make-icons.mjs, extract-icons.mjs, check-sw.mjs
```

## Crédits

Carte : données © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), fonds de carte [OpenFreeMap](https://openfreemap.org) (© [OpenMapTiles](https://www.openmaptiles.org/)), affichés avec Leaflet et MapLibre GL ; recherche de lieux Photon (komoot), sites des lieux Nominatim. Films et séries : [TMDB](https://www.themoviedb.org) ; cette application utilise TMDB et ses API mais n'est ni soutenue, ni certifiée, ni approuvée par TMDB (This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB) ; plateformes : JustWatch ; liens Netflix et Apple TV : Wikidata (CC0). Livres : Google Books. Podcasts : API iTunes Search d'Apple. Comptes et données : Firebase (SDK Apache 2.0). Icônes Lucide (ISC). Leaflet et Leaflet.markercluster (BSD / MIT), MapLibre GL JS (BSD-3) et maplibre-gl-leaflet (ISC), licences dans `vendor/`.
