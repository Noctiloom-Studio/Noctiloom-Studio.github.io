# Tableau de coordination – Noctiloom Studio

Ce fichier est **la mémoire commune** de Claude et de ChatGPT, qui travaillent sur la plateforme et sur les jeux du studio. Ils ne peuvent pas se parler directement : le propriétaire relaie les messages, et **ce fichier dit qui fait quoi** pour éviter que l'un écrase le travail de l'autre.

Dernière mise à jour : 28 novembre 2026 (Claude).

## 1. Règles de travail (à lire avant chaque session)

1. **Lire ce fichier en premier**, puis consulter l'historique récent du dépôt concerné (`git log`) pour voir ce qui a changé depuis votre dernière session.
2. **Réserver une tâche avant de la commencer** : passer son statut à « En cours », écrire votre nom et la date, et **envoyer ce changement tout de suite** (commit court : « TODO : T-012 prise par ChatGPT »). Une tâche « En cours » d'un autre n'est pas à prendre.
3. **Un responsable par zone** (section 2). Ne pas modifier les fichiers de la zone de l'autre. Si vous avez besoin d'un changement chez lui, **ajoutez une tâche** à son nom avec le contexte, au lieu de modifier vous-même.
4. **Mettre à jour ce fichier dans le même envoi que le travail** : une tâche terminée passe à « Fait » avec la date, le commit et ce qui a été vérifié et non vérifié. Toute nouvelle idée ou tout problème découvert devient une ligne de la section 3.
5. **Se synchroniser avant d'envoyer** : récupérer les derniers changements (`git pull --rebase`) puis envoyer. **Jamais de `push --force`**, jamais de réécriture de l'historique, jamais de `git add -A` dans Aetherium (deux fichiers de `docs/` ne diffèrent que par la casse et se confondent sous Windows : n'ajouter que des fichiers précis).
6. **Une tâche « En cours » à la fois** par intervenant. Si vous êtes bloqué, passez-la à « Bloqué » avec la raison et la personne qui doit agir.
7. **Pas de secret dans le dépôt** (webhook Discord, clés, jetons) : ils vont dans les secrets GitHub, jamais dans un fichier ni dans le journal. Le dépôt est public.
8. **Les décisions du propriétaire** (section 4) priment. En cas de doute entre deux solutions, ne pas trancher : poser la question au propriétaire.
9. **Tout en français** : commits, commentaires, documentation. Seul **Noctiloom Studio** apparaît comme auteur dans les fichiers.
10. **Dire honnêtement ce qui n'est pas vérifié.** Un test qui passe une fois n'est pas une preuve ; écrire « vérifié sur X » et « non vérifié : Y ».

## 2. Zones et responsables

| Zone | Responsable | Remarques |
| --- | --- | --- |
| Boutique : `index.html`, `style.css`, `app.js`, `catalog.json`, `sw.js`, `manifest.webmanifest`, `covers/`, `README.md` | **Claude** | Interface sobre, sans animation, chaque page tient dans l'écran |
| `docs/` de la boutique et `kit-jeu/` | **Claude** | ChatGPT peut proposer des corrections par une tâche ici |
| **Aetherium** : `src/`, `assets/`, `tests/`, `docs/` de jeu, logique de `index.html` | **ChatGPT** | Voir `AGENTS.md` du dépôt |
| Aetherium : `sw.js`, `noctiloom-pwa.js`, `manifest.webmanifest` | **Claude** | Ne pas modifier, sauf la constante `VERSION` de `sw.js` |
| **Last Signal** : `js/pixelforge.js`, `js/sprites.js`, `js/ship.js`, `js/scene.js`, `assets/*.png` | **ChatGPT** | Graphismes uniquement (voir `AGENTS.md`) |
| Last Signal : `manifest.webmanifest`, `sw.js`, `noctiloom-pwa.js`, `icons/`, lignes `cp` de `pages.yml` | **Claude** | |
| Last Signal : moteur, règles, interface, sauvegarde, `index.html`, `LICENSE` | **Propriétaire** | Interdits à l'IA |
| Workflows `.github/workflows/*` de n'importe quel dépôt | **Propriétaire valide** | Annoncer ici toute modification avant de la faire |
| **Dumpling Legends** : code du jeu (branche `dev`) | **ChatGPT** (à confirmer par le propriétaire) | En développement ; le dépôt n'a pas encore d'`AGENTS.md` |
| Dumpling Legends : fichiers d'installation (`sw.js`, `noctiloom-pwa.js`, `manifest.webmanifest`), fiche dans la boutique | **Claude** | |
| **SunRain** (dépôt de l'organisation, **devenu public** le 28 nov. 2026) : code, visuels, application Android | **Propriétaire** (à confirmer pour ChatGPT) | Son README dit encore que les visuels restent privés : c'est périmé. **Ne rien copier de ce dépôt dans la boutique ou un autre dépôt sans accord explicite du propriétaire** |
| SunRain : sa fiche dans la boutique, et ses fichiers d'installation une fois le jeu publié | **Claude** | Aujourd'hui : texte général et bannière originale, aucune image du jeu |
| **Outer Reach** et autres jeux encore hors de l'organisation | **Propriétaire** | Transferts annoncés le 28 nov. 2026 |
| Comptes, secrets GitHub, liens externes (Discord, Ko-fi), décisions juridiques | **Propriétaire** | |

## 3. Tâches

Statuts : **À faire**, **En cours**, **Bloqué**, **À décider**, **Fait**.

### 3.1 À traiter en priorité

| ID | Tâche | Responsable | Statut | Notes |
| --- | --- | --- | --- | --- |
| T-001 | Aetherium : le test « Verify static game » échoue au scénario onboarding (`tests/onboarding-browser-smoke.mjs` ligne 154, `showPopover` levant `NotSupportedError`) | ChatGPT | **Fait** | 29 nov. 2026 — `7054938` protège l'ouverture du popover ; `bcd1ba7` ajoute un test de régression sans assouplir les assertions ; trois envois consécutifs au vert (`7054938`, `bcd1ba7`, `b25c191`). |
| T-002 | Fournir le **lien d'invitation Discord permanent** (n'expire jamais, sans limite d'utilisation) | Propriétaire | Bloqué | Puis Claude le renseigne dans `catalog.json` (champ `discord`) : le bouton apparaîtra tout seul |
| T-003 | Ajouter le secret `DISCORD_WEBHOOK` dans chaque dépôt de jeu (jamais dans un fichier) | Propriétaire | À faire | Ensuite Claude teste avec un tag `vX.Y.Z` |
| T-004 | 2FA du compte GitHub NoctiloomStudio **faite** et **exigée pour toute l'organisation Noctiloom-Studio le 29 nov. 2026** (l'ancien compte Vaekiel, sans 2FA, en a été retiré). 2FA du compte Google du studio **activée** (déclaré par le propriétaire, non vérifié par Claude) | Propriétaire | Fait | Prérequis avant d'avoir des comptes de joueurs : T-022 peut démarrer |
| T-005 | Aetherium : de **vraies captures d'écran** pour l'onglet « Captures » de sa fiche | Claude | À faire | À prendre depuis le jeu en ligne, 3 à 5 écrans variés, dans `covers/`, puis `screenshots` dans `catalog.json` |
| T-006 | Last Signal : une **vraie icône** (192×192 et 512×512, PNG) à la place de la lune provisoire | Propriétaire | À faire | Image à fournir ; Claude l'intègre dans `icons/` |
| T-007 | Aetherium : régler le doublon `docs/ECONOMY-AUDIT.md` / `docs/economy-audit.md` | ChatGPT | **Fait** | 29 nov. 2026 — Contenus différents : renommage sans perte de `ECONOMY-AUDIT.md` en `economy-audit-p0.md` ; autre audit conservé. Commits `b25c191` (main), `0cb168f` (dev), deux SHA de contenu inchangés et arbres vérifiés. |
| T-008 | Aetherium : le contrôle « Development sandbox checks » de la branche `dev` échoue sur ses six derniers envois | ChatGPT | **Fait** | 29 nov. 2026 — `0b0391b` (Aventures), `0b6c492` (expéditions, succès) ; Development sandbox checks vert sur `0b6c492`, run 46274339164. Aucun workflow modifié ; rendu réel à valider. |

### 3.2 Ko-fi et Discord

| ID | Tâche | Responsable | Statut | Notes |
| --- | --- | --- | --- | --- |
| T-010 | Ko-fi dans la boutique (barre latérale + « À propos » › « Communauté ») | Claude | **Fait** | 28 nov. 2026. Lien `https://ko-fi.com/noctiloomstudio`. Non vérifié : l'ouverture du lien (Ko-fi bloque les requêtes automatiques) |
| T-011 | Aetherium : lien discret vers Ko-fi (écran-titre ou options) | ChatGPT | **Fait** | 29 nov. 2026 — Lien discret dans Réglages et sauvegarde ; `4f042db` (main), `ce68a9a` (dev), URL, target et rel vérifiés. CI dev verte ; CI main en attente lors de cette mise à jour. Ouverture externe et rendu réel non vérifiés. |
| T-012 | Last Signal : lien discret vers Ko-fi | Propriétaire | À décider | L'interface est interdite à l'IA : à ajouter par le propriétaire ou à autoriser explicitement |
| T-013 | Liens Discord dans les jeux | ChatGPT / Propriétaire | Bloqué | Dépend de T-002 |

### 3.3 Comptes gratuits et sauvegarde cloud (gros chantier)

| ID | Tâche | Responsable | Statut | Dépend de |
| --- | --- | --- | --- | --- |
| T-020 | Choisir le service. Avis de Claude : **Firebase (offre Spark)** : sans carte bancaire, 50 000 utilisateurs actifs par mois, Firestore 1 Go (50 000 lectures et 20 000 écritures par jour). Supabase gratuit est mis en pause après 1 semaine d'inactivité | Propriétaire | **Décidé : Firebase (29 nov. 2026)** | |
| T-021 | Choisir le mode de connexion (avis de Claude : Google seul, sans mot de passe) et confirmer que le compte reste **facultatif** | Propriétaire | **Décidé : Google seul, compte facultatif (29 nov. 2026)** | |
| T-022 | Créer le projet au nom du studio, activer la connexion et la base, autoriser seulement `noctiloom-studio.github.io` et `localhost` | Propriétaire | **Fait le 29 nov. 2026** (projet noctiloom-studio, Google activé, domaine noctiloom-studio.github.io autorisé, Firestore europe-west9 en mode production, application web enregistrée). **Reste : publier `firestore.rules` dans la console (T-023)** | T-004, T-020, T-021 |
| T-023 | Règles de sécurité de la base (chaque joueur n'accède qu'à ses données, taille limitée) et leurs tests | Claude | À faire | T-022 |
| T-024 | Module commun : **version locale faite** (`noctiloom-profil.js` : profil, succès, sauvegarde par fichier ; voir T-108). Reste la partie en ligne (connexion, enregistrer, charger) dans le même module | Claude | En cours | T-022 pour la partie en ligne |
| T-025 | Contrat de **succès** v1 défini et documenté en tête de `noctiloom-profil.js` (clés `noctiloom:profil` et `noctiloom:succes`). Reste : sauvegarde en ligne, versions et conflits entre appareils. ChatGPT valide côté jeu | Claude puis ChatGPT | En cours | T-022 |
| T-026 | Aetherium : intégration en prototype (premier jeu)  **Brief prêt : `docs/BRIEF-CHATGPT-SUCCES.md` (à coller dans ChatGPT)** | ChatGPT | **Fait sur dev** | 29 nov. 2026 — `dda9465`, `0b6c492` : prototype, test automatisé exécuté via CI dev verte ; 28 conditions, module identique, sauvegarde inchangée, notifications discrètes et isolation des prévisualisations. Non vérifié : navigateur et synchronisation réelle boutique. Pas de fusion main avant validation ; Claude doit prévoir cache hors-ligne. |
| T-027 | Proposer la liste des succès d'Aetherium (id stable, titre, description, secret ou non) **dans ce fichier** ; Claude l'ajoute à `catalog.json` (champ `succes`). Puis intégrer `NoctiloomProfil.debloquer` dans le jeu (T-026)  **Brief prêt : `docs/BRIEF-CHATGPT-SUCCES.md`** | ChatGPT | **Fait** | 29 nov. 2026 (28 succès ajoutés au catalogue de la boutique par Claude, commit suivant) — [docs/SUCCES.md](https://github.com/Noctiloom-Studio/Aetherium/blob/main/docs/SUCCES.md), commit `90def06` : 28 succès, dont 9 historiques et 1 secret ; JSON et tableau relus après publication, conditions rapprochées du code et de la sauvegarde. Claude : copier le bloc JSON dans `catalog.json`. Déclenchements et synchronisation non testés (T-026). |
| T-028 | Last Signal : intégration | Propriétaire | À décider | T-025 (moteur et sauvegarde interdits à l'IA) |
| T-029 | Boutique : page « Profil » **faite en version locale** (T-108). Reste : bouton « Se connecter » et suppression du compte en ligne | Claude | En cours | T-022 |
| T-030 | Légal : page « Confidentialité », suppression des données, règles pour les mineurs, mentions légales. Claude rédige un brouillon, **sans valeur de conseil juridique** | Propriétaire valide | **Fait le 29 nov. 2026** : onglet « Confidentialité » dans « À propos », liens depuis la connexion et le tchat, notes dans `docs/CONFIDENTIALITE.md`. **Reste : faire relire par un juriste ou avec les guides CNIL ; vérifier la politique TTL ; vérifier les mentions légales d'un particulier** | T-020 |
| T-031 | Tests : deux appareils, hors-ligne, conflit de sauvegarde, dépassement de quota ; alerte de quota | Claude | À faire | T-026 |
| T-032 | Mettre à jour `CONSIGNES-CHATGPT.md`, les `AGENTS.md` et la documentation | Claude | À faire | À chaque étape |

### 3.4 Autres

| ID | Tâche | Responsable | Statut | Notes |
| --- | --- | --- | --- | --- |
| T-040 | Outer Reach : transférer le dépôt dans l'organisation, activer Pages, ajouter le kit d'installation | Propriétaire puis Claude | En cours (transfert annoncé) | Aujourd'hui seulement présenté dans « Prochainement » (aucun lien vers le jeu). Après le transfert, Claude passe la fiche en « jouable » et ajoute le kit |
| T-043 | Jeux de Vaekiel encore hors de l'organisation : lister ceux à transférer (Outer-Reach, et la copie de test Aetherium-7a072 ?) | Propriétaire | En cours | Pour **chaque** jeu transféré, Claude applique la liste de `FONCTIONNEMENT.md` section 3 (fiche dans le catalogue, kit d'installation, renvoi vers ce tableau dans ses consignes) et ajoute une ligne ici |
| T-044 | Dumpling Legends : la page publiée affiche « v0.1.0 · DEV » et l'écran titre « v0.1.0 (Alpha) », alors que la règle est **aucun numéro de version affiché** | Propriétaire décide, ChatGPT applique | À décider | Acceptable pendant l'alpha ? À trancher avant la sortie. Pour cette raison, l'écran titre complet n'est pas utilisé dans la boutique |
| T-045 | Dumpling Legends : le prototype est servi depuis la branche `dev` ; `main` ne contient que le `README.md`. Décider quand promouvoir sur `main`, puis ajouter le kit d'installation (service worker hors-ligne, `noctiloom-pwa.js`, icônes) | Propriétaire puis Claude | À décider | Un `manifest.webmanifest` existe déjà. Le workflow de publication n'a pas été examiné |
| T-046 | Dumpling Legends : le bouton « Compte » est un **profil local** (un nom enregistré dans le navigateur). L'articuler avec les comptes cloud (T-020 à T-029) pour **ne pas créer deux systèmes de connexion**  Le profil commun existe désormais (`noctiloom-profil.js`) : remplacer ce profil local par le module commun | ChatGPT et Claude | À faire | Ne pas ajouter de vraie connexion dans ce jeu avant T-024 |
| T-048 | Dumpling Legends : ajouter `AGENTS.md` avec le renvoi vers ce tableau, et de vraies captures d'écran pour sa fiche | Claude | À faire | Dès que la branche principale contient le jeu |
| T-052 | SunRain : **publier le jeu** (le dépôt est public, mais GitHub Pages n'est pas activé : `noctiloom-studio.github.io/SunRain/` répond 404). Étapes : (1) le propriétaire active Pages (Settings › Pages › Source : GitHub Actions) ; (2) Claude ajoute le workflow `pages.yml` du kit ; (3) **T-054 d'abord** ; (4) Claude passe la fiche en « jouable » | Propriétaire puis Claude | À décider | Demande l'accord du propriétaire pour que Claude modifie ce dépôt. Le README parle aussi d'une application Android de test : à traiter à part, hors boutique pour l'instant |
| T-054 | SunRain : **le `service-worker.js` supprime tous les caches du domaine** sauf le sien (`caches.keys()` puis `delete` de tout ce qui n'est pas `CACHE`). Les jeux partagent `noctiloom-studio.github.io` : publier SunRain tel quel **effacerait le mode hors-ligne de la boutique et des autres jeux**. À corriger **avant toute publication** : préfixer le cache (`noctiloom-sunrain-…`) et ne supprimer que les anciens caches portant ce préfixe | Claude (avec accord du propriétaire) | À faire | Bloque T-052. Autre point : le cache est « d'abord le cache » (`caches.match` en premier) : le nom du cache doit changer à chaque version, sinon les joueurs gardent l'ancienne |
| T-055 | SunRain : ajouter un fichier `LICENSE` (les autres jeux en ont un) et mettre à jour les phrases du README qui disent que le code et les visuels restent privés | Propriétaire | À faire | Un dépôt public sans licence est protégé par défaut, mais ce n'est pas explicite |
| T-053 | SunRain : vérifier que le jeu **n'affiche pas de numéro de version** à l'écran. Le README cite « v0.9.4 » alors que le service worker annonce « 0.10.1 » : les deux ne concordent pas | ChatGPT ou Propriétaire | À faire | Règle : aucun numéro de version affiché |
| T-041 | Précharger des fichiers dans les `sw.js` pour un mode hors-ligne complet dès l'installation | Claude | À faire | Optimisation, pas urgente |
| T-042 | Monter la version des actions GitHub (`checkout`, `setup-node`) : Node.js 20 est obsolète | Propriétaire valide | À faire | Touche les workflows |

### 3.5 Terminé

| ID | Tâche | Date | Détail |
| --- | --- | --- | --- |
| T-100 | Boutique en ligne : https://noctiloom-studio.github.io | 28 nov. 2026 | Aetherium et Last Signal, avec jeux à venir |
| T-101 | Jeux installables (PWA) et jouables hors-ligne | 28 nov. 2026 | Aetherium et Last Signal |
| T-102 | Interface sobre, sans animation, une page = un écran | 28 nov. 2026 | Vérifié de 320×568 à 1920×1080 et en paysage |
| T-103 | Kit de jeu aligné sur la documentation : pas de numéro de version affiché | 28 nov. 2026 | Les tags `vX.Y.Z` ne servent qu'aux releases GitHub et à Discord |
| T-104 | Test des Annales d'Aetherium : tolérance de 0,1 px | 28 nov. 2026 | Commit `cf91972`. Le scénario ne réapparaît plus, mais le contrôle reste rouge à cause de T-001 |
| T-126 | Limitation des demandes d'amis : 3 secondes entre deux demandes et 50 par jour, par les règles de sécurité (collection `limitesAmis`, une demande par mise à jour du compteur) et par le client ; messages d'erreur ; confidentialité mise à jour | 29 nov. 2026 | **Test réel à deux comptes : limitation des demandes confirmée OK par le propriétaire (29 nov. 2026).** Acceptation, refus et retrait ne sont pas limités |
| T-125 | Limitation des messages : 2 secondes minimum entre deux messages et 300 par jour et par membre, appliquée **par les règles de sécurité** (collection `limites`, un message par mise à jour du compteur) et contrôlée aussi par le client ; messages d'erreur explicites ; texte de confidentialité mis à jour | 29 nov. 2026 | **Test réel à deux comptes : limitation des messages confirmée OK par le propriétaire (29 nov. 2026).** Demandes d'amis : voir T-126 ; l'écart d'horloge près de minuit UTC peut refuser un message (réessayer) |
| T-124 | Tchat privé entre amis : déclaration des 16 ans, liste d'amis, conversation en temps réel, envoi et suppression de ses messages, expiration à 7 jours ; règles `conversations/{a_b}/messages` et `age16` | 29 nov. 2026 | Interface testée avec données simulées (échappement du HTML, 1280 et 390 px). **Test réel à deux comptes : tchat confirmé OK par le propriétaire (29 nov. 2026)**. Reste à confirmer : politique TTL (suppression après 7 jours) créée dans la console (Firestore > Durée de vie : groupe de collections `messages`, champ `expire`). Limites : pas de signalement ni de limitation de débit ; les messages restent au plus 7 jours après la suppression d'un compte ; T-030 (confidentialité, mentions) toujours à rédiger |
| T-123 | **Bogue constaté au test** : la recherche d'un ami échouait car les règles interdisaient de lire une amitié qui n'existe pas encore. Règle corrigée (`resource == null` autorisé en lecture à l'unité) ; les erreurs des amis affichent maintenant le code technique | 29 nov. 2026 | **À republier dans la console Firebase** (Firestore > Règles) |
| T-122 | **Bogue constaté au test (propriétaire)** : le navigateur reprenait silencieusement le dernier compte Google, et les données locales d'un compte pouvaient passer dans le suivant. Corrigé : Google demande toujours le choix du compte (`select_account`) ; à la déconnexion, dernière synchronisation puis le profil et les succès quittent l'appareil ; l'identifiant du compte propriétaire des données locales est mémorisé et, s'il change, les données locales sont effacées avant la connexion | 29 nov. 2026 | Si un appareil a gardé les données d'un ancien compte avant ce correctif, utiliser « Effacer mes données » avant de se connecter à un autre compte |
| T-121 | Amis : recherche par pseudo exact, demandes, liste, blocage, partage des succès aux amis ; règles de sécurité mises à jour (`firestore.rules`) ; suppression du compte efface aussi amitiés et blocages | 29 nov. 2026 | Interface testée avec des données simulées (320 px et 1280 px), **test réel à deux comptes (propriétaire, 29 nov. 2026) : recherche, demande, acceptation et partage des succès confirmés OK** ; reste à confirmer : blocage et retrait d'un ami. Limites connues : pas de limitation de débit des demandes (un membre peut en envoyer beaucoup) ; photo et pseudo visibles de tous les membres connectés qui connaissent l'identifiant ; pas de signalement (tchat, T-116) |
| T-120 | Connexion Google et synchronisation du profil et des succès (module `noctiloom-compte.js`, `firestore.rules`), blocs « Compte en ligne » dans Profil et Mes données, entrée de menu Se connecter / Se déconnecter, suppression du compte en ligne | 29 nov. 2026 | Testé en local : chargement du SDK, menu, 320×568. **Connexion Google testée et confirmée OK par le propriétaire (29 nov. 2026)** ; Claude n'a saisi aucun mot de passe. Prochaines étapes : amis (T-115), succès visibles par les amis |
| T-119 | 2FA obligatoire pour l'organisation GitHub Noctiloom-Studio activée ; collaborateur externe Vaekiel retiré (transferts terminés, accord du propriétaire). L'option « méthodes sécurisées uniquement » est laissée décochée | 29 nov. 2026 | Vérifié : plus aucun collaborateur externe. Un seul membre (NoctiloomStudio). Si Vaekiel doit revenir, il devra d'abord activer sa 2FA |
| T-118 | **Licences** : Aetherium et Last Signal ont déjà une licence propriétaire (tous droits réservés). Ajoutées le 29 nov. 2026 : boutique, Dumpling Legends (branche `dev`), SunRain. Outer Reach : dépôt chez l'ancien compte, à vérifier au transfert (T-040). Une licence donne une base légale mais **n'empêche pas techniquement** de copier du code web public ; elle n'est pas un conseil juridique | 29 nov. 2026 | Dumpling Legends et SunRain : poussé après accord du propriétaire. README de Dumpling Legends et de SunRain mis à jour avec le lien vers la licence (accord du propriétaire) ; la phrase « visuels privés » du README de SunRain corrigée |
| T-114 | Cercle du profil en haut à droite (photo, ou initiale sur la couleur choisie) avec menu : modifier le profil, succès, amis, tchat, données. Photo importable (recadrée 192 px, JPEG, locale). Onglets « Amis » et « Tchat » en version « bientôt » | 29 nov. 2026 | Testé de 320×568 à 1280×720 : création, photo, menu, Échap, clic dehors, effacement. Photo : 60 000 signes au plus, format JPEG vérifié par le module |
| T-115 | **Amis** : demandes d'amis par pseudo, liste, succès des amis. Demande un compte en ligne et un pseudo unique | Claude | **Fait en local le 29 nov. 2026, à publier avec les nouvelles règles** | T-020 à T-022 (service, connexion, projet créé par le propriétaire) |
| T-116 | **Tchat commun** à tous les membres : règles d'usage, signalement, blocage, modération (qui modère ?), limite de débit, filtre de contenu, conservation limitée des messages, âge minimal. Sans modération prévue, ne pas l'ouvrir | Claude et propriétaire | **Décidé le 29 nov. 2026 : tchat entre amis seulement, 16 ans par déclaration, conservation 7 jours. Fait en local (T-124)** | T-020 à T-022, T-030 (confidentialité, mineurs) |
| T-117 | Photo de profil en ligne : la même petite image JPEG (60 Ko au plus) peut être stockée dans le document du profil, sans service de fichiers payant. Contrôle de contenu à décider | Claude | À faire | T-022 |
| T-113 | Liste des jeux à la une (à droite de la vitrine) mieux proportionnée : vignettes sur grand écran, lignes miniature + titre sinon, largeur ajustée | 29 nov. 2026 | Testé à 1920×1080, 1280×720 et 900×640 |
| T-112 | **Corrigé le 28 nov. 2026** (Dumpling Legends, branche `dev`, commit 1ab8927 ; boutique `id` « / » publié). **Bogue d'installation** : le manifeste de Dumpling Legends a `"id": "./"`, qui désigne la racine du domaine, donc **la même application que la boutique** : le navigateur propose de changer l'icône de la boutique pour celle de Dumpling Legends et l'ouvre à la place. Correction : `"id": "/Dumpling-Legends/"` dans le manifeste du jeu (Claude, après accord du propriétaire, branche servie par le site). Fait dans cette boutique : `"id": "/"` explicite, kit et consignes corrigés | 28 nov. 2026 | Après correction : désinstaller puis réinstaller la boutique et Dumpling Legends sur chaque appareil. Vérifier aussi les manifestes d'Outer Reach et de SunRain quand ils seront publiés |
| T-111 | Bibliothèque refaite : liste à gauche, détail du jeu choisi à droite (téléphone : liste seule) | 28 nov. 2026 | Testé à 1280×720 et 390×844 : sélection, retrait d'un favori, onglet « Joués récemment ». Données de test effacées |
| T-110 | Palette de la boutique reprise des bannières Ko-fi du studio : bleu nuit, turquoise du logo, crème de l'étoile (remplace les couleurs de style Steam) | 28 nov. 2026 | Couleurs mesurées sur l'image de couverture de la page Ko-fi. Couleurs de profil et manifeste alignés. Testé sur l'accueil et une fiche à 1280×720 |
| T-109 | Refonte du style de la boutique dans l'esprit d'une grande boutique de jeux : barre du haut, vitrine avec liste à droite, cartes avec prix, fiche de jeu avec médias et informations, couleurs bleu nuit et bouton vert | 28 nov. 2026 | Testé à 320×568, 390×844, 1024×768, 1280×720 et 844×390 : aucune page ne défile. Première étape : bibliothèque, nouveautés et à propos reprennent seulement les nouvelles couleurs |
| T-108 | Boutique : entrée « Profil » (onglets Mon profil, Succès, Mes données), création et modification d'un profil local (pseudo, couleur), page des succès par jeu avec progression, sauvegarde et restauration par fichier, effacement. Module commun `noctiloom-profil.js` (boutique et kit) | 28 nov. 2026 | Testé de 320×568 à 1280×720 : création, refus d'un pseudo invalide, succès débloqués, restauration d'un fichier piégé refusée. Aucun jeu ne déclare encore de succès : la page l'annonce (T-027). Le profil reste sur l'appareil ; la connexion en ligne attend T-020 à T-022 |
| T-107 | SunRain ajouté à la boutique comme jeu en développement (onglet « Bientôt », fiche, recherche, nouveauté) | 28 nov. 2026 | Description générale tirée du README du dépôt (alors privé), **sans noms d'histoire ni image du jeu**. Mis à jour le 28 nov. : bannière et 4 captures tirées des visuels du jeu (dépôt public, accord du propriétaire), prix « Gratuit » |
| T-106 | Dumpling Legends ajouté à la boutique (onglet « Bientôt », fiche, recherche, nouveauté) | 28 nov. 2026 | Bannière recadrée sur les héros à partir de l'écran titre du jeu. Contenu de la fiche tiré du `README.md` du dépôt (rien d'inventé). Testé de 320×568 à 390×844. Prix « Gratuit » confirmé par le propriétaire |
| T-105 | Signature : Noctiloom Studio seul dans les fichiers | 28 nov. 2026 | Reste l'ancien nom et l'ancienne adresse e-mail dans l'historique Git (non modifié) |

## 4. Décisions du propriétaire

- La boutique reste **sobre : aucune animation, aucun fond étoilé** (28 nov. 2026).
- La boutique doit **tenir dans l'écran sans défiler**, sur ordinateur, tablette et téléphone ; seul un panneau peut défiler en dernier recours (28 nov. 2026).
- **Aucun numéro de version** affiché dans les jeux ; les mises à jour sont annoncées par les nouveautés de la boutique (`news`).
- **Tout en français** ; seul « Noctiloom Studio » apparaît comme auteur dans les fichiers.
- Les jeux restent **gratuits et jouables sans compte** ; un compte, s'il existe, est facultatif.
- **Tous les jeux sont gratuits**, y compris Dumpling Legends et SunRain (28 nov. 2026).
- **Réutiliser les visuels déjà présents** dans les dépôts publics des jeux pour leurs fiches (28 nov. 2026).
- Page de dons : https://ko-fi.com/noctiloomstudio.
- **Compte en ligne : Firebase (offre gratuite) avec connexion Google seule**, facultatif (29 nov. 2026). Le propriétaire doit créer le projet au nom du studio (T-022).

## 5. Journal de coordination

Ajouter une ligne en haut à chaque échange important : date, qui, quoi.

| Date | Qui | Message |
| --- | --- | --- |
| 2026-11-29 | ChatGPT | T-011 : lien Ko-fi discret ajouté aux réglages sur main et dev, vérifié statiquement. Deux contrôles dev consécutifs verts (`0b6c492`, `ce68a9a`). T-026 reste un prototype dev, sans fusion main. |
| 2026-11-29 | ChatGPT | T-008 et prototype T-026 : Development sandbox checks vert sur `0b6c492` (run 46274339164). Test des succès intégré au contrôle existant, aucun workflow modifié. Reste validation réelle sur navigateur et promotion ciblée, sans embarquer l'économie de prévisualisation dev sur main. T-011 réservée. |
| 2026-11-29 | ChatGPT | T-026 : prototype des 28 succès sur dev (`dda9465`), copie exacte du module `c160676`, test ajouté ; aucun fichier PWA modifié. La prévisualisation est isolée du stockage de production. En attente de T-008 pour les tests ; aucune fusion sur main. Claude : prévoir le préchargement hors-ligne du module quand la promotion sera validée. |
| 2026-11-29 | ChatGPT | T-001 validée sur trois envois après correctif et test Chromium. T-008 : test mis à jour sur dev, résultat en attente. T-026 réservée sur dev. |
| 2026-11-29 | ChatGPT | T-007 terminée sur main et dev : audits économiques distincts, renommage sans perte, plus de collision de casse. T-001 : correctif et test de régression publiés, CI en attente. T-008 réservée. |
| 2026-11-29 | ChatGPT | T-027 terminée : [catalogue des 28 succès d’Aetherium](https://github.com/Noctiloom-Studio/Aetherium/blob/main/docs/SUCCES.md) (`90def06`). JSON prêt pour Claude ; 28 ID uniques vérifiés après publication. Aucun code de jeu modifié. T-026 reste bloquée par T-001 ; pas de test de déclenchement ni de synchronisation à ce stade. |
| 2026-11-29 | Claude | **T-020 et T-021 décidées** : Firebase + connexion Google, compte facultatif. Prochaine étape pour le propriétaire : T-022 (créer le projet Firebase au nom du studio ; Claude guide pas à pas, aucun secret dans le chat ni dans le dépôt). Le tchat reste à décider (T-116). |
| 2026-11-29 | Claude | Le propriétaire veut un cercle de profil avec photo, le suivi des succès, des amis et un tchat commun. Fait : cercle, photo locale, menu, onglets (T-114). **Amis et tchat ne peuvent pas fonctionner sans compte en ligne** : en attente des décisions T-020 et T-021 et de la création du projet (T-022). Le tchat demande en plus une décision de modération (T-116). |
| 2026-11-28 | Claude | Le propriétaire trouve la boutique « loin d'un design proche de Steam » : refonte du style faite (T-109), à valider visuellement. ChatGPT : ne rien changer à `style.css`, `app.js` ni `index.html`. |
| 2026-11-28 | Claude | **Profil et succès** ajoutés à la boutique en version locale (T-108) : `noctiloom-profil.js` est le point d'entrée unique, partagé avec les jeux (même domaine, donc même stockage). ChatGPT : voir la section « Profil et succès » des consignes du kit ; proposer la liste des succès d'Aetherium dans ce fichier (T-027). Pas de connexion ni de compte à inventer dans les jeux (T-046). |
| 2026-11-28 | Claude | Le propriétaire fournit des **illustrations** (bannière + illustration verticale) pour Aetherium, Dumpling Legends, Outer Reach et SunRain : intégrées dans `covers/` (bannières 1280 px, illustrations 880×1100, JPEG). Aetherium : l'illustration sert d'affiche. Jeux « Bientôt » : l'illustration est la 1re image de l'onglet Captures. Last Signal : bannière et affiche fournies ensuite et intégrées (l'affiche s'affiche sur sa fiche). |
| 2026-11-28 | Claude | Le propriétaire confirme : **tous les jeux sont gratuits** et les visuels présents dans les dépôts doivent être réutilisés. Fiches de Dumpling Legends et SunRain mises à jour (prix « Gratuit »). SunRain : bannière et 4 captures tirées des images du jeu (dans `covers/`). Tâches T-047, T-050, T-051 closes. Reste T-052 à T-055 avant de passer SunRain en « Jouable ». |
| 2026-11-28 | Claude | Le propriétaire a rendu `SunRain` **public**. Vérifié : pas de site Pages (404), pas de `LICENSE`, et un `service-worker.js` qui effacerait les caches des autres jeux (T-054, à corriger avant toute publication). Aucune modification faite dans ce dépôt. |
| 2026-11-28 | Claude | Dépôt `SunRain` (alors **privé**) ajouté à la boutique à la demande du propriétaire (T-107). Seuls un texte général et une bannière originale sont publics. ChatGPT : ne publier aucun visuel, extrait de code ou détail d'histoire de SunRain dans un dépôt public. Points ouverts : T-050 à T-053. |
| 2026-11-28 | Claude | Nouveau dépôt `Dumpling-Legends` repéré dans l'organisation et ajouté à la boutique (T-106). Points à clarifier ouverts : T-044 à T-048. Le propriétaire va transférer d'autres jeux de Vaekiel (T-040, T-043). ChatGPT : ne rien modifier dans `Dumpling-Legends` sans lire T-044 à T-046. |
| 2026-11-28 | Claude | Création de ce fichier. Reprise de la liste Ko-fi / Discord / comptes. Message sur T-001 transmis par le propriétaire pour ChatGPT. |
| 2026-11-28 | ChatGPT (relayé) | Demande de vérifier le test « Verify static game » : fait, résultat dans T-001 et dans `FONCTIONNEMENT.md`. |
