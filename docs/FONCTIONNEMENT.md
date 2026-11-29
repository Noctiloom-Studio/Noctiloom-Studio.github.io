# Fonctionnement de la plateforme Noctiloom Studio

Ce document explique comment la boutique et les jeux sont construits, comment publier, et liste les problèmes rencontrés et les optimisations possibles. Il est destiné à toute personne ou IA (ChatGPT, Codex…) qui travaille sur un dépôt du studio.

Mise à jour : 28 novembre 2026.

**Qui fait quoi, et les tâches en cours : [`TODO.md`](TODO.md).** Ce tableau est la mémoire commune de Claude et de ChatGPT : à lire avant de commencer, et à tenir à jour à chaque tâche ajoutée ou réalisée.

## 1. Vue d'ensemble

Tout est **gratuit et sans serveur** : GitHub héberge le code et publie les sites avec **GitHub Pages**. Les jeux sont des pages web (HTML, CSS, JavaScript) installables comme des applications (**PWA**).

| Élément | Où |
| --- | --- |
| Compte propriétaire | `NoctiloomStudio` (e-mail du studio) |
| Organisation | `Noctiloom-Studio` (avec tiret : GitHub refuse les espaces et `NoctiloomStudio` est pris par le compte) |
| Boutique | dépôt `Noctiloom-Studio.github.io` → https://noctiloom-studio.github.io |
| Aetherium | dépôt `Noctiloom-Studio/Aetherium` → https://noctiloom-studio.github.io/Aetherium/ |
| Last Signal | dépôt `Noctiloom-Studio/Last-Signal` → https://noctiloom-studio.github.io/Last-Signal/ |

Règle GitHub : un dépôt nommé `<organisation>.github.io` est le site racine ; tout autre dépôt est publié sous `/<nom-du-dépôt>/`. Les dépôts doivent être **publics** pour que Pages et Actions restent gratuits.

## 2. La boutique

Fichiers à la racine du dépôt :

- `catalog.json` : la liste des jeux, le nom de l'organisation (`org`) et les liens du studio : `kofi` (page Ko-fi pour les dons, **renseignée**) et `discord` (invitation, encore vide). Ces liens n'acceptent que des adresses `https://`. Ils s'affichent dans la barre latérale (ordinateur) et dans « À propos », onglet « Communauté » (tous les appareils, seul accès sur téléphone) ; chaque lien vide est simplement masqué. C'est la seule source de vérité.
- `index.html`, `style.css`, `app.js` : l'interface, de style « boutique de jeux ». **Chaque page tient exactement dans l'écran** (ordinateur, tablette, téléphone, téléphone couché) : la page ne défile pas. Le contenu est découpé en **onglets** (accueil : Nos jeux, Bientôt, Nouveautés ; fiche d'un jeu : Aperçu, Captures, Infos, Nouveautés ; bibliothèque ; à propos) et en **pages** avec des flèches « ‹ 1 / 2 › », au lieu de défiler. Le nombre de cartes ou de nouveautés par page est **calculé d'après la place réellement disponible** (fonction `renderPaged` de `app.js`) et recalculé quand la fenêtre change de taille. **Repli** : si un texte ne tient vraiment pas (très petit téléphone, téléphone couché, texte agrandi), seul son panneau défile (classe `.panel.scroll`), jamais la page. Navigation : barre latérale sur ordinateur, barre du bas sous 860 px de large ; sur un écran très bas en paysage, le jeu à la une passe à gauche et le contenu à droite. Fonctions : recherche (résultats dans « Nos jeux », jeux à venir compris), favoris et jeux suivis, bibliothèque, visionneuse d'images (onglet Captures). Une seule page web : `app.js` choisit la vue selon l'adresse (`#/`, `#/jeu/<id>`, `#/bibliotheque`, `#/nouveautes`, `#/profil`, `#/a-propos`). **Vérifié sur** 320×568, 360×640, 375×667, 390×844, 412×915, 768×1024, 1024×768, 1280×720 et 1920×1080, et en paysage 844×390, 667×375 et 640×360 : aucune page ne défile, et le repli par panneau ne s'est déclenché que sur les plus petits écrans (onglet Aperçu des fiches). **Interface sobre, sans animation** (choix du propriétaire, 28 novembre 2026) : pas de fond animé ni de ciel étoilé, pas de transition ni d'effet au survol qui bouge, pas de défilement automatique du carrousel (on change de jeu avec les flèches ou les points). Ne pas réintroduire d'animation sans demande du propriétaire. **Principes d'interface** (revue de design du 28 novembre 2026) : textes en casse normale (pas de capitales espacées, pas de points médians ni de flèches ajoutées aux liens) ; une seule couleur d'accent pour la boutique (turquoise), titres en crème, la couleur propre à chaque jeu (variables CSS `--ac` et `--on-ac`) n'apparaissant que sur ses étiquettes, ses succès et sa progression ; une information par étiquette, sans doublon ; texte discret d'un contraste suffisant (`--dim` à 5,9 : 1). **Selon la taille du catalogue** (constante `SEUIL_CATALOGUE` dans `app.js`, 4 jeux jouables) : en dessous, un seul jeu à la une sans carrousel et pas de filtre ; à partir de 4 jeux, carrousel des jeux `featured` (commandes en bas à droite du jeu à la une) et filtre par étiquette (liste déroulante à côté de la pagination). Les jeux `soon` ont leur propre onglet « Bientôt ».
- `covers/` : images des jeux (bannières, affiches, captures), allégées. Les bannières viennent des jeux eux-mêmes.
- **Bibliothèque** : les favoris et les jeux récents sont stockés dans le navigateur du visiteur (`localStorage`, clés `noctiloom:favoris` et `noctiloom:recents`). Rien n'est envoyé à un serveur.
- **Style « boutique de jeux » (29 nov. 2026, demande du propriétaire)** : thème nuit étoilée aux couleurs des bannières Ko-fi du studio (fond bleu nuit #06121f, accent turquoise #35c6c9 tiré du logo, titres crème #fdf1d9, boutons « Jouer » turquoise ; palette mesurée sur l'image de couverture Ko-fi), barre de navigation en haut sur ordinateur (barre du bas sur téléphone), vitrine du jeu à la une avec la liste des jeux à la une à droite (survol ou clic pour changer, pas de défilement automatique ; sur grand écran et avec peu de jeux, chaque jeu y est une vignette avec image au-dessus, sinon une ligne miniature + titre), cartes avec image, titre et prix, fiche de jeu à la manière d'une page de boutique (en-tête avec le bouton « Jouer » vert et le prix, médias à gauche, informations à droite). Toujours sans animation et sans défilement de la page. Les onglets « Captures » et « Infos » de la fiche ont été fusionnés dans « Aperçu ». **Bibliothèque** : liste de jeux à gauche (favoris et suivis, ou joués récemment) et détail du jeu choisi à droite (bannière, boutons, description, progression des succès) ; sur téléphone, la liste seule, un appui ouvre la fiche.
- **Profil et succès** (`#/profil`, onglets Mon profil, Succès, Amis, Tchat, Mes données ; un cercle avec la photo du membre en haut à droite ouvre un menu vers ces onglets. La photo est facultative : recadrée en carré de 192 px et réduite en JPEG par le navigateur, gardée dans le profil sur l'appareil. Amis et Tchat annoncent « bientôt » : ils demandent un compte en ligne) : un profil **facultatif** (pseudo et couleur) et les succès débloqués, stockés dans le navigateur (`localStorage`, clés `noctiloom:profil` et `noctiloom:succes`). Les jeux et la boutique ont la même adresse : ils **partagent ce stockage**, donc un succès débloqué dans un jeu apparaît dans la boutique. Tout passe par le module `noctiloom-profil.js` (copie dans `kit-jeu/`, l'API est décrite en tête du fichier). Les succès d'un jeu sont **déclarés dans `catalog.json`** (champ `succes` : liste de `{ id, titre, description, secret }`) ; sans cette liste, la boutique n'affiche rien pour ce jeu. L'onglet « Mes données » permet de télécharger, restaurer ou effacer ses données. Une sauvegarde en ligne (connexion facultative) viendra plus tard (T-020 à T-029) : ce module en sera la seule porte d'entrée. **Compte en ligne (facultatif, 29 nov. 2026)** : connexion Google avec Firebase (projet `noctiloom-studio`, région Firestore `europe-west9`, offre gratuite Spark), module `noctiloom-compte.js` chargé à la demande (les bibliothèques Firebase ne sont téléchargées qu'à la connexion ou si le joueur est déjà connecté). Le profil et les succès locaux se synchronisent avec le compte : le profil le plus récent gagne, les succès sont fusionnés (date la plus ancienne). Règles de sécurité dans `firestore.rules` (à publier dans la console Firebase après chaque modification) : un pseudo = un membre (collection `pseudos`), succès visibles par leur seul propriétaire, profils lisibles par les membres connectés. La configuration web du module n'est pas un secret ; aucune clé privée ne doit jamais entrer dans le dépôt. **Amis (29 nov. 2026)** : onglet Amis du profil, avec recherche par pseudo exact (aucune liste publique des membres), demandes (envoyer, accepter, refuser, annuler), liste d'amis, blocage et réglage « mes amis peuvent voir mes succès » (privé par défaut). Une amitié est un document `amities/{idA_idB}` (identifiants triés) ; règles dans `firestore.rules`, à republier dans la console après chaque modification. **Tchat (29 nov. 2026, décisions du propriétaire)** : messages privés entre amis seulement, pas de salle commune ; réservé aux 16 ans et plus par déclaration (champ `age16` du profil en ligne, contrôlé par les règles) ; messages effacés après 7 jours (champ `expire` + politique TTL à créer dans la console Firestore, collection `messages`) ; suppression de ses propres messages ; retirer ou bloquer un ami coupe la conversation. Le propriétaire de la base y a techniquement accès. **Limitation (29 nov. 2026)** : 2 secondes minimum entre deux messages et 300 par jour, imposées par les règles via un compteur `limites/{uid}` mis à jour dans la même opération que le message.
- `manifest.webmanifest`, `icon.svg`, `sw.js` : rendent la boutique installable et consultable hors-ligne.
- `.github/workflows/pages.yml` : publie le site à chaque envoi sur `main`.
- `kit-jeu/` : les fichiers à copier dans chaque nouveau jeu (voir section 4).

Boutons d'une carte :

- **Jouer** ouvre `https://<org>.github.io/<repo>/`.
- **Installer** ouvre la même adresse avec `?install=1`. Le jeu affiche alors son bouton « Installer le jeu ». L'installation ne peut se faire que depuis la page du jeu, pas depuis la boutique, car le navigateur lie l'installation à la page installée.

L'adresse d'un jeu est calculée à partir de `org` et `repo` : pour changer d'organisation, il suffit de modifier `org` dans `catalog.json`.

## 3. Ajouter un jeu à la boutique

1. Le dépôt du jeu est dans l'organisation `Noctiloom-Studio`, public, avec GitHub Pages sur « GitHub Actions ».
2. Le jeu contient le kit d'installation (section 4).
3. Dans `catalog.json`, ajouter un bloc dans `games` avec : `id` (sert dans l'adresse de la fiche), `repo` (nom **exact** du dépôt), `name`, `subtitle`, `tagline` (phrase d'accroche), `description`, `tags`, `features` (points forts), `status`, `featured` (`true` pour le carrousel), `accent` (couleur du jeu, qui teinte sa carte, sa fiche et ses boutons), `onAccent` (couleur du texte sur les boutons de l'accent : `#ffffff` si l'accent est foncé, une couleur très sombre s'il est clair), `soon` (`true` pour un jeu pas encore sorti : il apparaît dans « Prochainement », sans bouton Jouer, avec un bouton « Suivre ce jeu »), `prix` et `plateforme` (facultatifs : texte de l'onglet « Infos » ; par défaut « Gratuit, sans compte » et « Navigateur, installable » pour un jeu sorti, « À préciser » et « Navigateur » pour un jeu à venir ; **n'affirmer qu'un jeu est gratuit que si c'est vérifié**), `banner` (image large), `focus` (cadrage de la bannière, par exemple `"72% 50%"`), `poster` (affiche verticale, facultative) et `screenshots` (liste de `src` et `alt`, **uniquement de vraies captures du jeu** : l'affiche et la bannière sont déjà affichées ailleurs sur la fiche ; sans capture, l'onglet « Captures » n'apparaît pas).
4. Ajouter les images dans `covers/` : bannière d'environ 1600 px de large (200 Ko ou moins), captures en PNG ou JPEG.
5. Pour annoncer une nouveauté, ajouter une entrée dans `news` (`date` au format `AAAA-MM-JJ`, `game` = `id` du jeu ou vide pour le studio, `title`, `text`). Elle apparaît dans « Nouveautés » et dans l'onglet « Nouveautés » de la fiche du jeu.
6. Changer la valeur de `?v=` dans les liens `style.css` et `app.js` de `index.html` si le style ou le script a changé (voir section 5, point 9).
7. Envoyer sur `main` : la boutique se met à jour toute seule.

Les jeux n'affichent pas de numéro de version : les mises à jour sont automatiques et passent par le journal (`news`), mis à jour **à la main** pour l'instant.

## 4. Le kit d'installation d'un jeu

Dossier `kit-jeu/` de ce dépôt. À copier à la racine du jeu :

- `manifest.webmanifest` : nom, couleurs, icônes. Adapter `name`, `short_name`, `description`.
- `sw.js` : service worker. **Adapter la constante `JEU`** (nom du dépôt en minuscules). Stratégie : réseau d'abord, copie en cache, cache en secours hors-ligne. Pour forcer un nettoyage, changer `VERSION`.
- `noctiloom-pwa.js` : affiche le bouton « Installer le jeu » et explique la marche à suivre sur iPhone.
- `icons/icon-192.png`, `icons/icon-512.png` : icônes du jeu.
- `.github/workflows/pages.yml` : publication sur Pages.
- `.github/workflows/discord-release.yml` : crée une Release GitHub et prévient Discord à chaque tag `vX.Y.Z` (le tag ne sert qu'à cela, voir section 7).
- `CONSIGNES-CHATGPT.md` : les règles à donner à l'IA qui développe le jeu.

Dans le `<head>` de `index.html` du jeu : `<link rel="manifest" href="manifest.webmanifest">`, et `<script src="noctiloom-pwa.js" defer></script>` avant `</body>`. Tous les chemins doivent être **relatifs**, car le jeu est servi sous `/<nom-du-dépôt>/`.

## 5. Problèmes rencontrés (et état)

1. **Domaine partagé entre la boutique et les jeux** : tous les sites sont sur `noctiloom-studio.github.io`, donc ils partagent les caches du navigateur. Le premier service worker de la boutique aurait supprimé les caches des jeux. **Corrigé** : chaque cache a un préfixe propre (`noctiloom-boutique-…`, `noctiloom-<jeu>-…`), et le service worker de la boutique ne gère plus que ses fichiers.
2. **Last Signal : liste blanche de fichiers** : son `pages.yml` ne copie que certains fichiers et dossiers vers le site publié. Tout nouveau fichier ou dossier à la racine doit être ajouté à ces lignes `cp`, sinon il n'est pas en ligne. **Corrigé** pour le kit d'installation, à garder en tête ensuite.
3. **Aetherium : test « Verify static game » en échec intermittent** entre le 26 et le 28 novembre 2026 (échecs sur `dc00506`, `8133d05` et `3ac5990`). Le scénario en cause est toujours le même : **« Annales fits 320 »**, dans `tests/chromatic-browser-smoke.mjs`, ligne 344 (le troisième des quatre scénarios de l'étape « Exercise the booster gallery in real Chromium »). Il exigeait des boutons d'au moins 44 px à 320 px de large, or l'un d'eux (« Sylve, l'Éclaireuse ») était mesuré à 43,9998 px malgré `min-height:44px` : un arrondi interne du navigateur, pas un défaut d'affichage. **Corrigé** par une tolérance de 0,1 px (commit `cf91972`, 28 novembre 2026). Les trois dernières exécutions sur `main` réussissent (`2f7689e`, `bff7ce6`, `cf91972`), mais seule la dernière contient le correctif : les deux précédentes ont réussi sans lui, ce qui confirme l'intermittence. **Mise à jour du soir du 28 novembre 2026 : le contrôle a de nouveau échoué**, sur `64b5c34` (un commit de documentation seule, donc sans effet sur le jeu), cette fois au quatrième scénario, `tests/onboarding-browser-smoke.mjs` ligne 154 (`assert.deepEqual(exceptions,[])` : le test exige zéro exception JavaScript). L'exception relevée est `NotSupportedError: Failed to execute 'showPopover' on 'HTMLElement': Not supported on elements that are not popovers`. Le seul appel à `showPopover` est dans `src/main.js` (fonction `openSheet`, ligne 73). **Hypothèse, non reproduite** : `openSheet` teste `mobileView.matches` en direct, alors que l'attribut `popover` n'est posé que par `syncMobileSheets`, qui s'exécute sur l'événement `change` de cette requête média, c'est-à-dire un peu plus tard ; si le test redimensionne l'écran puis clique tout de suite, la page peut brièvement avoir un état incohérent. Correctif envisagé, **non appliqué** (c'est du code du jeu) : dans `openSheet`, poser l'attribut `popover="manual"` s'il manque avant d'appeler `showPopover()`. Conclusion : le test est fragile sur **au moins deux scénarios** (Annales, corrigé par une tolérance ; onboarding, en attente). Aucun lien avec la plateforme, et la publication du jeu n'a jamais été bloquée. **À part** : le contrôle « Development sandbox checks » de la branche `dev` d'Aetherium échoue sur ses six derniers envois (27 novembre 2026) ; sa cause n'a pas été examinée.
4. **Aetherium : conflit de casse sous Windows** : `docs/ECONOMY-AUDIT.md` et `docs/economy-audit.md` n'existent qu'en un seul exemplaire sous Windows, ce qui fait apparaître un faux fichier modifié. **À régler** en renommant l'un des deux.
5. **Anciennes adresses** : les anciennes adresses des jeux (avant le passage dans l'organisation) ne redirigent plus. Les liens des README et des licences ont été mis à jour, mais les anciens liens partagés ailleurs (Discord, réseaux) sont à remplacer.
6. **Sauvegardes des joueurs** : elles sont stockées dans le navigateur (`localStorage`) et liées à l'adresse du site. Un joueur qui avait une sauvegarde sur l'ancienne adresse ne la retrouve pas sur la nouvelle. Aetherium propose déjà une sauvegarde exportable ; à vérifier pour Last Signal.
7. **Signature** : dans tous les fichiers (licences, README, `package.json`, documentation), seul **Noctiloom Studio** apparaît comme auteur. **Corrigé.** Reste l'historique Git, qui conserve les noms et e-mails des anciens commits (voir les optimisations).
8. **Dépôt `Aetherium-7a072`** : ressemble à une copie de test, volontairement absent du catalogue.
9. **Mélange d'anciens et de nouveaux fichiers après une mise à jour** (constaté le 28 novembre 2026) : GitHub Pages autorise le navigateur à réutiliser un fichier pendant 10 minutes. Un visiteur pouvait donc recevoir la nouvelle page avec l'ancien style, et voir une boutique cassée. **Corrigé** de deux façons : `index.html` appelle `style.css?v=…` et `app.js?v=…`, et le service worker de la boutique redemande toujours les fichiers au serveur. **Règle : à chaque modification de `style.css` ou de `app.js`, changer la valeur de `?v=` dans `index.html`** (par exemple `20261129a`). En cas de doute, `Ctrl + F5` force le rechargement.
10. **iPhone et iPad** : pas de fenêtre d'installation automatique, d'où l'explication affichée par `noctiloom-pwa.js`.

## 6. Optimisations possibles

- **Icônes** : remplacer les icônes provisoires de Last Signal par une vraie icône du jeu.
- **Captures d'écran** : ajouter de vraies captures de jeu pour Aetherium (la fiche n'a pour l'instant pas d'onglet « Captures », faute de capture ; Last Signal en a une, Outer Reach n'est pas sorti).
- **Journal automatique** : une GitHub Action pourrait ajouter une entrée dans `news` à chaque tag d'un jeu, au lieu de le faire à la main.
- **Images** : convertir les bannières en WebP pour les alléger encore.
- **Hors-ligne complet** : aujourd'hui le cache se remplit au fil de la navigation (un fichier jamais chargé n'est pas disponible hors-ligne). On peut précharger une liste de fichiers à l'installation du service worker.
- **Polices Google** (Last Signal) : indisponibles hors-ligne, le jeu utilise des polices de remplacement. On peut les héberger dans le dépôt.
- **Build `dist/` de Last Signal** (itch.io) : à vérifier, il ne contient peut-être pas les fichiers d'installation.
- **Actions GitHub** : GitHub signale que Node.js 20 est obsolète pour `actions/checkout@v4` et `actions/setup-node@v4`. Prévoir une montée de version.
- **Discord** : renseigner le lien d'invitation dans `catalog.json` (`discord`) et le secret `DISCORD_WEBHOOK` dans chaque jeu pour activer les annonces.
- **Vérification du catalogue** : une Action pourrait contrôler que chaque `repo` du catalogue existe et que son site répond.
- **Redirection des anciennes adresses** : une page de redirection sur l'ancien site des jeux pourrait rediriger les anciens liens vers les nouvelles adresses.
- **Historique Git** : les anciens commits affichent encore l'ancien nom d'auteur et une adresse e-mail personnelle. Pour les prochains commits, utiliser le nom « Noctiloom Studio » et activer *Settings → Emails → Keep my email addresses private* sur GitHub. Réécrire l'historique existant est possible mais destructif (à ne faire qu'en connaissance de cause).

## 7. Publier une mise à jour

- **Jeu** : envoyer sur `main`, le site se met à jour automatiquement. Les joueurs reçoivent la nouvelle version au prochain chargement (réseau d'abord).
- **Annonce aux joueurs** : ajouter une entrée dans `news` de `catalog.json` (aucun numéro de version n'est affiché).
- **Release GitHub et annonce Discord** (facultatif) : créer un tag `vX.Y.Z`. Le tag sert **uniquement** à cela : il n'est ni affiché dans le jeu ni reporté dans `catalog.json`, et il ne faut pas le confondre avec la constante `VERSION` de `sw.js` (cache hors-ligne) ni avec la version du format de sauvegarde.
- **Boutique** : modifier `catalog.json`, envoyer sur `main`.

Les messages de commit, les commentaires et la documentation sont rédigés **en français**.
