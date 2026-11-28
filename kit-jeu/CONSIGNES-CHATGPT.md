# Consignes à coller dans ChatGPT (projet de jeu Noctiloom Studio)

Tu développes un jeu web pour **Noctiloom Studio** : HTML + CSS + JavaScript pur, sans serveur, sans étape de build, qui s'ouvre via `index.html`.

## Règles du dépôt
1. Le jeu doit fonctionner en ouvrant `index.html` à la racine du dépôt, avec **uniquement des chemins relatifs** (`./js/game.js`, jamais `/js/game.js`) : il est servi sous `/<nom-du-depot>/`.
2. Pas de dépendance chargée depuis un CDN pour le gameplay (le jeu doit marcher hors-ligne). Si une bibliothèque est nécessaire, copie-la dans le dépôt.
3. Les sauvegardes utilisent `localStorage` avec une clé préfixée par le nom du jeu (ex. `lastsignal_save`), avec un numéro de version **du format de sauvegarde** (distinct de la version du jeu, qui n'est pas affichée) et une migration si le format change.
4. Signature : le titre de la page, l'écran-titre et les crédits mentionnent « Noctiloom Studio ».

## Fichiers PWA (déjà fournis, ne pas réécrire)
- `manifest.webmanifest` : seuls `name`, `short_name` et `description` changent.
- `sw.js` : service worker. Ne pas le modifier, sauf la constante `JEU` (nom du dépôt en minuscules, elle sert à nommer le cache : tous les jeux partagent le même domaine). En cas de gros changement de fichiers, passer `VERSION` à `v2`, `v3`…
- `noctiloom-pwa.js` : bouton « Installer le jeu ».
- `icons/icon-192.png` et `icons/icon-512.png` : icônes du jeu.

Dans `<head>` de `index.html`, ajouter :
```html
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b0d1a">
<script src="noctiloom-pwa.js" defer></script>
```

## Publier une mise à jour
Les jeux **n'affichent pas de numéro de version** : ni dans le jeu (écran-titre, crédits…), ni dans `catalog.json`. Les mises à jour sont automatiques et sont annoncées aux joueurs par le journal des nouveautés (`news`) de la boutique.

1. Commit sur `main` : le site du jeu se met à jour automatiquement (GitHub Pages). Les joueurs reçoivent la nouvelle version au prochain chargement.
2. Annoncer la mise à jour : ajouter une entrée dans `news` du fichier `catalog.json` de la boutique (`date`, `game`, `title`, `text`). Elle apparaît dans l'onglet « Nouveautés » de la boutique et dans celui de la fiche du jeu.
3. Facultatif, pour une release GitHub et une annonce Discord : créer un tag `vX.Y.Z` (`git tag v1.2.0 && git push --tags`). Le workflow `discord-release.yml` crée alors la Release GitHub (notes générées automatiquement) et poste l'annonce sur Discord si le secret `DISCORD_WEBHOOK` est configuré.

Le tag `vX.Y.Z` sert **uniquement** aux releases GitHub et aux annonces Discord : il n'est ni affiché dans le jeu ni reporté dans `catalog.json`. Il ne faut pas le confondre avec la constante `VERSION` de `sw.js` (nettoyage du cache hors-ligne) ni avec la version du format de sauvegarde (règle 3 ci-dessus).
