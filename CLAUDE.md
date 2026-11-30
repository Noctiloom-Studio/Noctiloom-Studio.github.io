# Consignes pour Claude — Boutique et bibliothèque Noctiloom Studio

Plateforme statique sur GitHub Pages (https://noctiloom-studio.github.io) : boutique pilotée par `catalog.json`, bibliothèque, profil et succès, amis et tchat (Firebase, connexion Google), pages À propos et Confidentialité. Lire d'abord `docs/TODO.md` (règles du propriétaire en section 0, tâches) et `docs/REGLES-TRAVAIL.md`.

## Règles
- Le propriétaire est le donneur d'ordre. Je commite en local, je présente le travail, et **je ne publie (`git push`) qu'après son « Oui, publie »** ; ensuite je vérifie la mise en ligne.
- **Sauvegarde, comptes, données personnelles** : accord préalable ; garder la page Confidentialité à jour.
- Aucun secret dans un dépôt. Jamais de mot de passe, de code 2FA ni d'identifiant saisi à la place du propriétaire. Pas de `push --force` sans accord explicite.
- Tests : `node --test tests/*.test.js` (CI GitHub uniquement, pas de Node en local). Ne jamais affaiblir un test.
- Tout en français (commits, README, commentaires, docs). « Noctiloom Studio » seul auteur. **Boutique sobre** : ni animations ni fond étoilé. Pages sans défilement, adaptées à l'écran.
- Mettre à jour `docs/TODO.md` à chaque tâche.

## Particularités techniques
- Palette Ko-fi : fond #06121f, panneau #0a2236, accent #35c6c9, crème #fdf1d9.
- Tous les jeux partagent l'origine `noctiloom-studio.github.io` : préfixes de cache par jeu, `id` de manifeste absolu `/<Depot>/`.
- Après toute modification de `app.js`, `style.css` ou des modules : augmenter le paramètre `?v=` dans `index.html` ; `sw.js` est en réseau d'abord.
- Règles Firestore : `firestore.rules` ; le propriétaire les republie dans la console Firebase.
- Pages : source « GitHub Actions » (tests avant publication).
- Ne pas faire `git add -A` si des fichiers étrangers sont modifiés.

## Dossiers utiles
`kit-jeu/` (fichiers et consignes à copier dans chaque jeu), `covers/` (visuels), `docs/` (TODO, règles, modèle de journal, sécurité, confidentialité).
