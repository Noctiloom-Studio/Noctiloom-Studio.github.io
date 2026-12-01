# Confidentialité et mentions légales — notes de maintenance

Le texte public est affiché dans la boutique, onglet **« Confidentialité » de « À propos »** (fonction `confidentialiteHtml` de `app.js`). Il a été rédigé par Claude le 29 novembre 2026 à partir de ce que le code fait réellement. **Ce n'est pas un conseil juridique** : le faire relire par un juriste ou avec les guides de la CNIL (cnil.fr) avant d'ouvrir le service à un large public.

## Décisions du propriétaire (29 novembre 2026)

| Sujet | Décision |
| --- | --- |
| Contact pour les demandes sur les données | Page « Issues » du dépôt GitHub de la boutique (aucune adresse e-mail publique). Le texte demande de ne publier aucune information personnelle. |
| Éditeur | « Noctiloom Studio », projet personnel, sans nom ni adresse affichés. |
| Comptes inactifs | Pas de suppression automatique ; le texte le dit. |
| Moins de 15 ans | Accord d'un parent demandé avant de créer un compte. Tchat réservé aux 16 ans et plus (déclaration). |
| Conservation des messages | 7 jours (stratégie TTL à créer dans la console Firestore). |

## Points à surveiller

1. **Mentions légales d'un particulier** : le droit français permet à un particulier de ne pas afficher son identité sur le site, à condition d'avoir communiqué son identité à l'hébergeur. À vérifier avec l'hébergeur (GitHub) ou un juriste.
2. **Politique TTL des messages** : sans elle, les messages ne s'effacent pas tout seuls (l'écran n'affiche que les 7 derniers jours). Vérifier dans la console Firebase.
3. **Mettre à jour le texte avant** toute nouvelle fonction qui touche aux données : statistiques, publicité, notifications, nouveaux champs de profil, signalement, nouveaux jeux avec comptes, changement d'hébergement ou de région.
4. **Annoncer** tout changement important dans les nouveautés de la boutique.
5. **Limites techniques connues** : messages limités (2 s entre deux, 300 par jour) et demandes d'amis limitées (3 s, 50 par jour) ; pas de signalement ; le propriétaire de la base a un accès technique aux messages ; les messages d'un compte supprimé restent au plus 7 jours.
6. **Jeux** : chaque jeu qui ajoute un service extérieur (polices, statistiques, serveur) doit le mentionner sur sa fiche et dans ce texte.

## Parties de jeu dans le compte (1 décembre 2026)

Aetherium peut copier sa sauvegarde dans le compte du joueur connecté (collection `parties/{uid}/jeux/{jeu}`), pour reprendre la partie sur un autre appareil. Visible par le joueur seul, supprimée avec le compte. Texte ajouté à la page Confidentialité (`app.js`). Les règles Firestore correspondantes sont dans `firestore.rules` : le propriétaire doit les publier dans la console Firebase avant usage.
