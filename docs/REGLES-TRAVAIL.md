# Règles de travail du studio (Claude, ChatGPT et toute autre IA)

> Fixées par le propriétaire de Noctiloom Studio le **29 novembre 2026**. Il est le **donneur d'ordre** : en cas de doute, on lui pose la question. Ces règles s'appliquent à **tous les dépôts** (la boutique et chaque jeu). Elles remplacent les anciennes zones réservées à chaque assistant : **chacun peut modifier, améliorer et optimiser n'importe quel fichier de n'importe quel jeu**, dans le respect des règles ci-dessous.

## 1. Publier : seul le propriétaire en donne l'ordre

- Travailler et enregistrer son travail dans le dépôt (commits) est libre. Sur une branche de développement (`dev`), envoyer le travail en cours est autorisé.
- **Mettre en ligne** (envoyer sur `main`, déclencher Pages, créer une étiquette ou une version, publier un jeu dans la boutique) n'est fait **que sur l'ordre explicite du propriétaire**, donné dans la conversation. Un accord donné pour une publication ne vaut pas pour la suivante.
- Aucune réécriture d'historique (`push --force`) sans son accord explicite, et sauvegarde préalable.

## 2. La sauvegarde du joueur : accord du propriétaire obligatoire

Toute modification qui **touche à la sauvegarde** exige l'**accord préalable du propriétaire** : format ou structure des données enregistrées, clés de stockage (`localStorage`, IndexedDB, fichiers), migration, import et export, réinitialisation, sauvegarde en ligne. Décrire ce qui change, le risque pour les joueurs existants et le plan de reprise, puis attendre sa réponse. En cas de doute sur le fait qu'un changement touche la sauvegarde : demander.

## 3. Les jeux doivent passer les tests sans erreur

- **Rien n'est publié tant que tous les tests ne passent pas sans erreur** (tests du dépôt et contrôles automatiques GitHub).
- **Interdit** : désactiver, supprimer, affaiblir ou contourner un test pour le faire passer, ou masquer une erreur. Un test qui échoue se corrige, ou se signale dans le journal des travaux avec la cause.
- Toute nouvelle fonction ou tout correctif s'accompagne d'un test quand c'est possible.
- Dire honnêtement ce qui a été vérifié (« vérifié sur X ») et ce qui ne l'a pas été (« non vérifié : Y »). Un test qui passe une fois n'est pas une preuve.

## 4. Tenir le journal des travaux

Chaque jeu a un fichier **`docs/TRAVAUX.md`** (modèle : `docs/MODELE-TRAVAUX.md` de la boutique), et la plateforme a **`docs/TODO.md`** dans le dépôt de la boutique. Ils servent à **se coordonner** et à ne pas se marcher dessus :

- **En cours** : qui travaille sur quoi, depuis quand, quels fichiers. **Avant de modifier un fichier**, consulter cette liste et, s'il est pris, attendre ou en parler au propriétaire.
- **Erreurs remontées** : tout problème trouvé (bogue, test en échec, avertissement), avec comment le reproduire.
- **À terminer ou peaufiner** : ce qui est commencé, imparfait ou à améliorer.
- **Journal** : une ligne par travail terminé : date, qui, quoi, vérifié ou non.

Mettre le journal à jour **dans le même envoi** que le travail.

## 5. Règles qui restent toujours valables

- **Aucun secret** (clé privée, jeton, webhook, mot de passe) dans un dépôt, un journal ou une conversation : ils vont dans les secrets GitHub.
- **Tout en français** : commits, commentaires, documentation, textes du jeu.
- **« Noctiloom Studio » est le seul auteur** nommé dans les fichiers ; la licence « tous droits réservés » est présente dans chaque dépôt.
- **Aucun numéro de version affiché** dans les jeux.
- **Interface sobre**, sans animation ni décor inutile, sauf décision contraire du propriétaire.
- **Données personnelles** : n'en ajouter aucune sans l'accord du propriétaire ; garder la page Confidentialité à jour.
- **Workflows GitHub** (`.github/workflows`) : annoncer toute modification dans le journal avant de la faire.
- **Se synchroniser avant d'envoyer** (`git pull --rebase`) et ne jamais écraser le travail de l'autre.
