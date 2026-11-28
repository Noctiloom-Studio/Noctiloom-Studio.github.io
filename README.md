# Noctiloom Studio – La boutique

Site officiel des jeux indépendants de **Noctiloom Studio** : jouables gratuitement dans le navigateur, installables sur ordinateur et téléphone.

Adresse : https://noctiloom-studio.github.io

## Fonctionnement

- `catalog.json` : la liste des jeux affichés (nom, description, version, étiquettes, image).
- `index.html`, `style.css`, `app.js` : la page, qui lit le catalogue et affiche une carte par jeu.
- `sw.js` et `manifest.webmanifest` : permettent d'installer la boutique et de la consulter hors-ligne.
- `covers/` : les images de présentation des jeux.
- `.github/workflows/pages.yml` : publie automatiquement le site à chaque modification de la branche `main`.

## Ajouter un jeu

1. Ajouter un bloc dans `catalog.json` (le champ `repo` doit être le nom exact du dépôt du jeu).
2. Ajouter son image dans `covers/`.
3. Valider la modification : le site se met à jour tout seul.

## Convention du studio

Les messages de commit, les commentaires et la documentation sont rédigés en français.
