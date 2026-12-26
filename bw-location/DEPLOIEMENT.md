# Mettre le site B & W en ligne gratuitement

Le site et l'API tournent dans **un seul service gratuit sur Render**. Les données (véhicules, réservations, compte admin) sont rangées dans **une base PostgreSQL gratuite chez Neon**, parce que le disque de Render est effacé à chaque redémarrage.

Compte environ 20 minutes. Tu n'as besoin d'aucune carte bancaire pour suivre ce guide (offres vérifiées le 18/12/2026, elles peuvent changer).

---

## Étape 1 — Créer la base de données (Neon)

1. Va sur <https://neon.com> et clique **Sign up** (le plus simple : « Continue with GitHub » ou Google).
2. Crée un projet :
   - **Project name** : `bw-location`
   - **Region** : `AWS Europe Central 1 (Frankfurt)` (la plus proche de la France)
   - Laisse le reste par défaut.
3. Sur le tableau de bord du projet, clique **Connect**. Coche **Connection pooling** puis copie la chaîne qui ressemble à :
   ```
   postgresql://neondb_owner:xxxxxxxx@ep-xxxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
   Garde-la de côté : c'est ton `DATABASE_URL`. **Ne la partage avec personne** (elle donne accès à toutes les données).

Tu n'as pas besoin de créer de table : le serveur crée la sienne (`bw_store`) au premier démarrage.

## Étape 2 — Mettre le code sur GitHub

Render déploie depuis un dépôt GitHub.

1. Crée un compte sur <https://github.com> si tu n'en as pas.
2. Clique **New repository** → nom `bw-location` → coche **Private** → **Create repository**.
3. Envoie le dossier du projet. Deux façons :
   - **Avec GitHub Desktop** (recommandé) : *File → Add local repository* → choisis le dossier `bw-location` → *Publish repository*. Le fichier `.gitignore` empêche automatiquement d'envoyer `node_modules`, `dist` et `server/data`.
   - **Par le site** : *Add file → Upload files* et glisse le contenu du dossier. **Attention : dans ce cas, n'envoie PAS** les dossiers `node_modules`, `dist` et `server/data` (ce dernier contient le mot de passe admin local et les réservations).

## Étape 3 — Créer le service sur Render

1. Va sur <https://render.com> → **Get Started** → connecte-toi avec GitHub.
2. Clique **New +** → **Blueprint**, puis choisis le dépôt `bw-location`. Render lit le fichier `render.yaml` et prépare un service web **Free** nommé `bw-location`.
3. Render te demande trois valeurs :
   | Variable | Quoi mettre |
   |---|---|
   | `DATABASE_URL` | la chaîne copiée chez Neon (étape 1) |
   | `ADMIN_EMAIL` | l'email que tu utiliseras pour te connecter à l'admin |
   | `ADMIN_PASSWORD` | un **vrai** mot de passe (au moins 12 caractères, pas `admin2026` : le serveur refuse de démarrer sinon) |
4. Clique **Apply**. Le premier déploiement prend 2 à 4 minutes. Quand le journal affiche
   `B & W Secure API Server running … (stockage : PostgreSQL)`, c'est en ligne.
5. Ton adresse est en haut de la page du service, du type `https://bw-location.onrender.com` (ou `bw-location-xxxx.onrender.com` si le nom est pris).

> Si tu préfères sans Blueprint : **New + → Web Service**, choisis le dépôt, puis
> Runtime `Node`, Build Command `npm ci --include=dev && npm run build`, Start Command `npm start`, Instance Type **Free**,
> et ajoute dans *Environment* : `NODE_ENV=production`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## Étape 4 — Vérifier

1. Ouvre l'adresse du site : le catalogue doit s'afficher.
2. Fais une réservation de test.
3. Connecte-toi à l'admin avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` : la réservation doit apparaître.
4. Sur Render, clique **Manual Deploy → Restart service**, attends une minute et recharge : la réservation doit toujours être là. Si oui, les données sont bien stockées chez Neon.

## (Optionnel) Reprendre les données de ton PC

Le site en ligne démarre avec la flotte par défaut. Pour y copier tes véhicules et réservations locaux (`server/data/db.json`), depuis le dossier du projet sur ton PC :

```powershell
# PowerShell (Windows)
$env:DATABASE_URL="postgresql://...ta chaîne Neon..."
npm run db:import -- --force
```

Puis sur Render : **Manual Deploy → Restart service**. Le compte admin, lui, n'est jamais copié : en ligne, il vient de `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

---

## Ce qu'il faut savoir sur le gratuit

- **Mise en veille** : après 15 minutes sans visite, Render endort le site. La visite suivante attend **environ 1 minute** le temps qu'il se réveille. Ensuite c'est rapide. C'est la contrepartie du gratuit.
- **750 heures par mois** offertes par Render : assez pour un service allumé en permanence (un mois = 744 h max). N'ajoute pas un deuxième service gratuit, sinon vous partagez ces heures.
- **Bande passante** : 5 Go par mois sur l'offre gratuite de Render. Les photos des véhicules sont des liens externes (Unsplash), donc elles ne comptent pas. Un visiteur coûte environ 150 Ko : il faut des dizaines de milliers de visites pour atteindre la limite. Si elle est dépassée sans carte enregistrée, le site est coupé jusqu'au mois suivant.
- **Neon** : 1 Go de stockage (ta base fait moins de 100 Ko), la base s'endort après 5 minutes et se réveille toute seule en une seconde environ. Rien à faire de ton côté.

## Comptes admin et mots de passe

Dans l'admin, le bouton **Comptes** (en haut à droite) permet de :
- changer le mot de passe du compte connecté ;
- ajouter ou supprimer d'autres comptes, seulement avec le compte principal. Le mot de passe d'un nouveau compte n'est affiché qu'une fois.

**Mot de passe principal perdu** : sur Render → *Environment*, change `ADMIN_PASSWORD`, ajoute `ADMIN_RESET` = `1`, sauvegarde (le service redémarre). Une fois connecté, **supprime `ADMIN_RESET`**, sinon le compte principal est réinitialisé à chaque redémarrage. Les autres comptes ne sont pas touchés.

**Double authentification** : dans **Comptes**, chacun peut l'activer pour son propre compte. Le site demande alors, en plus du mot de passe, un code à 6 chiffres affiché par une application (Google Authenticator, Microsoft Authenticator, Authy…). À l'activation, 10 codes de secours s'affichent une seule fois : garde-les ailleurs que sur le téléphone.

**Téléphone perdu** :
- avec un code de secours : à la connexion, clique sur « Téléphone perdu ? Utiliser un code de secours » ;
- un employé sans code de secours : le compte principal retire sa double authentification dans **Comptes** ;
- le compte principal sans code de secours : la procédure `ADMIN_RESET` ci-dessus la retire aussi.

Modifier seulement `ADMIN_PASSWORD` ne suffit pas : une fois le compte créé, c'est la base qui fait foi.

## Sécurité

Voir `SECURITE.md`. En bref : pour surveiller le site, Render → ton service → *Logs*, recherche `[SECURITY]`.
Si tu ajoutes un nom de domaine à toi, ajoute la variable `ALLOWED_ORIGINS` = `https://ton-domaine.fr` sur Render.

## Mettre à jour le site

Chaque modification envoyée sur GitHub (branche `main`) redéploie automatiquement le site. Les données dans Neon ne sont pas touchées.

## Travailler en local (inchangé)

Sans `DATABASE_URL`, le serveur continue d'utiliser `server/data/db.json` et `admin.json` comme avant :

```bash
npm install
npm run server   # API sur http://127.0.0.1:3001
npm run dev      # site sur http://localhost:5173
```

## Gérer le catalogue depuis Google Sheets

Le site peut relire ta feuille « Gestion flotte B&W » toutes les 5 minutes. La feuille devient alors la référence pour les véhicules : ajoute, modifie ou supprime une ligne, le site suit. Les réservations ne sont jamais touchées.

**Mise en place (une fois)**
1. Dans Google Sheets : *Fichier → Partager → Publier sur le Web*, choisis l'onglet de la flotte, puis **Publier**. Copie le lien.
2. Sur Render → ton service → *Environment* → **Add Environment Variable** : `GOOGLE_SHEET_CSV_URL` = le lien copié. Sauvegarde (le service redémarre).
3. Dans les logs Render, tu dois voir `📄 Catalogue mis à jour depuis Google Sheets : N véhicule(s)`.

**Ce que le site lit dans la feuille** (par le nom de la colonne, l'ordre n'a pas d'importance)
- `Nom du véhicule` et `Tarif / Jour` : **obligatoires**. Une ligne sans tarif / jour n'apparaît pas sur le site.
- `Numéro de véhicule`, `Moteur`, `Freins`, `Transmission`, `Suspension` (Origine, Niveau 2, Niveau 3, Max / Compétition), `Turbo` (Oui/Non), `Catégorie` (vide = « Autres »), `Statut` (seul « Disponible » est réservable ; « Maintenance » s'affiche comme indisponible), `Tarif / Semaine`, `Tarif / Mois`.
- `Prix barré` (affiché seulement s'il est plus élevé que le tarif / jour), `Caution`, `Kilométrage inclus` (vide = « Kilométrage illimité »).
- `Marque`, `Modèle complet`, `Collection` (liste déroulante), `Tag` (badge d'accroche), `Description` (slogan affiché sous le nom), `Carburant` (Thermique / Électrique), `Places`, `Portes`, `Bagages`, `Photo` (lien commençant par https://, sinon image générique), `Équipements` (séparés par des virgules).
- **Jamais affichées sur le site** : `Plaque`, `Locataire actuel`, `Date de retour`, `Notes`. Attention quand même : la feuille publiée est lisible par toute personne qui a le lien.
- **Données privées** : `Locataire actuel`, `Date de retour`, `Notes` et les prix neufs (PDM, Classic Bikes) sont dans l'onglet **« Privé (ne pas publier) »**, qui n'est pas publié. Ne les remets pas dans l'onglet « Flotte Véhicules ». Dans « Publier sur le Web », garde seulement « Flotte Véhicules » coché, jamais « Document entier ».

**Bon à savoir**
- Pour voir une modification tout de suite : admin → *Gestion du Parc* → **Relire la feuille maintenant**. Le bandeau vert indique la dernière lecture et les lignes ignorées (avec la raison).
- Tant que la feuille est branchée, l'admin ne peut plus ajouter/modifier/supprimer de véhicule ni de catégorie (ce serait écrasé). Les collections et les réservations restent gérées dans l'admin.
- Si Google ne répond pas ou si la feuille devient invalide, le site garde le dernier catalogue correct.
- Pour revenir à la gestion depuis l'admin : supprime la variable `GOOGLE_SHEET_CSV_URL` sur Render.
- Option : `SHEET_SYNC_MINUTES` (1 à 60, défaut 5) change la fréquence de lecture.

## Véhicules de particuliers et onglet « Location Externe »

Un joueur propose son véhicule sur la page **Louer mon véhicule**. La demande arrive dans l'admin, onglet **Véhicules de particuliers**. Rien n'est publié avant **Valider et mettre en ligne**. Le partage (20 % taxes, 40 % propriétaire, 40 % B & W) porte sur le prix de location, hors options.

Le site sait écrire les véhicules validés dans l'onglet **Location Externe** de la feuille « Gestion flotte B&W ». Il faut relier les deux une fois :

1. Dans la feuille : *Extensions → Apps Script*. Remplace tout le contenu par celui de `google-apps-script/LocationExterne.gs`, puis enregistre.
2. *Déployer → Nouveau déploiement → Application Web*. Exécuter en tant que : **moi**. Accès : **Tout le monde**. Clique sur **Déployer** et accepte l'autorisation Google.
3. Copie l'URL de l'application Web (elle finit par `/exec`). **C'est un secret** : qui l'a peut écrire dans cet onglet.
4. Sur Render → ton service → *Environment* : ajoute `EXTERNAL_SHEET_SCRIPT_URL` = cette URL. Sauvegarde.

**Protéger le script avec un jeton (conseillé)**
1. Invente un long mot de passe (30 caractères au hasard), sans le réutiliser ailleurs.
2. Sur Render → *Environment* : ajoute `EXTERNAL_SHEET_TOKEN` = ce mot de passe. Sauvegarde.
3. Dans Apps Script → *Paramètres du projet → Propriétés du script* : ajoute la propriété `JETON` avec la même valeur. À partir de là, le script refuse tout envoi sans ce jeton.

**Mettre le script à jour** : colle le nouveau code, enregistre, puis *Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer*. L'URL ne change pas.

**Bon à savoir**
- Ne publie jamais l'onglet « Location Externe » sur le Web : il contient les coordonnées des propriétaires.
- Ne renomme ni l'onglet, ni les titres de colonnes, et garde « Référence » en colonne A. Tu peux ajouter tes propres colonnes, le site n'y touche pas.
- C'est le site qui remplit l'onglet, pas l'inverse : pour changer un tarif ou retirer un véhicule, passe par l'admin.
- Si l'envoi échoue, l'admin l'affiche et le site réessaie toutes les 10 minutes.

## Alertes Discord

Le site peut écrire dans un salon Discord à chaque réservation, annulation par un client ou véhicule proposé par un particulier. Le message donne le véhicule, les dates et le montant, jamais le nom ni le téléphone.

1. Dans Discord, sur un salon **privé** : *Modifier le salon → Intégrations → Webhooks → Nouveau webhook*, puis **Copier l'URL du webhook**. **C'est un secret** : qui l'a peut écrire dans le salon.
2. Sur Render → ton service → *Environment* : ajoute `DISCORD_WEBHOOK_URL` = cette URL. Sauvegarde.
3. Dans l'admin, onglet *Dossiers Réservations* : clique sur **Envoyer un test**.

Si Discord est en panne, la réservation passe quand même et l'admin affiche l'erreur.

## Connexion des clients avec Discord

Un client doit se connecter avec son compte Discord pour réserver, proposer un véhicule et gérer ses réservations. Cette connexion ne donne aucun accès à l'admin. **Sans les deux variables ci-dessous, personne ne peut réserver** : le site affiche les numéros de téléphone à la place.

1. Sur https://discord.com/developers/applications : **New Application**, nomme-la « B & W » (c'est le nom que verront les clients).
2. Onglet **OAuth2**, dans *Redirects* : ajoute `https://bw-location.onrender.com/api/auth/discord/callback` (ton adresse exacte, sans rien changer à la fin), puis **Save Changes**.
3. Toujours dans **OAuth2**, copie le **Client ID**, puis **Reset Secret** pour obtenir le **Client Secret**. **C'est un secret** : ne le mets ni sur GitHub, ni dans un message.
4. Sur Render → ton service → *Environment* : ajoute `DISCORD_CLIENT_ID` et `DISCORD_CLIENT_SECRET`. Sauvegarde (le service redémarre).

**Bon à savoir**
- Le site lit seulement l'identifiant, le pseudo et l'avatar. Ni email, ni serveurs, ni messages.
- Avec ton propre nom de domaine : ajoute aussi `DISCORD_REDIRECT_URI` = `https://ton-domaine.fr/api/auth/discord/callback`, et la même adresse dans *Redirects*.
- Si la connexion échoue, cherche `discord_login` ou `Connexion Discord désactivée` dans les logs Render.
- Rien à voir avec `DISCORD_WEBHOOK_URL`, qui sert aux alertes dans ton salon.

## PDF de comptabilité dans le Google Sheet

Chaque semaine terminée donne un PDF. Il est rangé dans un dossier Google Drive **« Comptabilité B&W »**, créé automatiquement et privé. L'onglet **« Comptabilité »** de la feuille, créé lui aussi tout seul, contient une ligne par semaine avec le lien du PDF. Aucun montant n'est écrit dans la feuille.

**À faire une fois** (même script et même URL que « Location Externe »)
1. Dans la feuille : *Extensions → Apps Script*. Remplace tout le contenu par celui de `google-apps-script/LocationExterne.gs`, puis enregistre.
2. En haut, choisis la fonction **autoriser**, clique sur **Exécuter** et accepte l'accès à Google Drive.
3. *Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer*. L'URL ne change pas.

**Bon à savoir**
- Le PDF part dans l'heure qui suit la fin de la semaine (dimanche minuit), ou au réveil du site s'il était en veille. Si une semaine passée change, son PDF est remplacé.
- Pour qu'un associé ouvre les PDF, partage le dossier avec son adresse Google. Voir la feuille ne suffit pas.
- Tu peux déplacer ou renommer le dossier, mais pas l'onglet « Comptabilité ».
