# Confidentialité et mentions légales — BROUILLON

> **Statut : brouillon rédigé par Claude le 29 novembre 2026, à faire relire et valider par le propriétaire avant publication dans la boutique.**
> Ce n'est **pas un conseil juridique**. Les points entre crochets **[À COMPLÉTER]** doivent être remplis par le propriétaire. Pour vérifier le texte, on peut s'appuyer sur les modèles et guides de la CNIL (cnil.fr), ou demander l'avis d'un juriste.
> Le contenu ci-dessous décrit ce que la boutique fait **réellement** au 29 novembre 2026 (vérifié dans le code). Il doit être mis à jour à chaque nouvelle fonction qui touche aux données.

---

## 1. Qui sommes-nous ?

La boutique **Noctiloom Studio** (https://noctiloom-studio.github.io) présente des jeux indépendants gratuits, créés par Noctiloom Studio.

- Responsable du traitement des données : **Noctiloom Studio** — [À COMPLÉTER : nom de la personne ou de la structure responsable].
- Contact pour toute question ou demande sur vos données : [À COMPLÉTER : adresse e-mail dédiée, ou à défaut la page de contact du dépôt GitHub https://github.com/Noctiloom-Studio/Noctiloom-Studio.github.io].

## 2. Sans compte : tout reste sur votre appareil

Vous pouvez utiliser la boutique et jouer **sans créer de compte**. Dans ce cas :

- votre **profil** (pseudo, couleur, photo), vos **succès**, vos **favoris** et vos **jeux récents** sont enregistrés **uniquement dans votre navigateur** (stockage local), sur votre appareil ;
- **rien n'est envoyé** à un serveur du studio ;
- la boutique n'utilise **ni cookie de suivi, ni publicité, ni outil de mesure d'audience** ;
- vous pouvez tout télécharger (sauvegarde) ou tout effacer depuis **Profil > Mes données**.

Remarques :

- La boutique est hébergée par **GitHub Pages** (GitHub, Inc., États-Unis), qui peut enregistrer des informations techniques de connexion (adresse IP, par exemple) selon sa propre politique de confidentialité.
- Certains jeux peuvent charger des éléments extérieurs (par exemple des polices de caractères depuis Google Fonts pour Last Signal), ce qui transmet à leur fournisseur des informations techniques de connexion. Chaque jeu est décrit par sa propre fiche.

## 3. Avec un compte (facultatif) : connexion Google

Vous pouvez vous connecter avec votre compte Google pour retrouver votre profil et vos succès sur vos appareils, ajouter des amis et utiliser le tchat. Ce service repose sur **Google Firebase** (Google LLC), avec une base de données hébergée en **Europe (Paris, europe-west9)**.

### Données enregistrées dans votre compte

| Donnée | Pourquoi | Qui peut la voir |
| --- | --- | --- |
| Identifiant technique et **adresse e-mail Google** | Vous reconnaître à la connexion | Le service de connexion et le propriétaire du projet. **Jamais les autres membres.** |
| **Pseudo, couleur, photo**, dates de création et de mise à jour | Afficher votre profil | Un membre connecté qui connaît **votre identifiant ou votre pseudo exact**. Il n'existe aucune liste publique des membres. |
| **Déclaration d'avoir 16 ans ou plus** | Accès au tchat | Comme le profil |
| **Succès** débloqués dans les jeux | Les retrouver sur vos appareils | Vous. Vos **amis** seulement si vous activez « Mes amis peuvent voir mes succès » (désactivé par défaut) |
| **Amitiés, demandes, membres bloqués** | Fonction « Amis » | Les deux membres concernés (la liste des bloqués : vous seul) |
| **Messages du tchat** | Discuter en privé avec un ami | Les **deux amis** concernés. Il n'existe pas de salle ouverte à tous |

Le propriétaire du projet Firebase a, par construction technique, **accès** à la base de données (par exemple pour la maintenance). Le studio ne lit pas les conversations et ne s'en sert pas à d'autres fins.

### Ce que nous ne faisons pas

- pas de publicité, pas de revente, pas de profilage ;
- pas d'outil de mesure d'audience (Google Analytics est désactivé) ;
- pas de collecte d'autres informations de votre compte Google (contacts, agenda, etc.) : la connexion ne sert qu'à vous identifier.

### Combien de temps ?

- **Messages du tchat** : effacés automatiquement après **7 jours** [À VÉRIFIER : la stratégie de suppression automatique « Time-to-live » est bien activée dans la console].
- **Profil, succès, amitiés** : conservés **tant que votre compte existe**. Vous pouvez le supprimer à tout moment (voir plus bas). [À DÉCIDER : durée de conservation en cas d'inactivité prolongée, aujourd'hui non limitée.]
- Après la suppression d'un compte, ses éventuels messages encore présents disparaissent au plus tard sous 7 jours.

### Transferts hors de l'Union européenne

La base de données est en Europe. Google peut toutefois traiter certaines informations de connexion (service d'authentification) hors de l'Union européenne, selon sa propre politique : https://policies.google.com/privacy.

## 4. Vos droits

Vous pouvez à tout moment :

- **accéder** à vos données et les **récupérer** : bouton « Télécharger ma sauvegarde » (profil et succès), ou demande au contact ci-dessus ;
- **rectifier** votre profil : « Modifier mon profil » ;
- **supprimer** votre compte en ligne : **Profil > Mes données > Supprimer mon compte en ligne** (supprime votre profil, votre pseudo, vos succès, vos amitiés, vos blocages et votre connexion Google associée) ;
- **effacer les données de votre appareil** : « Effacer mes données » ;
- vous **opposer** à un traitement ou demander une limitation : par le contact ci-dessus ;
- retirer votre **accord** : en vous déconnectant et en supprimant votre compte ;
- introduire une **réclamation** auprès de la CNIL (cnil.fr).

## 5. Mineurs

- Le **tchat** est réservé aux personnes de **16 ans ou plus**, sur simple déclaration. Le studio ne peut pas vérifier l'âge.
- La connexion à un compte est facultative. [À VALIDER : les moins de 15 ans doivent obtenir l'accord d'un parent ou d'un représentant légal avant de créer un compte — 15 ans étant l'âge du consentement numérique en France.]
- Si vous êtes parent et pensez qu'un mineur a utilisé le service sans accord, écrivez-nous : nous supprimerons le compte.

## 6. Sécurité

- Les échanges sont chiffrés (HTTPS).
- Des **règles d'accès** limitent chaque membre à ses propres données et à celles qu'on partage avec lui.
- Les comptes du studio (GitHub, Google) sont protégés par une **double authentification**.
- Aucune clé secrète n'est publiée dans le code de la boutique.
- Aucun système n'est parfaitement sûr : en cas de problème touchant vos données, nous vous préviendrons.

## 7. Propriété et licence

Le code, le design, les illustrations et les textes de la boutique et des jeux sont protégés : **tous droits réservés** (voir le fichier LICENSE de chaque dépôt).

## 8. Mentions légales (éditeur et hébergeurs)

- **Éditeur du site** : Noctiloom Studio — [À COMPLÉTER : nom, statut (particulier, micro-entreprise…), adresse ou moyen de contact. Un particulier peut faire figurer ses coordonnées auprès de l'hébergeur plutôt que sur le site, mais il doit alors fournir l'identité de l'hébergeur.]
- **Directeur de la publication** : [À COMPLÉTER].
- **Hébergement du site** : GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.
- **Base de données et connexion** : Google LLC (Firebase), 1600 Amphitheatre Parkway, Mountain View, CA 94043, États-Unis ; données hébergées en Europe (Paris).

## 9. Modifications

Ce texte peut évoluer avec les fonctions de la boutique. La date de la dernière mise à jour figure ci-dessous.

*Dernière mise à jour : [À COMPLÉTER à la publication].*

---

## Notes pour le propriétaire (à retirer avant publication)

1. **À compléter** : responsable et contact (§1), mentions légales (§8), date (§9).
2. **À vérifier** : stratégie TTL des messages (§3), durée d'inactivité (§3), règle pour les moins de 15 ans (§5).
3. **À décider** : publier ce texte comme un onglet « Confidentialité » dans « À propos », et ajouter un lien vers lui sur l'écran de connexion et dans l'onglet Tchat. Claude peut le faire dès que le texte est validé.
4. **Si le service évolue** (nouveaux jeux avec comptes, statistiques, publicité, notifications…), ce texte doit être mis à jour **avant** la mise en ligne de la nouvelle fonction.
5. **Annonces aux utilisateurs** : en cas de changement important, ajouter une nouveauté dans la boutique.
6. **Limites techniques à connaître** : pas de limitation du nombre de demandes ou de messages, pas de signalement ; le propriétaire de la base a un accès technique aux messages ; les messages d'un compte supprimé restent au plus 7 jours.
