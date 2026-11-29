# Revue de sécurité du compte en ligne (29 novembre 2026)

Portée : `firestore.rules`, `noctiloom-compte.js`, `noctiloom-profil.js`, les écrans Profil, Amis et Tchat de `app.js`, la configuration Firebase décrite dans `docs/FONCTIONNEMENT.md`. Revue faite par lecture du code et des règles : **aucun test d'intrusion réel**, les règles n'ont pas pu être exécutées dans l'émulateur. Ce n'est pas un audit professionnel.

## Corrigé dans cette revue (règles à republier)

| # | Problème | Gravité | Correction |
| --- | --- | --- | --- |
| 1 | **Contournement des limitations** : un membre pouvait supprimer son compteur `limites` ou `limitesAmis` dans la même opération qu'un message ou une demande, et le recréer à zéro, donc ignorer les 2 s / 300 par jour et les 3 s / 50 par jour. | Élevée | Suppression des compteurs interdite (`allow delete: if false`). Ils ne sont donc plus supprimés avec le compte (ils ne contiennent qu'une heure et des nombres, rattachés à un identifiant devenu inexistant). Le code du compte ne les supprime plus. |
| 2 | **Accaparement de pseudos** : n'importe quel membre connecté pouvait réserver autant de pseudos qu'il voulait, sans profil, et bloquer des noms. | Moyenne | Un pseudo ne se réserve qu'avec le profil qui le porte, dans la même opération. |
| 3 | **Anciens pseudos non libérés** : un changement de pseudo pouvait laisser l'ancien réservé. | Moyenne | Le profil ne change de pseudo que si l'ancien est libéré dans la même opération. |
| 4 | **Photo non contrôlée côté serveur** : les règles n'imposaient que la taille (60 000 signes). Le site affiche seulement les photos JPEG valides, mais un autre client futur pourrait afficher n'importe quoi. | Faible | Les règles exigent une photo vide ou une image JPEG en `data:` (même motif que le site). |

## Vérifié et correct

- **Tout est interdit par défaut**, et aucune lecture sans connexion Google.
- **Aucune liste publique des membres** : profils et pseudos ne se lisent qu'à l'unité (pas de `list`). Un pseudo exact ou un identifiant est nécessaire.
- **Écriture limitée à son propre compte** pour profils, succès, compteurs, blocages.
- **Amitiés** : visibles par les deux membres seulement ; une demande ne peut être créée que par son auteur, vers un membre existant qui ne l'a pas bloqué ; seul le destinataire peut accepter, et seul le champ `etat` peut changer ; chacun peut refuser, annuler ou retirer.
- **Succès** : privés, et partagés aux amis seulement si le membre a activé le partage et que l'amitié est acceptée.
- **Tchat** : lisible et écrivable seulement entre amis acceptés, avec déclaration d'âge ; un message ne s'écrit qu'avec la mise à jour du compteur, avec un identifiant unique par compteur (pas de rafale dans une même opération) ; durée de vie 8 jours au plus, modification interdite, suppression de ses seuls messages.
- **Affichage (XSS)** : tout texte venant d'un autre membre (pseudo, message) est échappé avant d'entrer dans la page ; les couleurs sont limitées à la palette ; les photos des autres membres sont revalidées avant affichage ; les liens du catalogue ne sont acceptés qu'en `https://`.
- **App Check : DÉSACTIVÉ le 29 nov. 2026** (interrupteur `APP_CHECK` dans `noctiloom-compte.js`). Le code était prêt, mais l'échange de jeton répondait **403** sur le site en ligne (cause non déterminée : restriction de la clé d'API, API non activée ou clé absente du projet). Pour le reprendre : lire le message de la réponse de `exchangeRecaptchaEnterpriseToken` (Network), puis réactiver. Ancienne note :
- **App Check (Fraud Defense, ex-reCAPTCHA Enterprise)** : code ajouté le 29 nov. 2026 (clé de site publique dans le module ; le fournisseur « reCAPTCHA » classique est obsolète et n'a pas pu être configuré). **Mode surveillance d'abord** ; l'exigence (« Appliquer » pour Firestore) n'est à activer qu'après vérification des statistiques.
- **Aucune clé secrète dans le dépôt** : la configuration web Firebase est publique par conception.
- **Un autre compte ne reprend pas les données locales** du précédent (identifiant de compte mémorisé, retrait à la déconnexion).

## Risques restants et recommandations

À traiter par ordre d'importance. Les points marqués **(propriétaire)** demandent une action dans une console.

1. **Faux comptes en masse (abus de quota)** — Moyenne. Les limitations sont par compte : quelqu'un qui crée beaucoup de comptes Google peut contourner les limites et épuiser les quotas gratuits (20 000 écritures par jour), ce qui bloque le service jusqu'au lendemain, sans facture (offre Spark). Recommandations : activer **Firebase App Check** (reCAPTCHA) pour n'accepter que des requêtes venant de la vraie boutique (Claude peut ajouter le code, le propriétaire crée la clé) ; surveiller l'**utilisation** dans la console Firebase.
2. **Restreindre la clé d'API (propriétaire)** — Moyenne. Dans Google Cloud Console > API et services > Identifiants, restreindre la clé « navigateur » aux sites `https://noctiloom-studio.github.io/*` et `https://noctiloom-studio.firebaseapp.com/*`. Ne bloque pas les règles, mais empêche d'utiliser la clé depuis d'autres sites.
3. **Même origine pour la boutique et tous les jeux** — Moyenne, structurelle. Tous les jeux sont sous `noctiloom-studio.github.io` : une faille ou un script extérieur malveillant dans **un seul jeu** pourrait lire la session de connexion et agir au nom du joueur. Recommandations : **aucun script extérieur** dans les jeux (les polices sont acceptables) ; relire tout nouveau jeu avant publication ; à terme, un **nom de domaine propre** pour la boutique l'isolerait des jeux.
4. **Pas de politique CSP** — Faible à moyenne. GitHub Pages ne permet pas d'en-têtes ; une balise `meta` est possible mais risque de casser la connexion Google si elle est mal réglée et ne peut pas être testée sans connexion réelle. À faire plus tard, avec test par le propriétaire.
5. **Bibliothèques Firebase chargées depuis Google sans empreinte (SRI)** — Faible. Version fixée (10.14.1), mais pas de contrôle d'intégrité (impossible pour les imports dynamiques). Alternative : héberger les fichiers soi-même.
6. **Pas de signalement ni de modération** — Faible tant que le tchat reste entre amis. Le blocage et le retrait d'ami coupent déjà la conversation.
7. **Ressemblances de pseudos** — Faible. Un pseudo peut ressembler à un autre (par exemple `Studio` et `Stud1o`) : risque d'usurpation entre amis. Pas de correction automatique prévue.
8. **Le propriétaire du projet voit toutes les données**, y compris les messages. C'est indiqué dans la page Confidentialité.
9. **Sauvegarde et récupération** : exporter régulièrement la base si elle prend de la valeur (export Firestore, payant au-delà du quota) et garder les **codes de secours** de la 2FA (GitHub et Google) hors ligne.
10. **Connexion Google seule** : vérifier dans Firebase > Authentication > Méthode de connexion que **seul Google** est activé (pas d'e-mail/mot de passe ni d'accès anonyme).

## Comment tester les règles (pour plus tard)

L'émulateur Firebase (`firebase emulators:start`) permet de tester les règles sans toucher aux vraies données ; il demande Node.js, absent de cet ordinateur. À prévoir si le service grossit.
