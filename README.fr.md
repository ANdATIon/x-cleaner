# X Cleaner (Nettoyeur pour X)

[English](README.md) · [Türkçe](README.tr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · **Français**

Extension de navigateur (Manifest V3, conçue pour Brave) qui ajoute un petit panneau en haut à droite de X. Elle archive la conversation ouverte, marque les messages archivés et supprime vos messages et publications. Elle n'envoie aucune donnée ; elle appuie à votre place sur les boutons à l'écran.

> Choisissez la langue du panneau (TR, EN, DE, ES, FR) dans le menu à côté du titre ; la page se recharge. Les noms ci-dessous sont les noms français. L’interface de X doit être en **anglais ou en turc**.

## À lire d'abord

- **La suppression est définitive.** Archivez d'abord.
- **Vous ne pouvez pas supprimer les messages de l'autre personne de son compte.** « Supprimer pour tous » n'existe que pour vos messages (sauf dans les groupes que vous administrez). Les siens ne peuvent être retirés que de votre vue.
- **X interdit l'automatisation de son site.** Votre compte peut être restreint ou suspendu ; les délais aléatoires ne suppriment pas ce risque. Ne réduisez pas le délai.
- La suppression par parcours de la conversation a été essayée sur le vrai X. La **suppression depuis l'archive** et la **double vérification** n'ont été testées que sur une conversation simulée : commencez avec une limite de **1**.
- Aucune garantie. À vos risques.

## Installation (une fois)

1. Saisissez `brave://extensions` dans la barre d'adresse.
2. Activez le **Mode développeur** (en haut à droite).
3. **Charger l'extension non empaquetée** → dossier `x-cleaner`.
4. Dans **Détails**, activez **Autoriser en navigation privée** si besoin.
5. Ouvrez x.com (ou F5). Le panneau apparaît en haut à droite.

Après une mise à jour : **↻** dans `brave://extensions`, puis **F5** sur l'onglet X. Pas pendant une suppression.

## Archive – `Archiver` (ne supprime rien)

Ouvrez une conversation → **Archiver** → au choix :

- **Ajouter les nouveaux à l’archive** : choisissez l'ancien fichier `X-Archive_…html`. La lecture part du bas, s'arrête après 30 messages déjà archivés et télécharge un **nouveau fichier**. L'ancien est conservé.
- **Tout réarchiver** : lit toute la conversation.

Le fichier s'ouvre comme une conversation. **Il contient vos messages privés sans chiffrement.** Les vidéos et messages vocaux ne sont pas enregistrés.

### Marques à côté des messages

- **✓ a1b2c3** – dans l'archive.
- **● nouveau a1b2c3** – absent de l'archive.

Le code à six caractères figure aussi dans le fichier. La comparaison utilise l'identifiant complet de X. Seuls les identifiants (sans texte) sont conservés sur votre ordinateur. Pour les oublier : **Avancé → Oublier l’index de cette conversation**.

**Vérifier toute la conversation** compte les manquants ; **Ajouter les manquants** les ajoute.

## Supprimer des messages – `Supprimer des messages`

Soit **vos messages (pour tous)**, soit **ceux de l'autre (pour vous seul)** ; jamais les deux à la fois.

### Pour ne jamais appuyer sur « Moi uniquement »

Sur votre message, **Delete** affiche **Just me** puis, en rouge, **Everyone**, qui supprime sans second avertissement. Le programme n'appuie que sur deux lignes : **Delete**, puis **Everyone**.

1. Le message doit être le vôtre selon deux indices distincts de la page, sinon il est ignoré.
2. La ligne doit indiquer exactement **Everyone** / **Herkes**, être unique et **rouge**. Sinon rien n'est pressé.
3. Tout clic sur **Just me** / **for me** est bloqué et la suppression s'arrête.
4. À la fin, le journal compte les lignes réellement pressées.

### Première suppression

1. Archivez.
2. Écrivez `test` dans la conversation.
3. **Répétition (ne supprime rien)** : la ligne visée est encadrée en jaune. Si c'est **Everyone**, répondez **Oui**.
4. Avec **Au plus** à **1**, appuyez deux fois sur **Supprimer**. `test` doit disparaître.
5. Ensuite 10, puis vide (tous).

La répétition est exigée une fois par nouvel onglet et après chaque mise à jour.

### Point de départ

- Du dernier message vers l'arrière / du premier vers l'avant.
- Depuis la position à l'écran.
- **À partir du code (facultatif)**.
- **Reprendre** : sélectionné après une suppression.

X ne permet pas d'aller directement à un message ; le programme fait défiler. Les messages sans **Everyone** sont essayés une fois, puis ignorés.

### Supprimer depuis l'archive, par code

La liste à supprimer vient de votre fichier d'archive.

1. Choisissez **Depuis l’archive : vers les anciens** ou **Depuis l’archive : vers les récents**.
2. **Choisir le fichier d’archive**.
3. Saisissez le code de départ (vide = depuis le plus récent / ancien).
4. Indiquez le nombre. **Compter** affiche le total sans toucher à la conversation.
5. Appuyez deux fois sur **Supprimer**.

Seuls **les messages de cette liste** sont touchés ; ceux déjà disparus sont ignorés. Une **nouvelle archive** est ensuite téléchargée, avec les messages supprimés barrés et notés **Ce message a été supprimé**. La limite de X (500 par 15 minutes) reste valable. Seules les suppressions faites avec la version 0.16.0 ou plus récente sont enregistrées. Autorisez les téléchargements multiples si on vous le demande.

## Double vérification – `Double vérification` (ne supprime rien)

Section **Archive** → **Double vérification** → choisissez le fichier. Chaque message est cherché dans la conversation (✓), puis elle est relue (✓✓). Les supprimés s'affichent **⌫** sans compter comme problème ; ceux notés supprimés mais toujours présents sont en rouge. Sur une longue conversation, comptez des minutes ; gardez l'onglet au premier plan.

## Ne pas supprimer le mauvais message

- Suppression uniquement depuis le départ, dans le sens choisi, **dans l'ordre**. Si vous faites défiler, le programme revient ou s'arrête.
- Les messages envoyés pendant le travail ne sont pas touchés.
- **Arrêter** ou changer de conversation protège aussi le message dont le menu est ouvert.
- Le texte de confirmation indique le point de départ. Lisez-le avant le second clic.
- La plage de dates ne vaut que pour « depuis le premier » et « depuis le dernier ». Sans date lisible, rien n'est touché.

## Supprimer des publications – `Publications`

1. Dans l'onglet **Publications**, choisissez une date.
2. **Ouvrir les anciennes dans la recherche**.
3. Après rechargement, rechoisissez la date, limite **1**, deux fois **Supprimer**. Saisissez votre nom d'utilisateur s'il est vide.
4. Le lien **ouvrir** du journal doit indiquer que la page n'existe pas.

Le profil n'affiche qu'environ 3200 publications ; pour les plus anciennes, utilisez la recherche.

## Délais et pauses

- Délai aléatoire (2 – 2,5 s par défaut) après chaque suppression.
- Pauses facultatives, par ex. 5 minutes toutes les 40 suppressions.
- Si X demande d'attendre, le programme attend ; après trois pauses sans succès il s'arrête.
- X envoie un compteur avec les requêtes de suppression (50 par période observés pour les publications). Le panneau l'affiche et attend. Seuls les en-têtes de réponse de ces requêtes sont lus.

## Tests

Ils utilisent une conversation simulée et ne contactent jamais X :

```
python -m http.server 8765 --bind 127.0.0.1
```

Ouvrez `http://localhost:8765/test/safety.html`.

## En cas de problème

**Avancé → Inspecter (ne supprime rien)** produit un rapport sans texte de message, nom d'utilisateur ni identifiant. Joignez-le à un ticket (issue). Gardez l'onglet X au premier plan et ne recouvrez pas entièrement la fenêtre.

## Licence

Copyright © 2026 ANdATIon. [GNU AGPL-3.0](LICENSE) : vous pouvez l’utiliser, le modifier et le distribuer ; si vous le distribuez ou l’offrez en service réseau, vous devez publier le code sous la même licence.
