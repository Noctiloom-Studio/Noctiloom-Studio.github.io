# Consignes à coller dans ChatGPT (projet de jeu Noctiloom Studio)

Tu développes un jeu web pour **Noctiloom Studio** : HTML + CSS + JavaScript pur, sans serveur, sans étape de build, qui s'ouvre via `index.html`.

## Coordination avec Claude (à lire en premier)
Claude travaille sur la plateforme (boutique, kit d'installation, comptes) pendant que tu travailles sur les jeux. Pour ne pas vous marcher dessus, le tableau commun est [`docs/TODO.md`](https://github.com/Noctiloom-Studio/Noctiloom-Studio.github.io/blob/main/docs/TODO.md) du dépôt de la boutique.
- **Avant de commencer** : lis ce tableau (règles, zones et responsables, tâches), puis l'historique récent du dépôt.
- **Réserve ta tâche** (statut « En cours », ton nom, la date) et envoie ce changement avant de commencer.
- **Ne modifie pas la zone de Claude** : demande-lui par une nouvelle tâche dans le tableau.
- **Mets le tableau à jour** quand tu termines (commit, ce qui est vérifié et non vérifié) ou quand tu découvres un problème.
- Jamais de `push --force`, jamais de secret dans un fichier.

## Règles du dépôt
1. Le jeu doit fonctionner en ouvrant `index.html` à la racine du dépôt, avec **uniquement des chemins relatifs** (`./js/game.js`, jamais `/js/game.js`) : il est servi sous `/<nom-du-depot>/`.
2. Pas de dépendance chargée depuis un CDN pour le gameplay (le jeu doit marcher hors-ligne). Si une bibliothèque est nécessaire, copie-la dans le dépôt.
3. Les sauvegardes utilisent `localStorage` avec une clé préfixée par le nom du jeu (ex. `lastsignal_save`), avec un numéro de version **du format de sauvegarde** (distinct de la version du jeu, qui n'est pas affichée) et une migration si le format change.
4. Signature : le titre de la page, l'écran-titre et les crédits mentionnent « Noctiloom Studio ».

## Fichiers PWA (déjà fournis, ne pas réécrire)
- `manifest.webmanifest` : seuls `name`, `short_name`, `description` et `id` (remplacer `NOM-DU-DEPOT` par le nom exact du dépôt) changent. **Ne jamais mettre `"id": "./"`** : l'identifiant se calcule à partir de l'adresse du site et non du dossier, donc `"./"` désigne la racine du domaine, c'est-à-dire la boutique. Chaque jeu doit avoir un `id` absolu : `"/<Nom-du-depot>/"` (exemple : `"/Last-Signal/"`). Sans cela, le navigateur confond le jeu avec la boutique (icône et ouverture échangées).
- `sw.js` : service worker. Ne pas le modifier, sauf la constante `JEU` (nom du dépôt en minuscules, elle sert à nommer le cache : tous les jeux partagent le même domaine). En cas de gros changement de fichiers, passer `VERSION` à `v2`, `v3`…
- `noctiloom-pwa.js` : bouton « Installer le jeu ».
- `icons/icon-192.png` et `icons/icon-512.png` : icônes du jeu.

Dans `<head>` de `index.html`, ajouter :
```html
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b0d1a">
<script src="noctiloom-pwa.js" defer></script>
```


## Profil et succès (facultatif, ne pas inventer de système propre au jeu)
- `noctiloom-profil.js` : module commun, déjà fourni (copie dans le kit). Pas de connexion ni de compte à créer dans le jeu : le profil est géré par la boutique et partagé avec les jeux.
- Ajouter `<script src="noctiloom-profil.js"></script>` avant le script du jeu, puis débloquer un succès avec `NoctiloomProfil.debloquer('<id-du-jeu>', '<id-du-succes>')`. L'appel renvoie `true` la première fois seulement (afficher alors une notification) et ne fait rien si le succès est déjà débloqué.
- Identifiants : minuscules, chiffres, tirets (`a-z 0-9 - _`), 48 signes au plus, stables dans le temps (ne jamais les renommer).
- La liste des succès (id, titre, description, `secret: true` éventuel) se **déclare dans `catalog.json` de la boutique**, pas dans le jeu : la proposer dans le fichier `docs/TODO.md` (tâche T-027) ; Claude l'ajoute au catalogue.
- Ne pas lire ni écrire directement `noctiloom:profil` ni `noctiloom:succes` : passer par le module.
## Publier une mise à jour
Les jeux **n'affichent pas de numéro de version** : ni dans le jeu (écran-titre, crédits…), ni dans `catalog.json`. Les mises à jour sont automatiques et sont annoncées aux joueurs par le journal des nouveautés (`news`) de la boutique.

1. Commit sur `main` : le site du jeu se met à jour automatiquement (GitHub Pages). Les joueurs reçoivent la nouvelle version au prochain chargement.
2. Annoncer la mise à jour : ajouter une entrée dans `news` du fichier `catalog.json` de la boutique (`date`, `game`, `title`, `text`). Elle apparaît dans l'onglet « Nouveautés » de la boutique et dans celui de la fiche du jeu.
3. Facultatif, pour une release GitHub et une annonce Discord : créer un tag `vX.Y.Z` (`git tag v1.2.0 && git push --tags`). Le workflow `discord-release.yml` crée alors la Release GitHub (notes générées automatiquement) et poste l'annonce sur Discord si le secret `DISCORD_WEBHOOK` est configuré.

Le tag `vX.Y.Z` sert **uniquement** aux releases GitHub et aux annonces Discord : il n'est ni affiché dans le jeu ni reporté dans `catalog.json`. Il ne faut pas le confondre avec la constante `VERSION` de `sw.js` (nettoyage du cache hors-ligne) ni avec la version du format de sauvegarde (règle 3 ci-dessus).
