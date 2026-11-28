# Consignes à coller dans ChatGPT (projet de jeu Noctiloom Studio)

Tu développes un jeu web pour **Noctiloom Studio** : HTML + CSS + JavaScript pur, sans serveur, sans étape de build, qui s'ouvre via `index.html`.

## Règles du dépôt
1. Le jeu doit fonctionner en ouvrant `index.html` à la racine du dépôt, avec **uniquement des chemins relatifs** (`./js/game.js`, jamais `/js/game.js`) : il est servi sous `/<nom-du-depot>/`.
2. Pas de dépendance chargée depuis un CDN pour le gameplay (le jeu doit marcher hors-ligne). Si une bibliothèque est nécessaire, copie-la dans le dépôt.
3. Les sauvegardes utilisent `localStorage` avec une clé préfixée par le nom du jeu (ex. `lastsignal_save`), avec un numéro de version de sauvegarde et une migration si le format change.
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

## Publier une version
1. Mettre à jour le numéro de version dans le jeu (affiché quelque part, ex. écran-titre).
2. Commit sur `main` : le site se met à jour automatiquement (GitHub Pages).
3. Pour annoncer une version sur Discord : créer un tag `vX.Y.Z` (`git tag v1.2.0 && git push --tags`).
4. Mettre à jour la version correspondante dans `catalog.json` de la boutique.
