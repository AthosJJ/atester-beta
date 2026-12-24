# À tester — améliorations ergonomiques intégrées à la V1

Le descriptif (`SPEC.md`) est suivi dans son intégralité. En l'analysant, plusieurs points pouvaient ralentir l'usage au quotidien ou rester ambigus. Voici ce qui a été ajusté, et pourquoi.

## 1. Ajout rapide : viser 5 secondes plutôt que 10

| Dans le descriptif | Dans l'app | Pourquoi |
| --- | --- | --- |
| Étape 1 « Catégorie » sur un écran à part quand l'ajout ne part pas d'un onglet | Un seul écran : trois boutons ronds en haut de la feuille, catégorie pré-sélectionnée (onglet courant, sinon la dernière utilisée) | Aucun écran intermédiaire, le clavier s'ouvre toujours directement sur « Quoi » |
| Bouton Enregistrer désactivé tant qu'il manque un champ | Bouton estompé mais touchable : un tap le fait vibrer et indique ce qui manque (« Qu'est-ce qu'on t'a conseillé ? », « Indique qui te l'a conseillé ») | Un bouton grisé sans explication est la première source de blocage dans un formulaire |
| Position du bouton non précisée | « Ajouter » en pied de feuille, dans la zone du pouce, et collé au-dessus du clavier quand il est ouvert | Enregistrer d'une main |
| Taper un prénom inconnu propose « Créer » | La personne n'est créée qu'à l'enregistrement ; les suggestions tolèrent accents et fautes légères (« Paulo » propose « Paul ») | Pas de personne orpheline si l'on annule, et moins de fusions à faire ensuite |
| — | Brouillon conservé 30 min si la feuille se ferme par erreur (glissement, tap sur le fond) ; la croix annule vraiment | Même logique que l'app Lecture |
| Date « aujourd'hui par défaut » | Raccourcis « Aujourd'hui » et « Hier » au-dessus du sélecteur de date | Le cas le plus fréquent après « aujourd'hui » |
| Sous-catégorie devinée pour les lieux et les films | Aussi pour les podcasts (genres Apple Podcasts) et les documentaires (genre TMDB) | Un tap de moins |
| Sans réseau ou sans clé : pas de suggestions | La raison s'affiche discrètement (« hors ligne : saisie libre », « sans clé TMDB : saisie libre ») | On sait que ce n'est pas un bug |
| Clé TMDB | Clé v3 ou jeton de lecture v4 acceptés, lien direct vers la page TMDB où la créer, bouton « Tester la clé » | Les deux formats sont proposés par TMDB |
| Après l'ajout : retour à l'onglet + « Ajouté · Voir » | La nouvelle carte pulse ; un lieu est centré sur la carte avec son aperçu ouvert ; si les filtres le masquent : « Ajouté (masqué par tes filtres) » ; depuis la fiche d'une personne, on y reste | On voit tout de suite où l'élément a atterri |
| Doublon : « Ajouter Marie à cette recommandation » | Idem, et « ce qu'on m'en a dit » est ajouté avec le prénom ; si la personne y est déjà : « Déjà dans ta liste » + « Voir la fiche » | Évite une proposition absurde (s'ajouter soi-même) |

## 2. Listes, filtres et navigation

- **Recherche repliée dans un bouton rond** : le champ s'ouvre d'un tap (clavier ouvert) et libère environ 50 px pour la carte et les listes.
- **Barre compacte au défilement** (titre et bouton Filtres) : les filtres restent à portée sans remonter.
- **Ligne « 12 lieux · Plus récent ⌄ »** au-dessus des listes (jusqu'à la 2.4.0, voir section 25) : le nombre de résultats et le tri sont visibles et à un tap (le descriptif ne situait pas le tri).
- **Un seul état de statut** : le contrôle « À voir / Vu / Tout » et la section Statut du panneau pilotent le même filtre ; le statut par défaut ne gonfle pas le badge du bouton Filtres ; chaque segment affiche son compteur.
- **Rangée de puces utile** : seules les sous-catégories qui contiennent au moins un élément y figurent.
- **Panneau de filtres en direct** : la liste bouge derrière pendant qu'on coche ; le fermer en glissant garde la sélection.
- **Balayage dans les deux sens** : à gauche « testé » (ou « remettre à tester » si c'est déjà fait), à droite « favori », avec couleur et icône ; une astuce l'expliquait une fois (jusqu'à la 2.4.0).
- **Appui long** sur une carte ou une affiche : menu d'actions rapides (le balayage est peu pratique dans une grille d'affiches).
- **Annulation partout** : statut, « Pas pour moi », suppression d'une recommandation ou d'une personne.
- Toucher l'onglet actif remonte en haut ; l'app se rouvre sur le dernier onglet utilisé, avec ses filtres.

## 3. Carte

- **Aperçu flottant non bloquant** : on peut toucher une autre épingle ou déplacer la carte sans le fermer. En plus d'« Itinéraire » et « Voir la fiche », un bouton rond « Testé » (pratique quand on est sur place).
- **Compteur « 5 lieux · 1 sans position »** posé sur la carte : les lieux à localiser ne sont pas oubliés ; un tap ouvre la liste.
- **Groupes colorés** : l'anneau d'un groupe reprend les couleurs des sous-catégories qu'il contient.
- **Bouton « Recadrer »** en plus de « Me localiser » ; revenir sur l'onglet conserve le cadrage choisi.
- **Distances** affichées dès que la localisation est déjà autorisée, sans jamais la demander au lancement.
- En édition, on peut aussi **toucher la mini-carte** pour placer un lieu qui n'a pas encore de position.

## 4. Fiches

- **Action principale dans la zone du pouce** (« Marquer comme testé ») et favori en bouton rond ; modifier et le menu « … » en haut.
- **Fiche personne façon fiche contact iOS** : boutons ronds « Ses lieux », « Ajouter », « Photo », « Plus ». La fusion propose d'abord les prénoms proches ; une suppression impossible propose directement la fusion.
- **Partager** une recommandation (feuille de partage iOS) depuis le menu « … ».

## 5. Données

- **Exemples proposés dès le premier lancement** (état vide), et retirables en un geste sans toucher aux vraies données.
- **Import « Fusionner » sans aucun doublon**, y compris quand le même film ou le même lieu a été saisi séparément sur deux appareils (identifiants différents) : les personnes sont réunies.
- **Rappel de sauvegarde actionnable** : le bandeau contient directement le bouton « Exporter ».
- La clé TMDB n'est jamais exportée.

## 6. Design et confort

- **Boutons ronds et animations** : boutons à ressort, bulle qui suit l'onglet actif, bouton + en relief, épingles qui tombent sur la carte, cartes qui apparaissent en cascade, coche animée et confettis quand on marque comme testé, retour haptique sur iOS 18+. Tout est coupé si « Réduire les animations » est activé.
- **Contraste automatique** : icône blanche ou sombre selon la couleur de la sous-catégorie (le miel de « Boulangerie » ne permet pas le blanc).
- **Barre d'état sans bande** : le fond de l'app monte jusqu'en haut de l'écran ; iOS écrit l'heure en noir en thème clair et en blanc en thème sombre (voir la version 1.1 ci-dessous).
- **Cibles d'au moins 44 × 44 px** partout (zones de toucher étendues autour des petits boutons), textes de saisie à 16 px.
- **Écrans de lancement iOS** et icône dédiée (bulle « on m'a conseillé » + coche « testé »).

## 7. Écarts techniques assumés

- Modules ajoutés à la structure prévue : `js/utils.js`, `js/store/settings.js` (table `meta`), `js/services/{http,geo,map,demo}.js`, `js/views/{content-tab,empty}.js`, `js/components/{reco-actions,swipe,celebrate}.js`, et `tools/` (icônes, contrôle du service worker).
- Seul le cache de la coquille est purgé à chaque version : les tuiles et les affiches déjà vues restent disponibles hors ligne après une mise à jour.
- `#/ajout` ouvre la feuille d'ajout par-dessus l'onglet de la catégorie (c'est un panneau, pas une page).
- Grand titre à 30 px au lieu de 28 px (en police arrondie jusqu'à la 1.3, en police système depuis la 1.4, comme le prévoit le descriptif).

## 8. Version 1.1 : ajustements demandés après essai

| Dans le descriptif | Dans l'app | Pourquoi |
| --- | --- | --- |
| Accent unique terracotta `#E07A5F` | Palette « Encre » : boutons pleins encre (texte crème), touches de corail `#E8846A` (onglet actif, icônes, liens) ; en sombre, boutons crème. Icône et écrans de lancement recolorés | Le terracotta en aplat paraissait lourd ; l'encre garde le caractère chaleureux avec plus de légèreté |
| `apple-mobile-web-app-status-bar-style` : `black-translucent` | `default`, avec `theme-color` crème en clair et brun nuit en sombre : plus de bande colorée, la couleur du fond continue jusqu'en haut | Demande explicite : pas de bande en haut. Sur un iPhone où l'app est déjà installée, la retirer puis la réinstaller peut être nécessaire pour qu'iOS prenne le nouveau réglage |
| Tuiles `tile.openstreetmap.org`, filtre CSS en mode sombre | Fonds CARTO, « Couleurs douces » ou « Épuré » au choix, sombre en thème sombre. **Remplacés en 1.2** : CARTO exige désormais une clé (voir section 9) | Carte plus épurée et plus lisible sous les épingles |
| « Itinéraire » ouvre Plans | Feuille « Itinéraire avec… » : Plans, Google Maps ou Waze ; Réglages › Itinéraire permet de choisir une app par défaut (le bouton ouvre alors directement cette app) | On ne peut pas savoir quelles apps sont installées ; chaque choix est un lien universel (l'app s'ouvre si elle est là, son site sinon) |
| Avatar : initiales sur la couleur de la personne | Photo facultative : touche l'avatar (pastille appareil photo) ou le bouton rond « Photo » de sa fiche, choisis dans la photothèque ou prends une photo, puis recadre (glisser, pincer ou curseur de zoom) dans un cercle. La photo apparaît partout où la personne apparaît ; « Retirer » s'annule. La couleur reste utilisée pour ses étiquettes | Reconnaître les gens d'un coup d'œil |
| Format d'export : `id`, `name`, `color`, `isMe`, `createdAt` | Champ facultatif `photo` (JPEG carré de 320 px en data URL, environ 30 Ko) ; `schemaVersion` reste à 1. À l'import, une photo invalide est ignorée ; en fusion, une personne sans photo reprend celle de la sauvegarde | La sauvegarde reste complète ; une ancienne version de l'app ignore simplement ce champ |

Autres points de cette version :

- Le cache des tuiles change de nom (`a-tester-tiles-carto`) : les anciennes tuiles OpenStreetMap sont purgées à la mise à jour.
- L'aperçu de la carte, une fois fermé, ne dépasse plus derrière la barre d'onglets.
- Nouveaux modules : `js/services/photo.js` (préparation, contrôle et affichage des photos), `js/components/photo-crop.js` (recadrage), `js/components/directions.js` (choix de l'app d'itinéraire).

## 9. Version 1.2 : carte sans clé, barre d'onglets stable

| Dans le descriptif | Dans l'app | Pourquoi |
| --- | --- | --- |
| Tuiles `tile.openstreetmap.org`, filtre CSS en mode sombre (CARTO en 1.1) | Fonds vectoriels **OpenFreeMap** (données OpenStreetMap, gratuits, sans clé ni compte) dessinés par **MapLibre GL** sous les épingles Leaflet : « Couleurs douces » (style Liberty, par défaut), « Épuré » (Positron) dans Réglages › Carte et itinéraire, « Dark Matter » en thème sombre. Libellés en français quand OpenStreetMap les connaît (« Londres », « Allemagne »), commerces et restaurants du fond retirés pour laisser la place à nos épingles (stations de transport gardées) | CARTO affiche maintenant « API KEY REQUIRED » sans clé, et il fallait éviter de créer un compte. Le vectoriel reste net à tous les zooms sur écran Retina |
| — | **Repli automatique** sur les tuiles OpenStreetMap (adoucies, inversées en thème sombre) si WebGL manque ou si OpenFreeMap ne répond pas ; retour au vectoriel quand le réseau revient | La carte ne reste jamais vide à cause du fond |
| Cache d'environ 500 tuiles déjà vues | Style et TileJSON en « réseau d'abord » (copie de secours), polices, icônes et tuiles en « cache d'abord » (500 tuiles) : la carte déjà vue s'affiche hors ligne à partir du deuxième lancement de la nouvelle version. Le cache CARTO (tuiles à filigrane) est purgé | Même promesse hors ligne qu'avant |
| — | Crédits « OpenFreeMap © OpenMapTiles © OpenStreetMap » sur deux lignes, à droite du bouton + | Ils passaient sous le bouton central |
| Barre d'onglets fixée en bas | Dans une web app installée, iOS laisse parfois le viewport de mise en page plus court ou décalé après le clavier ou un retour dans l'app (bug WebKit connu, encore présent sous iOS 26) : la barre « sautait » vers le haut. L'app mesure l'écart entre le bas réellement visible et le bas de mise en page et redescend d'autant la barre d'onglets, la barre d'action des fiches, les panneaux, les messages et la carte ; la hauteur du clavier ne compte que pendant une saisie ; un défilement nul relance le recalage d'iOS à la fermeture du clavier, d'un panneau ou au retour dans l'app | La barre reste collée en bas, en clair comme en sombre |

Écarts techniques de cette version :

- Ajout de `vendor/maplibre/` (MapLibre GL JS 6.11, BSD-3, environ 1,2 Mo, téléchargé une fois à la mise à jour puis gardé hors ligne) et `vendor/maplibre-gl-leaflet/` (liaison Leaflet, ISC). Leaflet garde les épingles, les groupes, les gestes et l'aperçu.
- Nouveau module `js/services/viewport.js` (clavier et viewport iOS), qui remplace la mesure du clavier faite dans `js/app.js`.
- Caches du service worker : `a-tester-map` (styles, TileJSON, polices, icônes) et `a-tester-tiles-ofm` (tuiles OpenFreeMap et OSM du repli).

## 10. Version 1.3 : barre d'onglets au lancement, zoom à un doigt

- **Barre d'onglets au lancement** : sous iOS 26, une web app installée démarre avec un viewport de mise en page raccourci de la hauteur de la barre d'état (innerHeight, 100dvh et les éléments fixés en bas sont 47 px trop hauts), jusqu'à la première interaction. Seul 100lvh garde la vraie hauteur : l'app compare un repère de 100lvh au repère « bottom: 0 » (uniquement dans la web app installée, en portrait, quand l'écart ressemble à une barre d'état) et redescend d'autant ce qui est fixé en bas. La mesure est refaite plusieurs fois après le lancement et le retour dans l'app, au premier toucher, puis chaque seconde : la compensation disparaît dès qu'iOS se corrige. La marge basse (`--sab`) est aussi plafonnée à 34 px dans la web app.
- **Zoom à un doigt sur la carte, comme dans Plans** : toucher deux fois en gardant le doigt posé, puis glisser vers le haut pour zoomer, vers le bas pour dézoomer ; deux touchers sans glisser zooment d'un cran. Le geste suit le même chemin que le pincement de Leaflet (fluide, aligné sur les crans de zoom à la fin).

## 11. Version 1.4 : moins d'« effet IA » (choix 1A, 5A et 9 de l'audit)

La mise en page reste celle de la 1.3 ; seuls trois points changent.

- **Police (1A)** : la police arrondie très grasse (SF Pro Rounded en 800) est remplacée par la police de l'iPhone (SF Pro), comme le prévoit le descriptif. Grands titres en gras (700), tout le reste de l'interface en semi-gras (600) au plus ; l'approche serrée des grands titres est relâchée. Jeton `--font-title` à la place de `--font-round`.
- **Fond (5A)** : gris clair façon iOS (`#F2F2F7`) au lieu du crème, avec des gris de fond, des filets, des verres et des ombres neutres (plus de teinte brune). Le corail reste en petites touches, les boutons restent encre. `theme-color`, manifeste et écrans de lancement suivent. Le thème sombre ne change pas.
- **Textes (9)** : plus de tirets longs ni de formules de slogan dans l'interface : « 15 exemples chargés. Tu peux les retirer dans les réglages. », « Films & séries (TMDB) », « que tu peux retirer ensuite », À propos sans « 100 % local : pas de compte, pas de serveur », « Tu peux choisir une app par défaut… » au lieu de « Astuce : », bouton « OK » au lieu de « Parfait », description du manifeste et de la page reformulée.

## 12. Version 2.0 : comptes et synchronisation (Firebase, forfait gratuit Spark)

Chacun se connecte avec son e-mail et un mot de passe et retrouve ses propres données sur iPhone comme sur Android, sans export. L'app reste sur GitHub Pages ; Firebase (projet `athos-apps`, partagé plus tard avec Lecture) gère les comptes et les données. Rien n'exige le forfait payant : ni Cloud Functions, ni Cloud Storage.

| Dans le descriptif | Dans l'app | Pourquoi |
| --- | --- | --- |
| 100 % local, pas de compte ni de serveur ; synchronisation hors périmètre V1 | Écran de connexion (se connecter, créer un compte, mot de passe oublié) avec **Firebase Authentication**, e-mail et mot de passe uniquement. La session reste ouverte d'une ouverture à l'autre. Section « Compte » dans les réglages (adresse, Se déconnecter) | Pas de lien magique ni de connexion Google : sur iPhone, ils s'ouvrent dans Safari et ne connectent pas l'app installée sur l'écran d'accueil |
| IndexedDB avec Dexie (tables recommendations, persons, meta) | **Cloud Firestore**, même modèle de données et mêmes identifiants : `users/{uid}/apps/atester` (sous-catégories, exemples) et ses sous-collections `recommendations` et `persons`. Lecture écrira sous `users/{uid}/apps/lecture`. Cache local persistant de Firestore : l'app s'ouvre et fonctionne hors connexion, les modifications partent au retour du réseau, ce qui change sur un autre appareil apparaît sans recharger. Une modification n'envoie que les champs changés : deux appareils qui touchent des champs différents ne s'écrasent pas | Les données suivent la personne ; les règles de sécurité (`firestore.rules`) isolent chaque compte |
| Préférences et filtres dans la table meta | Ce qui décrit les données suit le compte (sous-catégories, exemples) ; ce qui décrit l'appareil reste dans localStorage (thème, style de carte, appli d'itinéraire, filtres, dernier onglet) | Plans n'existe pas sur Android, et chaque écran a ses habitudes |
| « Moi » créé au premier lancement | « Moi » a un identifiant fixe (`me`) | Deux appareils qui démarrent hors connexion ne créent pas chacun leur « Moi » |
| — | À la déconnexion, l'appareil efface tout ce qu'il garde du compte : cache Firestore, filtres, brouillon, position de la carte, images et tuiles en cache (le thème reste). Si des modifications n'ont pas encore été envoyées, l'app prévient d'abord | Un autre compte peut ensuite se connecter sur le même appareil sans rien voir |
| Export JSON, seule vraie sauvegarde ; rappel au-delà de 14 jours ; import « Fusionner » ou « Remplacer tout » | Export JSON gardé comme **sauvegarde facultative** (même format, photos comprises). Plus de rappel ni de pastille. Import d'un fichier JSON par **fusion** seulement : le compte est la référence, et « Tout effacer » puis importer revient au même | Les données sont dans le compte |
| — | **Importer mes données locales** (Réglages, visible seulement si l'ancienne base Dexie contient des données ; aussi signalé à la connexion) : fusion sans doublons (même identifiant : la version la plus récente ; même œuvre, lieu ou podcast : fiches réunies ; même prénom : une seule personne), relançable sans risque. L'app relit ensuite le compte sur le serveur pour vérifier que tout y est, puis propose de **vider l'ancien stockage**. Les exemples restent marqués comme exemples, les préférences de l'appareil sont reprises, l'ancienne clé TMDB n'est pas envoyée | Personne ne perd ses données au passage à la 2.0 |
| Photo de 320 px (environ 30 Ko) | Photo de **200 px en JPEG, 30 Ko au plus** (qualité baissée par paliers si besoin), en data URL dans la fiche Firestore de la personne ; les photos de l'ancien stockage et des fichiers JSON sont converties de la même façon | Pas de Cloud Storage (forfait payant) |
| Clé TMDB saisie dans les réglages, gardée sur l'appareil | Clé lue après la connexion dans le document Firestore **`config/tmdb`** (champ `apiKey`, lisible par tout compte connecté, jamais modifiable depuis l'app) et gardée en mémoire. Document absent : « La recherche de films n'est pas encore disponible. Tu peux ajouter le titre à la main. » Plus aucun champ de clé dans l'app | Une seule clé, gérée dans la console Firebase, jamais dans le dépôt |
| Affiches en cache (300) | Le service worker ne garde que des fichiers de l'app : la coquille, le **SDK Firebase** (version figée, pour ouvrir l'app hors ligne), les tuiles et styles de la carte et les pochettes de podcasts. Jamais les requêtes Firebase ni TMDB : les affiches TMDB ne sont plus mises en cache, celles des versions 1.x sont purgées à la mise à jour | Consigne de la 2.0 ; hors connexion, une vignette colorée avec le titre remplace l'affiche |
| Toutes les librairies dans `vendor/`, sans CDN | SDK Firebase modulaire (13.0.0) chargé en modules ES depuis le CDN officiel `www.gstatic.com`, pré-caché par le service worker ; Dexie retiré | Demande explicite : pas d'étape de build |

Écarts techniques de cette version :

- Nouveaux modules : `js/services/firebase.js` (configuration web, publique par nature ; initialisation), `js/services/account.js` (connexion, déconnexion, messages), `js/store/cloud.js` (écouteurs Firestore, écritures, lots), `js/services/legacy.js` (lecture et suppression de l'ancienne base), `js/views/login.js` (écran de connexion). `js/store/db.js` et `vendor/dexie/` disparaissent.
- Règles de sécurité dans `firestore.rules` (à publier dans la console) : chaque compte lit et écrit uniquement sous `users/{son uid}` ; `config/` est lisible par tout compte connecté et jamais modifiable ; tout le reste est refusé.
- Quotas du forfait Spark pour tout le projet : 50 000 lectures et 20 000 écritures par jour, 1 Go stocké. Une ouverture plus de 30 minutes après la précédente relit toutes les fiches du compte : de quoi servir quelques dizaines d'utilisateurs actifs.
- La clé TMDB est lisible par tout compte connecté, et n'importe qui peut créer un compte : sans serveur, une clé utilisée depuis le navigateur reste visible. Le risque se limite à un abus de la clé gratuite, à régénérer le cas échéant.
- Logo TMDB : la mention obligatoire est dans « À propos » ; le logo officiel sera ajouté dès que le fichier sera disponible (téléchargement bloqué dans l'environnement de développement).

## 13. Version 2.0.1 : ajustements après essai de la bêta

- **Plus de phrases d'explication** : les libellés suffisent. Retirés notamment « Le bouton Itinéraire te demandera… », l'explication du style de carte, les sous-titres des réglages (exemples, zone dangereuse, ancien stockage), le rappel de l'app d'itinéraire par défaut, l'aide de l'épingle et du recadrage photo, la mention JustWatch du panneau de filtres, la phrase de bas de l'écran de connexion. Les messages d'état (hors ligne, carte indisponible, résultats d'import) et les étapes d'installation restent.
- **Bouton +** : la feuille d'ajout s'ouvre sans clavier ; il s'ouvre quand on touche la zone de recherche « Quoi » (écart avec le descriptif, qui ouvrait le clavier directement).
- **Réglages** : section « Sauvegarde » réduite à « Exporter » et « Importer » ; la ligne « Recherche de films et séries » disparaît (le message reste dans l'ajout quand la recherche est indisponible) ; « À propos » ne garde que les attributions (carte, TMDB et sa mention obligatoire, JustWatch, Apple, Lucide).
- **Import** : les exemples déjà présents dans le compte sont gardés, et l'écran de fin d'import propose « Retirer les exemples » en un geste.
- **Fiche d'une personne** : le bouton rond « Photo » disparaît, la photo se change en touchant l'avatar (pastille appareil photo).

## 14. Version 2.0.2 : retour de l'icône orange

- L'icône de l'écran d'accueil reprend le dégradé terracotta de la version 1.0 (bulle blanche, coche terracotta), à la place de l'icône encre de la 1.1. Les écrans de lancement iOS, le logo de démarrage dans l'app, celui de l'écran de connexion et celui de la fiche d'installation suivent (jetons `--icon-grad` et `--on-icon`, identiques en thème sombre, où le logo de démarrage était auparavant illisible).
- Sur iPhone, l'icône d'une web app est figée au moment de l'ajout à l'écran d'accueil : une app déjà installée garde son icône ; il faut la supprimer puis la rajouter pour voir la nouvelle.

## 15. Version 2.0.3 : corrections

- **Appui long** : le menu d'une recommandation se refermait au lever du doigt quand on avait tenu plus d'une seconde et demie. Sur iPhone, le retour haptique simule un clic, qui consommait la protection prévue pour le clic du lever du doigt. Désormais, les vrais clics sont ignorés tant que le doigt reste posé et un court instant après ; une action touchée ensuite fonctionne tout de suite.
- **Menus avec une coche** (« Trier par ») : le choix en cours est centré comme les autres, la coche reste à droite.

## 16. Version 2.0.4 : installation sur Android

- **« Installer » ne faisait rien dans Chrome sur Android.** Le manifeste déclarait `"id": "./"`. Or l'identifiant d'une app se résout par rapport à la racine du domaine, pas au dossier : la version publiée (`/Atester/`) et la bêta (`/atester-beta/`) avaient donc la même identité, `https://athosjj.github.io/`. Chrome reconnaît une app installée à cette identité et confondait les deux. Sans `id`, l'identité est l'adresse de départ : `/Atester/` et `/atester-beta/` sont désormais deux apps distinctes (vérifié avec le contrôle d'installabilité de Chrome).
- Une app déjà installée sur Android sous l'ancienne identité ne suit pas : la désinstaller, puis réinstaller depuis Chrome. Sur iPhone, rien ne change pour une app déjà sur l'écran d'accueil.
- Ne pas remettre d'`id` dans le manifeste (sinon chaque dépôt devrait avoir le sien) et ne plus changer `start_url`, qui sert maintenant d'identité.

## 17. Version 2.0.5 : audit du code

Bugs reproduits puis corrigés, vérifiés sur les profils iPhone, Pixel, Galaxy et Xiaomi, en clair et en sombre.

- **Affiches des films (Android et iPhone)** : la vignette et la ligne « année · personne » étaient des `<span>` restés en ligne. L'affiche dépassait de son cadre et passait sur le texte, sans coins arrondis. Elles sont maintenant en bloc, au format 2:3 exact, et les vignettes d'une même ligne sont alignées en haut.
- **Fiche d'un film** : l'ombre sous l'affiche n'est plus coupée ; mettre en favori ne rejoue plus l'animation de l'affiche ; « Lire la suite » apparaît dès que le synopsis est réellement coupé (l'ancienne limite de 220 caractères ratait des textes sur les écrans étroits).
- **Retour sur Android** : le bouton ou le geste Retour ferme le panneau ouvert au lieu de quitter la fiche et de perdre la saisie (`CloseWatcher`, qui prend aussi la touche Échap).
- **Installation sur Android** : l'app affichait les consignes de Safari. Elle ouvre maintenant la fenêtre d'installation de Chrome depuis son propre bouton, ou donne les étapes du menu si le navigateur n'en a pas.
- **Ajout** : un prénom tapé mais pas validé n'est plus perdu à l'enregistrement ; « Je suis devant » ne pose plus une position sur un film si on change de catégorie pendant la recherche ; un deuxième film choisi à la suite reçoit bien ses genres et plateformes ; plus d'erreur quand la fiche est supprimée ailleurs pendant le chargement ; un double appui sur « Voir des exemples » ne les charge plus deux fois.
- **Modifier un avis** : ni confettis ni « Testé » quand la fiche l'était déjà.
- **Titres** : « Films & séries » n'est plus coupé sur les écrans de 360 px et moins.
- **Partage d'un lieu** : le lien montre le lieu sur la carte (Plans depuis un iPhone, Google Maps ailleurs) au lieu d'un itinéraire Plans.
- **Fichier de sauvegarde piégé** : une couleur, une image ou un identifiant fabriqué pouvait exécuter du code à l'affichage. Identifiants, couleurs, libellés et adresses d'images sont maintenant contrôlés à la lecture comme à l'import. C'est aussi un prérequis avant d'afficher ce qu'envoie un autre compte.

## 18. Version 2.1.0 : les livres

Demande : ajouter les livres à l'onglet Podcasts. Écart assumé avec SPEC.md §1, qui les laissait à l'app Lecture.

- **Onglet « Livres & podcasts »** : la route reste `#/podcasts`, donc les liens et filtres enregistrés continuent de marcher. Rangée de puces « Tous, Livres, Podcasts », puis les genres du type choisi ; toucher à nouveau le type revient à tout. Les libellés suivent : « À lire / Lu », « À écouter / Écouté », « À découvrir / Découvert » quand les deux sont affichés.
- **Catégorie `book`** : genres Roman, Polar, SF & fantasy, BD & manga, Essai, Biographie, Développement perso, Jeunesse, Autre, modifiables dans les Réglages. `details` : googleId, isbn, author, year, pages, coverUrl. `schemaVersion` reste à 1.
- **Recherche Google Books** avec la clé `config/googlebooks` déjà utilisée par Lecture (quota commun). Éditions françaises puis couvertures d'abord, un seul résultat par titre et auteur, genre deviné. Sans clé, saisie libre.
- **Doublons** : Google Books a une fiche par édition, deux éditions du même titre et du même auteur sont donc reconnues comme le même livre.
- **Fiche** : couverture, auteur, année, pages, « Voir sur Google Books ». Pas de résumé, pour ne pas stocker de texte de Google.
- **Bouton +** depuis cet onglet : le type affiché, sinon le dernier des deux utilisé.
- **Brouillon** : il est retrouvé même si on a changé de catégorie avant de fermer le panneau.
- **Barre du bas** : libellés longs sur deux lignes, lisibles dès 360 px.
- **Appareil resté sur une version plus ancienne** : les livres y apparaissent dans Lieux jusqu'à la mise à jour, sans perte.

## 19. Version 2.2.0 : plateformes et sites en un geste

Demande : toucher une plateforme pour arriver sur le film, et ouvrir le site d'un restaurant depuis sa fiche.

- **Plateformes** : chaque nom de « Où le voir » est un lien. Il ouvre le film lui-même quand son adresse est connue : page officielle indiquée par TMDB (Netflix, Disney+, Prime Video, Apple TV, Canal+, Crunchyroll, Arte, France TV, MUBI) ou identifiant Wikidata (Netflix, Apple TV). Sinon il ouvre la page « Où regarder » de TMDB pour la France, qui mène au film sur chaque plateforme : un geste de plus, car TMDB n'a pas le droit de donner ces liens dans son API.
- HBO Max, Paramount+ et les « Amazon Channel » passent toujours par la page TMDB : leurs adresses changent selon le pays ou l'abonnement. « Netflix Standard with Ads » et « Netflix » ne font plus qu'une étiquette.
- **Site d'un lieu** : bouton dans le bloc Adresse avec le site connu d'OpenStreetMap (service Nominatim, une demande par lieu ; à activer, voir 2.2.1). Sans site connu : « Chercher le site web ». Le lien saisi à la main reste affiché à côté s'il mène ailleurs.
- **Mise à jour automatique** : plateformes et liens sont revérifiés à l'ouverture d'une fiche et, pour 8 films au plus, à chaque lancement. Un titre à voir est revu après 30 jours, les autres après 150 (TMDB limite la conservation de ses données à six mois). La fiche n'est pas marquée « modifiée ».
- **Logos obligatoires** : TMDB dans « À propos », « powered by Google » sous les résultats et sur la fiche d'un livre, sur fond blanc dans les deux thèmes.
- **Données** : `details.links` (plateforme → adresse), `details.website`, `details.checkedAt`. Seules les adresses https (ou http pour le site d'un lieu) sont gardées, à la lecture comme à l'import. `schemaVersion` reste à 1.
- Modules : `js/services/platforms.js`, `js/services/osm.js`, `js/services/freshen.js`.

## 20. Version 2.2.1 : règles d'usage d'OpenStreetMap

- **Site des lieux éteint par défaut.** Les [règles de Nominatim](https://operations.osmfoundation.org/policies/nominatim/) réservent le service aux apps dont le responsable l'a choisi en connaissance de cause et peut le couper sans mise à jour. Il ne sert donc que si le document `config/osm` (champ `lookup`) existe dans Firestore ; le supprimer coupe le service au prochain lancement, y mettre une autre adresse en change. Sans lui, la fiche propose « Chercher le site web ».
- Une demande par seconde au plus et par appareil, seulement à l'ouverture d'une fiche, résultat gardé 150 jours. Après un refus du service, plus aucune demande jusqu'au prochain lancement.
- **Position** : la recherche de lieux ne s'en sert que pour classer les résultats. Elle part maintenant arrondie à un kilomètre environ, au lieu de dix mètres. « Je suis devant » garde la position précise, nécessaire pour trouver l'adresse.

## 21. Version 2.2.2 : lisibilité

Contraste mesuré sur chaque texte visible, dans les deux thèmes (seuil 4,5:1).

- **Thème sombre** : les gris des boutons, étiquettes et cases se confondaient avec la carte (1,02:1). Ils sont éclaircis (1,18:1, comme en clair).
- Bouton « Voir » du message « Ajouté » illisible en sombre (1,4:1) : corrigé.
- Compteurs, crédits (JustWatch, TMDB, OpenStreetMap), « Pas pour moi » et « Pas encore d'avis écrit » étaient trop pâles : ils passent à la couleur des textes secondaires, elle-même un peu renforcée en clair.
- `--faint` ne sert plus qu'aux chevrons, poignées et textes d'exemple, jamais à une information.

## 22. Version 2.2.3 : dock sur une ligne, plateformes gratuites

- **Bouton + de Livres & podcasts** : il ne faisait rien quand les deux types étaient affichés, erreur introduite en 2.1.0 (une fonction utilisée sans être importée). Corrigé, et tous les fichiers ont été passés à ESLint : aucun autre oubli de ce genre. Le + est maintenant testé depuis chaque onglet, liste vide et liste remplie.
- **Dock sans texte** (demandé, écart avec SPEC.md qui prévoyait des libellés) : quatre icônes et le + sur une seule ligne, dans une barre de 60 px au lieu de 66. Le + ne dépasse plus et ne couvre plus la carte. Le nom de chaque onglet reste en titre de page et pour VoiceOver et TalkBack.
- **Plateformes gratuites** (demandé) : Arte, France TV et les autres, avec ou sans publicité, viennent après les abonnements avec la mention « gratuit », et comptent dans le filtre Plateforme. Les films déjà enregistrés sont complétés une fois, 8 au plus par lancement, ou dès qu'on ouvre leur fiche.

## 23. Version 2.3.0 (bêta) : contacts, envois et conversations

Demande : s'ajouter entre utilisateurs, s'envoyer des recommandations, y répondre, et dire à la personne ce qu'on en a pensé. Écart assumé avec SPEC.md, qui décrit une app personnelle. Essai sur la bêta avant la version publiée.

- **Pseudo** : choisi au premier échange, avec « J'ai 15 ans ou plus ». 3 à 20 caractères, unique sans tenir compte des majuscules, modifiable dans Réglages › Échanges. C'est la seule chose que les autres voient, jamais l'e-mail. Pas d'annuaire : il faut le pseudo exact, ou un lien partagé.
- **Contacts** : une demande, puis l'accord de l'autre. Personne ne reçoit rien d'un inconnu. À l'ajout, « Qui est @marc ? » rattache le compte à une personne de la liste : ses recos arrivent sous son prénom.
- **Envoyer à…** : bouton sur chaque fiche et dans l'appui long, vers un ou plusieurs contacts, avec un mot. Seule la fiche descriptive part (titre, affiche, adresse, lien). Jamais la note, l'avis, le statut, ce qu'on en a dit, ni qui l'a conseillée.
- **Échanges** (depuis Personnes, avec une pastille) : Reçues, à ajouter ou non ; Envoyées, avec « Dans sa liste ». « Non merci » reste privé : l'autre voit « Envoyée ». (Réunis par personne en 2.4.0.)
- **Ajouter** crée la fiche, avec le contact dans « Recommandé par » et son mot dans « Ce qu'on m'en a dit ». Fiche et état changent dans une seule écriture : tout passe, ou rien. Déjà dans la liste : la fiche est complétée.
- **Conversation** sur chaque reco (100 messages au plus), et **« Le dire à Marc »** quand on note une reco d'un contact : éteint la première fois, ensuite comme la dernière fois.
- **Signaler, bloquer, supprimer** dans le menu d'une conversation. Bloquer coupe le contact et masque les échanges. Les signalements se lisent dans la console Firebase, sous `apps/atester/reports`.
- **Hors ligne** : envois, réponses et ajouts partent au retour du réseau. Seule la recherche d'un pseudo demande une connexion.
- **Pas de notification système** (il faudrait un serveur) : après un envoi, « Prévenir » ouvre la feuille de partage du téléphone.
- **Fiches reçues** : revérifiées champ par champ, comme un import. Les images ne viennent que d'Apple, de Google et de TMDB, pour qu'aucune adresse inconnue ne sache quand on les regarde.
- **Bouton « Valider »** : contraste corrigé dans les deux thèmes (4,2:1 en clair, 2,2:1 en sombre auparavant).

**Bêta et version publiée** partagent les mêmes comptes et les mêmes fiches. Dans un même navigateur, elles ne partagent plus rien d'autre : session, cache Firestore, stockage local et caches ont un nom propre à la bêta. Il faut donc se reconnecter une fois sur la bêta. Réglages y affiche « bêta » à côté du numéro de version.

## 24. Version 2.4.0 (bêta) : un seul endroit par personne

Retours après les premiers échanges. Rien à republier dans la console : mêmes règles, mêmes données que la 2.3.0. Les deux versions se parlent.

- **Échanges par personne** (demandé, remplace Reçues, Envoyées et la conversation de chaque reco) : une ligne par personne, et tout ce qui a été envoyé et reçu dans une seule conversation, les siens à gauche, les miens à droite. Un message reste rattaché à une reco : la dernière, ou celle qu'on choisit par son menu « … » › Répondre. Quand elle est plus haut, le message rappelle son titre et le toucher y remonte.
- **Recos refusées** (demandé) : après « Non merci », la reco reste dans la conversation, marquée « Refusée », avec « Ajouter ». Celles refusées en 2.3.0 y sont aussi. L'autre voit toujours « Envoyée ».
- **Pseudo à l'inscription** (demandé) : obligatoire pour les nouveaux comptes, avec « J'ai 15 ans ou plus ». Interrompu, il est redemandé au lancement suivant. Les comptes déjà créés gardent le choix au premier échange. Si le serveur refuse (règles non publiées, quota), l'app s'ouvre quand même.
- **Fiche d'une personne** (demandé, écart avec SPEC.md) : seul le + reste, sans « Ses lieux » ni « Plus ». Ses lieux se retrouvent avec le filtre Personne de l'onglet Lieux. « Nos échanges » est dans le menu « … ».
- **Ce + choisit la personne d'avance** : il ouvrait le formulaire sans elle, deux boutons portant le même nom dans le code.
- **Textes d'exemple supprimés** (demandé, comme en 2.2.4 sur la version publiée) : « Prends la quenelle… » et tous les autres. Pour un podcast, « Par » s'appelle « Auteur ou radio ».
- **« Afficher le mot de passe »** : le bouton était hors de l'écran depuis la 2.0.0.
- **Faux refus** : quand le réseau coupait juste après un envoi, Firestore le renvoyait et les règles refusaient ce doublon. L'app annonçait « Message refusé », ou « Ce pseudo est déjà pris », pour ce qui était bien arrivé. Elle vérifie maintenant avant de le dire.
- Une conversation s'ouvre au premier élément non lu. Un message qui arrive pendant qu'on lit plus haut est annoncé sans faire bouger la page. « n recos à voir » remonte à la dernière reco sans réponse.

## 25. Version 2.5.0 (bêta) : une app plus aérée

Demandé après essai : « ces icônes dans les réglages sont top much », « elle n'est pas très aérée ». Choix fait sur des images avant / après. Rien à republier dans la console : mêmes règles, mêmes données que la 2.4.0.

Principes : la couleur seulement là où elle dit quelque chose, plus de boîte dans une boîte, le gras réservé aux titres, chaque information une seule fois, des marges de 20 px au lieu de 16.

- **Gardé tel quel** (demandé) : les boutons d'« Ajouter » (catégories, « Je suis devant », personnes, sous-catégories, dates) et les trois cases d'une fiche personne.
- **Réglages sans icônes** : une page de texte, quatre groupes, puis « Se déconnecter » et « Tout effacer ». Thème, carte et itinéraire s'ouvrent en petit menu ; les sous-catégories et « À propos » ont leur panneau.
- **Listes** sans cadre, d'un bord à l'autre : l'image, le titre, « Lyon · Paul ». À droite, la distance si elle est connue, ma note, ou une icône quand c'est testé sans note, « Pas pour moi » ou sans position. La ligne « 12 lieux · Plus récent » disparaît : le nombre est dans les onglets (sur la carte pour les lieux), le tri dans un bouton au bout de leur ligne (corail quand il n'est pas « Plus récent »).
- **En-têtes** : icônes sans rond, sous-catégories en texte, « Carte / Liste » et « À voir / Vu / Tout » en onglets soulignés.
- **Fiches** : blocs sans cadre. « Ce qu'on m'en a dit » est une citation sous « Recommandé par » ; la sous-catégorie rejoint la ligne sous le titre.
- **Fiche personne** : plus de « Dernière recommandation… » ; une rubrique vide avec le filtre choisi ne s'affiche plus.
- **Ajouter** : le champ « Autre personne… » s'ouvre en touchant « Autre », au bout des prénoms (d'emblée s'il n'y a encore personne) ; les sous-catégories tiennent sur une ligne qui glisse, et celle qui est devinée vient d'elle-même à l'écran.
- **Filtres** : des visages pour les personnes, des puces en texte avec leur nombre. Le tri n'y est plus (il a son bouton). « Zone de la carte » y arrive, avec sa puce sous l'en-tête quand elle sert.
- **Astuce du balayage** supprimée (`js/views/hints.js`), comme les autres phrases d'aide.
- **Petits écrans** : les boutons du bas des panneaux et de l'aperçu de la carte tiennent dans 320 px. Le bouton « Supprimer » d'une sous-catégorie n'annonce plus le nombre d'éléments, la confirmation le dit. Contrastes repris : balayage « Testé » en sombre, rouge de « Supprimer » en clair.

### Écarts avec SPEC.md

| Descriptif | Bêta 2.5.0 |
| --- | --- |
| Carte de recommandation : avatars des personnes, badge de statut à droite | Prénoms en texte ; à droite, seulement ce qui sort de l'ordinaire |
| Liste des lieux : sous-catégorie en toutes lettres, badge « Position à ajouter » | La pastille colorée ; une épingle orangée |
| Grille des films : année et initiales sous l'affiche | Les prénoms ; l'année est sur la fiche |
| Podcasts : « par Marie » | « France Inter · Marie » |
| Personnes : compteurs par catégorie avec icônes | « 6 recos » ; le détail est sur la fiche |
| Fiche personne : « dernière recommandation il y a 12 jours » | Retiré |
| Contrôles segmentés (Carte / Liste, À voir / Vu / Tout) | Onglets de texte |
| Fiche : puce de sous-catégorie, bloc « Ce qu'on m'en a dit » | Dans la ligne sous le titre ; citation sous « Recommandé par » |

## 26. Version 2.5.1 : « Pas pour moi » se retrouve, la bêta passe sur la version de base

**Version de base** (demandé : « tu peux ensuite tout push sur la version de base, ça me plait ») : elle passe de la 2.2.5 à la 2.5.1, avec tout ce que décrivent les §23 à §26. Ses 2.2.4 et 2.2.5 (champs sans textes d'exemple, bouton du mot de passe, personne choisie d'avance) sont résumées au §24. Chacun reste connecté et garde ses données ; le pseudo n'est demandé qu'aux nouveaux comptes. Rien à republier dans la console.

« Pas pour moi », retour : « je ne sais pas à quoi elle sert car elle n'est pas très intuitive à retrouver ensuite ».

- **À quoi elle sert** : écarter une reco sans la supprimer. Elle quitte « À tester », garde sa fiche et la personne qui l'a conseillée, et peut revenir à tout moment (« Remettre à voir », ou un balayage vers la gauche).
- **Où elle est** : une rubrique « Pas pour moi », avec son nombre, à la fin des Lieux en liste, des Films & séries, des Livres & podcasts et de chaque fiche personne. Elle se déplie d'un toucher et reste comme on l'a laissée. Elle accompagne « À voir » et « Tout », pas « Vu ». Auparavant, ces recos étaient mélangées aux autres dans Lieux et cachées sous « Tout » ailleurs.
- **Recherche et filtres** : quand seules des recos écartées répondent, la rubrique s'ouvre d'elle-même. Le statut « Pas pour moi » du panneau Filtres existe toujours. Sur la carte, leurs épingles restent grisées.
- **Lisibles** : seule leur image est grisée, le texte ne l'est plus.
- **Onglets de Livres & podcasts** : sous 390 px de large, ou avec beaucoup de titres, la ligne poussait le bouton de tri hors de l'écran (depuis la 2.5.0). Elle se resserre, puis seul l'onglet choisi garde son nombre.

## 27. Version 2.6.0 (bêta) : mon profil, « Au hasard », bilan

Demandé : « très bonnes idées pour l'attractivité sur la bêta, et oui visibles par les contacts ». Sur la bêta seulement, la version de base reste en 2.5.1. Pour les profils, `firestore.rules` est à republier dans la console (un bloc ajouté, le reste à l'identique). Sans cela, l'app répond « Les profils ne sont pas encore ouverts » ; « Au hasard » et le bilan marchent déjà.

**Mon profil**

- **Où** : la ligne « Moi », en tête de Personnes, ou Réglages › Mon profil. C'est la fiche « Moi » d'avant, avec « Mes coups de cœur » et le bilan.
- **Choisir** : « Choisir » ouvre mes fiches à cocher, les mieux notées d'abord. Ou, sur une fiche, « … » › « Montrer sur mon profil ». Rien n'est montré d'office, 30 fiches au plus. « Pas pour moi » n'est jamais montré.
- **Qui voit** : mes contacts seulement, sur la fiche qu'ils ont de moi : « Ses coups de cœur ». Contact retiré ou bloqué : plus d'accès, les règles le vérifient.
- **Ce qui se voit** : l'œuvre ou le lieu, comme pour un envoi, et ma note si « Montrer mes notes » est allumé (éteint au départ). Jamais ce qu'on m'en a dit, mon avis, ni qui me l'a conseillé.
- **Ajouter** : le + sur l'affiche, en un toucher ; la fiche arrive avec « Recommandé par » cette personne. Une coche si je l'ai déjà. Toucher l'affiche ouvre un aperçu.
- **Nouveautés** : un point corail sur sa ligne, dans Personnes, quand un contact montre quelque chose de nouveau. Regardé à l'ouverture de la page, puis toutes les 15 minutes au plus.

**Au hasard**

- Un dé à côté du tri, dans les trois onglets et sur la carte : une fiche tirée parmi ce qui reste à tester, avec les filtres en cours (une plateforme, une personne, un genre).
- Rien ne ressort avant que tout soit passé. Pour un lieu, si la position est connue : d'abord à moins d'un kilomètre, puis de cinq, puis le reste. Sinon, « Près de moi » la demande.
- Le dé disparaît quand il y a moins de deux fiches possibles.

**Bilan**

- Du mois ou de l'année : recos reçues (« Moi » non compté), testées, note moyenne, « Mes préférés » (trois fiches à 4 étoiles ou plus) et « Les meilleurs conseils » (trois personnes à 3,5 de moyenne ou plus ; plusieurs bonnes notes passent devant une seule excellente). Les flèches sautent les mois vides.
- « Partager » donne une image aux couleurs du thème : des titres et des prénoms, ni photo ni pseudo.
- Il se trouve sur « Moi ». Il est aussi en tête de Personnes la première semaine du mois, jusqu'à ce qu'il soit ouvert ; en janvier, c'est celui de l'année.
- Calculé sur l'appareil, rien n'est enregistré ni envoyé.

**Technique**

- Ce que lisent mes contacts est une copie : `apps/atester/picks/{compte}`, un seul document par compte. Elle est refaite quand une fiche montrée change, et vérifiée au lancement, au cas où une version plus ancienne aurait changé la fiche.
- Rien de nouveau sur les fiches ni les personnes : la 2.5.1 et la 2.6.0 marchent sur le même compte.
- Sur petit écran, la ligne d'onglets se resserre pour garder le tri et le dé. À 320 px, avec beaucoup de titres, le nombre de l'onglet choisi s'efface en dernier.

## 28. Version 2.7.0 (bêta) : une étoile, des cœurs

Demandé : « quand on met une étoile, que ça aille dans Pas pour moi » et « un compteur sur un coup de cœur, comme un like ou un partage sur Instagram, qu'on voie la popularité ou, s'il y a des contacts en commun, qui a aimé ou ajouté à sa liste ». Sur la bêta seulement. Pour les cœurs, `firestore.rules` est à republier dans la console (deux blocs ajoutés, le reste à l'identique). Sans cela, l'app marche comme en 2.6 et aucun cœur ne s'affiche.

**Une étoile**

- Une fiche notée une étoile se range dans « Pas pour moi » : listes, carte, filtres, fiches des personnes. Elle quitte mon profil si elle y était. Un message le dit, avec « Annuler ».
- Les fiches déjà notées une étoile s'y rangent aussi. Monter la note les fait revenir.
- Elle reste testée : sa note compte dans les moyennes et le bilan. Rien ne change dans les données (`status` à `done`, `rating` à 1), donc la version de base la montre toujours parmi les testées.
- « Pas pour moi » se trouve maintenant à la fin de toutes les listes, aussi quand on regarde ce qui est testé.

**Cœurs**

- Sur le profil d'un contact : le nombre de cœurs sous chaque coup de cœur, et un cœur à toucher dans l'aperçu. Le + ajoute à ma liste et met mon cœur ; « Annuler » retire les deux.
- « Aimé par toi, Paul et 2 autres » : mes contacts par leur nom, les autres comptés. Toucher la ligne ouvre la liste.
- De même sur mon profil, et sur la fiche d'un de mes coups de cœur.
- Aucun cœur quand on ne sait pas : règles pas encore publiées, ou contact resté sur une version plus ancienne.

**Technique**

- `apps/atester/likes/{compte}` : ce que quelqu'un aime, lisible par ses contacts seulement. `apps/atester/hearts/{compte}` : un nombre par fiche, lisible par les contacts de ce profil. L'app rapproche les deux : personne ne découvre un nom hors de ses contacts.
- Les deux s'écrivent dans un seul lot, un cœur à la fois ; les règles vérifient que le nombre suit la liste. Limite connue : un contact qui modifierait l'app pourrait gonfler un nombre, rien d'autre.
- L'écran suit le toucher tout de suite ; touché plusieurs fois de suite, une écriture à la fois part, et la dernière volonté l'emporte.
- Les nombres et la ligne « Aimé par » sont repeints sur place (événement `hearts`), sans redessiner la fiche.
- Les listes des contacts sont relues quand un nombre a changé, sinon toutes les 15 minutes au plus.

## 29. Version 2.8.0 (bêta) : l'onglet « Mon profil »

Demandé : le bilan est « encore un peu maladroit » ; l'onglet Personnes « devrait devenir mon profil, en gardant ces trois icônes là-haut, avec mes contacts comme les followers sur Instagram : le nombre, et quand on clique dessus la liste avec le nombre de recos par personne et l'étoile. Une page accessible par nos contacts, plus ergonomique ». Sur la bêta seulement. Pour la photo et le nombre de contacts vus par les autres, `firestore.rules` est à republier dans la console (un bloc ajouté, le reste à l'identique). Sans cela, tout le reste marche.

**Mon profil** (dernier onglet)

- En haut, les trois icônes : Échanges, Ajouter un contact, Réglages.
- Ma photo, mon pseudo, puis trois nombres à toucher : coups de cœur (les choisir), contacts (la liste), testées (le bilan). Sans aucun contact, le deuxième compte les personnes de ma liste.
- Les demandes de contact y attendent leur réponse, « Accepter » ou la croix, sans panneau à ouvrir.
- « Mes coups de cœur » en grille de trois. Toucher une affiche ouvre ma fiche.
- La ligne « Mon profil » des Réglages disparaît.

**Contacts** (page ouverte par le nombre)

- Mes contacts, avec pseudo, nombre de recos et étoile de la moyenne ; puis ceux qui n'ont pas encore répondu, les autres personnes, et « Mes découvertes » (la fiche « Moi » d'avant).
- Une recherche à partir de huit personnes. Le point corail signale toujours un profil qui a du nouveau.

**La page d'un contact**

- Construite comme la mienne : photo, prénom, pseudo et nombre de contacts, ses coups de cœur en grille (six, puis « Tout voir »), puis ce que cette personne m'a conseillé. Les trois cases et le + ne changent pas ; toucher une case mène à ses recommandations.
- **Photo** : mes contacts la voient seulement si je le veux. L'app le demande à la première photo, puis cela se règle dans « Photo et couleur ». La photo que j'ai choisie pour quelqu'un passe devant la sienne.
- **Contacts** : seul le nombre se voit, jamais qui ils sont.

**Bilan**

- Plus de ligne à part, ni d'annonce en début de mois. Il s'ouvre depuis « testées », sur « Tout » (depuis le début), puis Année et Mois.

**Écart avec SPEC.md** : l'onglet « Personnes » (icône `users`) devient « Mon profil » (icône `user`). La liste des personnes garde son adresse, `#/personnes`, un toucher plus loin ; elle s'appelle « Contacts » dès qu'il y en a un.

**Technique**

- `apps/atester/pages/{compte}` : mon nombre de contacts et ma photo si je la montre. Un document par compte, écrit par son propriétaire, lu par ses contacts, jamais en liste. Il suit quand un contact arrive ou part, ou quand la photo change.
- Les pages des contacts sont lues au lancement (l'appareil d'abord), puis toutes les 15 minutes au plus ; celle qui est ouverte se met à jour toute seule. Une image qui n'en est pas une est ignorée.
- Rien de nouveau sur les fiches ni les personnes. Un contact resté sur la 2.7 : pas de photo ni de nombre, le reste s'affiche.
- La photo ne rejoue pas son entrée à chaque mise à jour de la page.

**Vu en passant, laissé tel quel** : une fiche effacée sur un autre appareil pendant que celui-ci met à jour ses plateformes peut faire afficher « Synchronisation momentanément impossible » à tort. Très rare, sans conséquence, possible depuis la 2.2.

## 30. Version 2.9.0 (bêta) : un second look au choix, « Atéceté »

Demandé : « un bouton oui/non dans les réglages pour passer du look actuel au nouveau design », pour « avoir l'avis de mes utilisateurs avant de remplacer quoi que ce soit ». Sur la bêta seulement. Le design était fourni, écrit sur la 2.7.0 : il est posé tel quel. Aucune donnée ni règle Firestore ne change.

**Le bouton**

- Réglages, « Affichage », sous « Thème » : la ligne « Nouveau design ». Éteint par défaut.
- Éteint : l'app de la 2.8.0, au pixel près.
- Allumé : le nouveau look tout de suite, sans recharger. Mêmes écrans, mêmes gestes, mêmes textes, mêmes données.
- Le choix reste sur l'appareil, comme le thème : il survit à la déconnexion et ne suit pas le compte. Il marche en clair, en sombre et hors ligne.
- Le nom « À tester », l'icône, le manifeste et l'image de lancement d'iOS ne bougent pas : le téléphone les fige à l'installation.

**Écarts voulus par le design**, bouton allumé seulement

- Les lignes des listes deviennent des fiches arrondies ; les affiches passent de trois à deux colonnes.
- Les mots de la personne s'affichent sous le titre tant que la reco n'est pas testée.
- La note est en points. Les textes et les lecteurs d'écran disent toujours « étoiles ».
- Les couleurs des sous-catégories et des personnes passent en pastel. Sur la carte, l'épingle est rouge quand il reste à tester, rose quand c'est fait.

**Vu pendant les essais, laissé tel quel** (le design n'est pas retouché)

- « Mon profil », né en 2.8 après le design, a un fond rose pâle et des fiches blanches en thème clair. Contacts, page d'un contact, Échanges, Bilan et Réglages ont l'inverse : fond blanc, fiches roses.
- Quand une fiche ouverte change de catégorie, la barre d'état garde la couleur d'avant jusqu'à l'écran suivant.
- Les palettes où l'on choisit une couleur montrent les teintes d'origine, alors que les pastilles sont en pastel.

**Technique**

- `css/atecete.css` porte tout le look : chaque règle commence par `:root[data-look="atecete"]`. Éteint, l'attribut n'existe pas et aucune ne s'applique. Ce fichier a ses propres couleurs, à part de `tokens.css`.
- Clé `look` du stockage local, lue par le script de `index.html` avant le premier rendu, donc sans flash. `setLook()` et `paintBar()` sont dans `js/app.js`.
- Polices Bagel Fat One et Gabarito dans `vendor/fonts/` (licence OFL jointe), logos dans `icons/atecete/`, tous pré-cachés.
- Le correctif fourni passait partout sauf dans `js/views/settings.js`, changé en 2.8 : mêmes lignes, posées à la main.

**Après l'essai**

- Garder le look actuel : annuler le commit de la 2.9.0 (il retire aussi les fichiers ajoutés), puis passer au numéro suivant.
- Adopter le nouveau : une étape à part, avec le nom, l'icône, le manifeste et les écrans de lancement.
