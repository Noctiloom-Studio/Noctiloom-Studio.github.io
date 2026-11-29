# Brief pour ChatGPT : succès dans Aetherium (à coller dans la conversation)

> Rédigé par Claude le 29 novembre 2026. Tâches du tableau commun : **T-026** (intégration) et **T-027** (liste des succès). Lire d'abord `AGENTS.md` du dépôt Aetherium et `kit-jeu/CONSIGNES-CHATGPT.md` de la boutique (section « Profil et succès »).

## Objectif

Les joueurs ont un profil et des succès dans la boutique Noctiloom Studio (https://noctiloom-studio.github.io, onglet Profil). Aetherium doit **débloquer des succès** pendant le jeu. Ils s'affichent ensuite dans la boutique, avec la progression, et peuvent être partagés aux amis du joueur. **Aetherium ne gère ni connexion, ni compte, ni serveur** : tout passe par un petit module déjà écrit.

## Ce qui existe déjà

- Le module `noctiloom-profil.js` (dans la boutique : `https://github.com/Noctiloom-Studio/Noctiloom-Studio.github.io/blob/main/noctiloom-profil.js`, copie dans `kit-jeu/`). Le jeu et la boutique ont la même adresse (`noctiloom-studio.github.io`) : ils partagent le même stockage du navigateur.
- API utile : `NoctiloomProfil.debloquer('aetherium', 'id-du-succes')`. Elle renvoie `true` **la première fois seulement** (pour afficher une notification), et ne fait rien ensuite. Elle ne lève jamais d'erreur.
- Format des identifiants : minuscules, chiffres, tirets (`a-z 0-9 - _`), **48 signes au plus**. L'identifiant du jeu est `aetherium`.
- **Ne jamais lire ni écrire directement** `noctiloom:profil` ni `noctiloom:succes` dans le stockage : passer par le module.
- La boutique affiche déjà l'onglet Succès par jeu à partir d'une liste déclarée dans son `catalog.json` (champ `succes`). **C'est Claude qui ajoute cette liste au catalogue** à partir de ce que tu proposes.

## Tâche 1 (T-027) : proposer la liste des succès

Crée le fichier **`docs/SUCCES.md`** dans le dépôt Aetherium avec :

1. Un **tableau** lisible : identifiant, titre, description, secret (oui/non), condition technique dans le jeu (quel état ou quel événement la déclenche).
2. Un **bloc JSON** prêt à copier, de cette forme exacte :

```json
[
  { "id": "premiere-carte", "titre": "Première carte", "description": "Obtenez votre première carte.", "secret": false }
]
```

Règles :

- **15 à 30 succès** variés (progression, collection, épreuves, boosters, forge, codex…), faciles à débloquer au début, plus rares ensuite.
- Titres courts, descriptions en français, sans spoiler pour les succès `secret: true`.
- **Identifiants stables** : une fois publiés, ne jamais les renommer ni les réutiliser.
- Tout doit pouvoir être **calculé à partir de l'état du jeu** (sauvegarde existante) : aucun nouveau compteur invisible.

Ne pas inventer de mécanique nouvelle : seulement des succès pour ce qui existe déjà.

## Tâche 2 (T-026) : brancher le module dans Aetherium

À faire **après** la tâche 1, dans une branche `dev`, avec les tests existants au vert (voir T-001 : le contrôle « Verify static game » doit rester vert sur 3 envois consécutifs).

1. Copier `noctiloom-profil.js` à la racine du dépôt Aetherium (même contenu que dans la boutique, sans le modifier).
2. L'ajouter à `index.html` **avant** le script du jeu, par exemple : `<script src="./noctiloom-profil.js"></script>` (le chargement ne doit pas dépendre du réseau : le fichier est local).
3. Écrire une petite fonction du jeu, par exemple `verifierSucces(etat)`, qui regarde l'état et appelle `NoctiloomProfil.debloquer('aetherium', id)` pour chaque condition remplie. **Idempotente** : l'appeler plusieurs fois ne change rien.
4. L'appeler (a) **au chargement de la sauvegarde** : un joueur qui a déjà progressé obtient ses succès rétroactivement ; (b) **après chaque événement important** (carte obtenue, épreuve gagnée, booster ouvert…).
5. Quand `debloquer` renvoie `true`, afficher une **notification discrète** dans le style du jeu : « Succès débloqué : <titre> ». Pas d'animation lourde, ni de son sans réglage existant.
6. Le jeu doit continuer à fonctionner **si le module est absent ou si le stockage est refusé** (navigation privée) : tester `typeof NoctiloomProfil !== 'undefined'`.
7. **Ne pas toucher** à `sw.js`, `manifest.webmanifest`, `noctiloom-pwa.js` (fichiers de la plateforme, zone de Claude). Si `noctiloom-profil.js` doit être préchargé hors ligne, demander à Claude.
8. Ajouter un test statique simple : `index.html` contient le script, et chaque `debloquer('aetherium', '…')` du code utilise un identifiant présent dans `docs/SUCCES.md`.

## Critères de réussite

- `docs/SUCCES.md` existe, avec le tableau et le JSON valides.
- Dans la boutique, après avoir joué, l'onglet **Profil > Succès > Aetherium** montre les succès débloqués (Claude ajoute la liste au catalogue).
- Aucun changement de format de la sauvegarde du jeu, aucune régression des tests.
- Mise à jour du tableau `docs/TODO.md` de la boutique (T-026, T-027) et du journal.

## À ne pas faire

- Pas de connexion, de compte, de serveur ni de service extérieur dans le jeu.
- Pas de données personnelles dans les succès.
- Pas de modification du module `noctiloom-profil.js` dans le jeu (si un changement est nécessaire, le demander à Claude).
