# B & W — Fiche de Suivi & Architecture

> **Objectif :** Comprendre l'ensemble du projet sans lire tous les fichiers.

## 1. Vue d'ensemble
- **Nom :** B & W (Location de véhicules GTA 5 / Los Santos)
- **Stack :** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + Backend Node.js (`server/index.mjs`, seule dépendance : `pg` pour PostgreSQL en ligne).
- **Couleurs :** Petrol Abyss (`#0D1E26`), Terracotta (`#E76933`), Linen/Sand (`#FDFCF9`).
- **Commandes :**
  - `npm install`
  - `npm run server` → Lance l'API sécurisée sur `http://127.0.0.1:3001`
  - `npm run dev` → Lance Vite sur `http://localhost:5173` (proxy `/api` → `3001` dans `vite.config.ts`)
  - `npm run build` → `tsc -b && vite build`

## 2. Sécurité & Authentification Admin
- **Détail complet : `SECURITE.md`** (audit du 18/12/2026). Briques dans `server/security.mjs`.
- **Aucun secret ni BDD dans `src/` ou `localStorage` pour l'admin.**
- **Backend (`server/index.mjs`) :**
  - `validateEnv()` au démarrage : en prod, refuse de démarrer sans `DATABASE_URL` valide, avec `ADMIN_PASSWORD` < 12 caractères ou par défaut.
  - Mot de passe admin : scrypt asynchrone N=2^15 (champ `kdf` dans le compte ; anciens hachages sans `kdf` = N=2^14, mis à niveau à la connexion). Défaut local `admin@bw.com` / `admin2026` (dev uniquement).
  - Session : cookie `__Host-bw_admin_session` (dev : `bw_admin_session`) HttpOnly, Secure, SameSite=Strict, signé HMAC-SHA256, 8 h ou 7 j. Logout = rotation de `sessionSecret` du compte (ferme ses sessions à lui).
  - Comptes (`server/accounts.mjs`) : compte principal = clé `admin` (depuis `ADMIN_EMAIL` / `ADMIN_PASSWORD`), autres comptes = clé `admin-accounts`. Mêmes droits, sauf `POST/DELETE /api/admin/accounts` réservés au principal. Écran : `src/components/AdminAccounts.tsx`.
  - Double authentification (`server/twoFactor.mjs`, écran `src/components/AdminTwoFactor.tsx`) : facultative, par compte, TOTP sans dépendance. Champ `twoFactor` du compte (`secret`, `lastStep` contre la réutilisation d'un code, empreintes des codes de secours), absent = désactivée. `POST /api/admin/login` répond `twoFactorRequired` puis attend `code` avec le mot de passe. Routes : `POST /api/admin/two-factor/setup|enable|disable|recovery-codes` et `POST /api/admin/accounts/:id/reset-two-factor` (principal). `ADMIN_RESET=1` la retire du compte principal.
  - CSRF : origine vérifiée sur toute écriture `/api/*` + cookie lisible `__Host-bw_csrf` à renvoyer dans `X-CSRF-Token` pour les écritures admin (`src/api.ts` le fait). Requêtes `OPTIONS` refusées, aucun en-tête CORS.
  - Validation stricte (`validateCar`, `validateBookingRequest`, `validateCarList`) : liste blanche de champs, images `https://` seulement.
  - En-têtes : CSP, HSTS, X-Frame-Options, etc. sur toutes les réponses. Redirection HTTPS en prod.
  - Rate-limits (`RateLimiter`) : global 300 / 5 min / IP, login 5 échecs / 15 min / IP + 20 / 15 min au total, réservations 20/h, recherche + annulation 30/15 min, écritures admin 120/5 min.
  - Journal `[SECURITY]` dans les logs + `GET /api/admin/security-events` (500 derniers).
  - Corps JSON max 100 Ko, `Content-Type: application/json` obligatoire.
- **Routes API :**
  - **Publiques :** `GET /api/public/catalog`, `POST /api/public/bookings`, `POST /api/public/bookings/claim` (`{id, email}`), `POST /api/public/bookings/:id/cancel` (connexion Discord, voir §12)
  - **Auth :** `GET /api/admin/me`, `POST /api/admin/login`, `POST /api/admin/change-password`
  - **Protégées (cookie requis, + `X-CSRF-Token` en écriture) :** `POST /api/admin/logout`, `GET /api/admin/security-events`, `GET/PATCH/DELETE /api/admin/bookings`, `POST/PUT/DELETE /api/admin/cars`, `POST /api/admin/cars/reset`, `PUT /api/admin/categories`, `PUT /api/admin/collections`, `GET/POST /api/admin/sheet-sync`
- **Réservations (serveur = source de vérité) :** le client envoie un `BookingRequest` (`carIds`, dates, options, conducteur, paiement). Le serveur génère l'ID (`BW-AAAA-XXXXXX`, 6 caractères aléatoires), relit le véhicule dans `db.json` (refus si indisponible), recalcule `days` et `totalEstimatedPrice` (voir §13) et force `status: en_attente`.
- **Accès client à un dossier :** compte Discord obligatoire (voir §12). Annulation client possible seulement si `en_attente` ou `confirmée`.
- **Validation admin :** statut de dossier limité aux 5 valeurs du type `Booking['status']`, véhicule = nom + prix requis, ID véhicule généré/dédoublonné côté serveur.

## 2a bis. Avis clients (22/12/2026)
- Un avis par dossier **terminé** : note prestation + note véhicule (1 à 5, entiers) + commentaire facultatif (500 max). Accès par le compte Discord du dossier (`ManageBookingModal` → `ReviewForm`).
- Stockage : `db.reviews`, **jamais dans `db.cars`** (la synchro Google Sheets remplace les véhicules). Lien par `carId` : changer le numéro d'un véhicule dans la feuille détache ses avis.
- Logique dans `server/reviews.mjs`. Routes : `POST /api/public/bookings/:id/review`, `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id` (`{hidden}`), `DELETE /api/admin/reviews/:id`. Le catalogue public renvoie `reviews`, `carRatings`, `serviceRating` (avis masqués exclus, référence du dossier jamais publiée).
- `App.tsx` remplace `rating` / `reviewsCount` de chaque véhicule par la moyenne des avis (0 = « Pas encore noté »). La section « Avis clients » de l'accueil reste masquée tant qu'aucun vrai avis commenté n'existe.
- Modération : onglet admin « Avis clients » (`AdminReviewsPanel`).

## 2a ter. Dates prises, alertes et bon (23/12/2026)
- **Doubles réservations :** `server/availability.mjs` (règle de chevauchement copiée dans `src/utils/availability.ts`, garder les deux identiques). Marge de 1 h entre deux locations. Une demande `en_attente` bloque les dates 3 jours (choix de Kevin, 26/12/2026), `confirmée` et `clés_remises` toujours ; un véhicule pas encore rendu reste pris après la date prévue. Heures = heure de Paris.
- **Planning admin :** `src/components/AdminPlanningPanel.tsx` (départs et retours du jour, 14 jours, une barre par location). Blocages d'un véhicule dans `db.blocks` (`GET/POST /api/admin/blocks`, `DELETE /api/admin/blocks/:id`) : jours entiers, refusés aux clients comme une location, motif jamais public. Bloquer sur un dossier existant ou confirmer un dossier sur un blocage demande une confirmation (`force`).
- **Ouvert 24 h/24** (26/12/2026) : départ et retour à chaque heure pleine (`HOURS`, `pickupHours` dans `src/utils/availability.ts`), sans les heures passées. Le serveur refuse un départ passé de plus d'une heure.
- **Départ passé avant la réponse :** valider le dossier renvoie 409 (`force` passe outre). `PUT /api/admin/bookings/:id/departure` décale tout le séjour, même durée et même prix (`moveBooking`, formulaire `MoveBookingForm`) ; refusé si le véhicule est pris ou bloqué.
- **Retards et prolongations :** jamais facturés. `PUT /api/admin/bookings/:id/return` change la date de retour (dossier validé ou clés remises), sans toucher au prix ni aux paiements ; refusé si le véhicule est pris ou bloqué. Retour prévu au départ gardé dans `originalReturn`. Retard affiché : `lateLabel` dans `src/utils/availability.ts`.
- `GET /api/public/availability` : périodes prises par véhicule, sans nom ni référence. `POST /api/public/bookings` répond 409 si les dates sont prises, et limite à 6 réservations / h / IP. Départ refusé s'il est passé ou à plus d'un an.
- Admin : confirmer un dossier qui en chevauche un autre renvoie 409 avec la liste ; `force: true` passe outre. `booking.overlaps` alimente l'encadré rouge.
- Annulation client d'un dossier `confirmée` refusée à moins de 2 h du départ.
- **Discord :** `server/discord.mjs`, variable `DISCORD_WEBHOOK_URL` (secret). Jamais de nom ni de téléphone dans le message.
- **Rappel des demandes sans réponse** (26/12/2026) : `server/reminders.mjs`, vérifié au démarrage puis toutes les 15 min. Au plus deux messages par demande : à moins de 6 h du départ, et 24 h avant la libération des dates (`booking.reminders`). Site en veille sur Render = rappel envoyé au réveil.
- **Reçu (ex-« bon ») :** texte selon le statut ; QR code = `/#dossier=<référence>`, qui ouvre le dossier dans l'admin après connexion. Fenêtre `BookingConfirmationModal`, PDF d'une page A4 dans `src/utils/receiptPdf.ts` (jsPDF, chargé au clic), contenu commun dans `src/utils/receipt.ts`. Le détail du prix n'est affiché que s'il tombe juste avec `totalEstimatedPrice`. Le PDF est fait dans le navigateur, le serveur ne stocke rien. Paiement, reste à payer, remboursement et caution (reçue, rendue, retenue) viennent de `booking.settlement`, calculé par `settlementOf` (`server/accounting.mjs`) à chaque lecture, jamais stocké : montants et dates seulement, ni employé ni motif. Une location prolongée affiche le retour prévu au départ (`originalReturn`).
- **Tableur :** textes jamais lus comme des formules ; jeton facultatif `EXTERNAL_SHEET_TOKEN` = propriété `JETON` du script.

## 2a quater. Petites failles fermées (23/12/2026)
- **Photos des véhicules :** un lien https, sans envoi, copie ni stockage (choix de Kevin, 25/12/2026). Dans l'admin, la photo d'une demande pas encore validée ne s'affiche qu'après un clic, car le lien vient d'un inconnu.
- **Demandes :** une seule en attente par email, bouton « Refuser les demandes en attente ».
- **Montants :** `MAX_AMOUNT` = 100 millions.
- **Comptabilité :** aucun versement ajouté ou annulé dans une semaine clôturée. Un dossier qui a une écriture ne se supprime pas, il s'annule.

## 2b. Front ↔ API
- Toutes les écritures passent par `src/api.ts` (une fonction par route). `App.tsx` met à jour son état **avec la réponse serveur**, jamais avant.
- Une erreur 401 sur une action admin déconnecte l'admin côté front (session expirée).
- `BookingModal` et `VehicleDetailModal` sont des wrappers qui montent le contenu avec `key={car.id}` (pas de hooks après un `return null`).

## 3. Règles Métier Implémentées
- **Dates de réservation :** La date de départ est automatiquement réglée **la veille** de la date de restitution (`Hero.tsx`, `BookingModal.tsx`).
- **Carburants :** Uniquement `Thermique` ou `Électrique` (aucune mention de chevaux `ch`, consommation `L/100`, ni type de boîte).
- **Tuning GTA 5 :** Niveaux 1 à 5 pour `engineLevel`, `transmissionLevel`, `brakesLevel`, `suspensionLevel` + `turbo` (`boolean`).
- **Marques GTA 5 :** Menu déroulant complet (`src/data/gtaBrands.ts`).
- **Catégories & Collections :** Dynamiques, ajoutables/renommables/supprimables depuis l'onglet Admin **Catégories & Collections**.
- **Édition complète :** Chaque véhicule est modifiable en entier via `AddCarModal.tsx` (`carToEdit`).

## 4. Carte des Fichiers Clés
- `server/index.mjs` : Serveur HTTP, auth scrypt/HMAC, CRUD `db.json`.
- `server/seedData.mjs` : Flotte initiale (18 véhicules GTA 5).
- `src/types/index.ts` : Types (`Car`, `TuningSpecs`, `Booking`, `DEFAULT_CATEGORIES`, `DEFAULT_COLLECTIONS`).
- `src/App.tsx` : Orchestrateur principal (état global, handlers qui appellent `src/api.ts`).
- `src/api.ts` : Client HTTP de l'API (public + admin, `credentials: 'include'`).
- `src/components/Navbar.tsx` : Navigation + lien `Collections` + accès Admin.
- `src/components/Hero.tsx` : Recherche avec date départ = veille du retour + catégories dynamiques.
- `src/components/CollectionsMenu.tsx` : Menu interactif par collection.
- `src/components/FleetCatalog.tsx` : Catalogue filtrable (marque GTA, catégorie, collection, carburant, prix). Tri par défaut « Par catégorie » : sous « Toutes », un titre et un nombre de véhicules par catégorie, dans l’ordre des onglets (ordre de la feuille). Badge « Indisponible pour le moment » et bouton Réserver désactivé si `available` est faux.
- `src/components/BookingModal.tsx` : Formulaire client en 4 étapes (envoie un `BookingRequest`).
- `src/components/ManageBookingModal.tsx` : Dossiers du compte Discord, annulation, ajout d'un ancien dossier fait par email.
- `src/components/AdminLoginModal.tsx` : Connexion admin via `/api/admin/login`.
- `src/components/AdminDashboard.tsx` : 3 onglets (`Gestion du Parc`, `Dossiers Réservations`, `Catégories & Collections`). En mode feuille : bandeau vert (dernière lecture, nb de véhicules, lignes ignorées, dernière erreur) et bouton « Relire la feuille maintenant » à la place d'Ajouter / Réinitialiser.
- `server/sheetSync.mjs` : synchro du catalogue depuis Google Sheets (voir §5 et §6).
- `src/components/AddCarModal.tsx` : Ajout & édition complète d'un véhicule + sélection/création de collection.

## 5. Stockage & Hébergement (ajouté le 18/12/2026)
- `server/storage.mjs` : couche de stockage clé/valeur (`db`, `admin`). **Sans `DATABASE_URL`** → fichiers `server/data/<clé>.json` (mode local). **Avec `DATABASE_URL`** → PostgreSQL (table `bw_store(key, value jsonb)`, créée automatiquement), via la dépendance `pg`.
- `server/index.mjs` charge `db` et `admin` en mémoire au démarrage ; `loadDb()` renvoie une copie, `saveDb()` met le cache à jour tout de suite puis écrit dans la base via une file d'écritures ordonnée (`persist`). Les handlers font `await saveDb(db)`.
- Production (`NODE_ENV=production` ou variable `RENDER`) : écoute sur `0.0.0.0`, cookie admin `Secure`, IP client lue dans `true-client-ip` / `x-forwarded-for`, sert le build Vite (`dist/`, fallback SPA sur `index.html`), refuse de démarrer sans `ADMIN_PASSWORD` si aucun admin n'existe. `ADMIN_RESET=1` réécrit l'admin depuis `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- `GET /api/health` pour le health check. `npm start` lance le serveur. `npm run db:import [-- --force]` copie `server/data/db.json` vers la base de `DATABASE_URL`.
- **Catalogue Google Sheets (`server/sheetSync.mjs`)** : si `GOOGLE_SHEET_CSV_URL` est définie (lien « Publier sur le Web », `pubhtml` converti en `output=csv`), le serveur relit la feuille au démarrage puis toutes les `SHEET_SYNC_MINUTES` (défaut 5) et remplace `db.cars` + `db.categories` (collections fusionnées). Colonnes lues par nom d'en-tête : Numéro de véhicule, Nom du véhicule, Moteur/Freins/Transmission/Suspension (Origine=1, Niveau N=N, Max / Compétition=5), Turbo, Catégorie, Statut (« Disponible » = réservable), Tarif / Jour (obligatoire), Tarif / Semaine et / Mois (affichés en équipements) ; Prix barré (→ originalPrice si > tarif jour), Caution, Kilométrage inclus ; Marque, Modèle complet, Collection, Tag, Description (→ highlightText), Carburant, Places, Portes, Bagages, Photo (https, sinon image générique), Équipements (séparés par , ou ;). Jamais publiées : Plaque, Locataire actuel, Date de retour, Notes. ID = `v-<numéro>` sinon `v-<nom>[-<plaque>]`. Échec réseau / réponse non CSV / redirection hors Google / zéro véhicule valide → catalogue précédent conservé. En mode feuille, les écritures admin sur véhicules et catégories renvoient 409. `GET/POST /api/admin/sheet-sync` = état / relecture immédiate (bouton dans l'admin). Le catalogue public renvoie `managedBySheet`.
- Déploiement : Render (service web gratuit, `render.yaml`) + Neon (PostgreSQL gratuit). Guide utilisateur : `DEPLOIEMENT.md`. `server/data/` est dans `.gitignore`.

## 6. Feuille Google Sheets « Gestion flotte B&W » (état au 18/12/2026, soir)
- Onglet **Flotte Véhicules**, en-têtes en ligne 12, données lignes 13 à 119 (**107 véhicules**). Lignes 1 à 11 = tableau de bord (KPI), à ne pas déplacer.
- Ordre actuel des colonnes (onglet publié, gid 0) : B Numéro · C Nom · D Plaque · E–H Moteur / Freins / Transmission / Suspension · I Turbo · J Catégorie · K Statut · L Tarif / Jour · M Semaine · N Mois · O Prix barré · P Caution · Q Kilométrage inclus · R Marque · S Modèle complet · T Collection · U Tag · V Description · W Carburant · X Places · Y Portes · Z Bagages · AA Photo · AB Équipements.
- Le serveur lit les colonnes **par nom d'en-tête**, pas par position : on peut déplacer ou insérer des colonnes sans casser la synchro, tant que les en-têtes gardent leur nom. L'URL publiée (`GOOGLE_SHEET_CSV_URL`, gid 0) n'a pas changé.
- Listes déroulantes : Catégorie (24 choix : les 18 d'origine + les 6 du site), Collection (les 5 collections du site), Carburant (Thermique / Électrique).
- **Onglet « Privé (ne pas publier) »** (gid 426195083, non publié, son lien publié renvoie 403) : Numéro de véhicule, Nom du véhicule, Prix neuf (PDM), Prix neuf (Classic Bikes), Locataire actuel, Date de retour, Notes, **Prix full perf (x4,5)** (colonne I, formule ARRAYFORMULA en I13). Rempli **seulement** si, sur la même ligne de « Flotte Véhicules » : Moteur = Niveau 4 ou Max / Compétition (le menu n'a pas de « Niveau 4 », le max moteur s'appelle Max / Compétition), Freins = Niveau 3 (ou Max), Transmission = Niveau 3 (ou Max) et Turbo = Oui. Valeur = prix de base × 4,5 (prix de base = PDM, sinon Classic Bikes ; full perf = 3,5 × le prix de base). Au 19/12/2026 : 7 véhicules (Banshee 900R Flash McQueen, Hardy, Issi Classique, Turismo Classique, 3 × Uranus LowSpeed). La formule lit « Flotte Véhicules » **ligne à ligne** : les deux onglets doivent garder le même ordre. Si on ajoute des lignes après la 119, étendre la plage de la formule. Ces colonnes ont été retirées de l'onglet publié le 18/12/2026 au soir. Les lignes sont dans le même ordre que l'onglet publié mais ne sont **pas liées** : si on ajoute ou trie des véhicules dans « Flotte Véhicules », il faut le faire aussi dans « Privé ». Publication : seul « Flotte Véhicules » est coché dans « Publier sur le Web ».
- **Grille de tarifs proposée (onglet Privé, 20/12/2026)** : réglages en O2:P5 (P2 = tarif jour en % du prix neuf, 1 % (calé pour que la Banshee 900R full perf reste sous 250 000 par mois) ; P3 = semaine = jour × 5 ; P4 = mois = jour × 18 ; P5 = caution en % du prix neuf, 10 %). Colonnes J « Tarif / Jour proposé » (arrondi à 50), K « Tarif / Semaine proposé », L « Tarif / Mois proposé », M « Caution proposée » (arrondie à 500), formules ARRAYFORMULA en ligne 13. Prix de base = Prix full perf (colonne I) si le véhicule est en full perf, sinon PDM, sinon Classic Bikes (vaut pour le tarif jour et la caution). Cette grille proposée n'a **pas** été retenue.
- **Grille officielle (fournie par Kevin en PDF, 20/12/2026)** : appliquée dans « Flotte Véhicules » L13:N119 (Tarif / Jour, Semaine, Mois) pour les 107 véhicules. Saisie sous forme de trois tableaux littéraux `={800;1400;…}` en L13, M13 et N13 qui remplissent la colonne vers le bas (ordre des lignes = ordre du PDF, vérifié). Attention : taper une valeur dans une cellule L14:N119 casse le tableau (#REF!) ; pour changer un prix, modifier le nombre dans la formule de la ligne 13, ou remplacer toute la colonne par des valeurs. Logique de Kevin : jour = semaine ÷ 4,5 ; mois = 2,8 × semaine. 
- **Caution (20/12/2026)** : même montant pour tous les véhicules = plein 750 + full réparation 1 150 + changement de serrure 7 500 + changement de clés 1 500 + révision 5 250 = **16 150**. Réglages dans Privé O8:P12, total en P13 (=SOMME). « Flotte Véhicules » P13 = `ARRAYFORMULA(SI(C13:C119="";"";'Privé (ne pas publier)'!$P$13))` : changer un frais dans Privé met à jour toutes les cautions. - **Prix barré (20/12/2026)** : « Flotte Véhicules » O13 = `ARRAYFORMULA(SI(L13:L119="";"";L13:L119*1,2))`, soit le tarif jour + 20 % (le site affiche le prix barré à côté du tarif jour). Les anciens réglages O2:P5 et colonnes J:M de Privé ne servent plus.
- Prix neufs (format `$`) :
  - PDM : relevé sur `pdm-premium-deluxe-motorsport-…run.app` (API `GET /api/vehicles`), 78 véhicules trouvés. Le site PDM affichait un avertissement « prix en cours de vérification » au moment du relevé.
  - Classic Bikes : relevé sur `classicbikes.fr/catalogue.php`, 30 véhicules (les 29 absents de PDM + Sentinel Classique Large). Flash GT relevé au prix normal (210 989 $), pas au prix promo −5 %.
  - Résultat : les 107 véhicules ont au moins un prix neuf. Ces prix ne se mettent pas à jour tout seuls : il faut refaire un relevé.
- Pas encore fait : afficher « Prix sur demande » pour les véhicules sans tarif / jour (idée abandonnée à la demande de Kevin).

## 7. Véhicules de particuliers (22/12/2026)
- Page publique `#proposer` (`ListVehiclePage` + `ListingForm`) → `POST /api/public/listings` (5/h/IP, `acceptShare: true` obligatoire). Statuts : `en_attente` → `validée` | `refusée` | `retirée`.
- Stockage : `db.externalListings`, **à part de `db.cars`** (la synchro Google Sheets remplace `db.cars`). Logique dans `server/externalListings.mjs`. Collection obligatoire.
- Le catalogue public renvoie `externalCars` (véhicules validés, `external: true`), sans propriétaire ni plaque. `App.tsx` les fusionne dans `cars` ; l'admin du parc reçoit `fleetCars` (flotte B & W seule).
- Admin : onglet « Véhicules de particuliers » (`AdminListingsPanel`), routes `GET /api/admin/listings`, `PATCH|PUT|DELETE /api/admin/listings/:id`. Suppression refusée si une réservation est en cours.
- Partage 20 / 40 / 40 sur le prix de location hors options : `splitPrice` (serveur) = `src/data/externalShare.ts`, à garder identiques. Enregistré dans `booking.split` ; `externalOwner` n'est ajouté qu'aux réponses admin.
- Tableur : `server/externalSheet.mjs` envoie la liste complète à `google-apps-script/LocationExterne.gs` (variable `EXTERNAL_SHEET_SCRIPT_URL`, secrète), qui met à jour l'onglet « Location Externe » (gid 1153986259, jamais publié) par référence et par titre de colonne.
- **Caution unique (22/12/2026)** : 16 150 $ pour tous, plus de case dans les formulaires. `DEPOSIT_AMOUNT` (`server/security.mjs`, imposé par le serveur) = `src/data/deposit.ts`. Pour la flotte, la feuille Google reste lue (colonne Caution), avec 16 150 si la case est vide : si le montant change, modifier la feuille ET les deux constantes.
- **Tarif des particuliers** : trois modes (`pricingMode`) : `manual` (jour, semaine, mois), `day` (semaine = 4,5 × jour, mois = 2,8 × semaine), `new` (prix neuf, recommandé). Calcul dans `server/pricing.mjs` = `src/data/pricing.ts`, à garder identiques ; le serveur recalcule toujours. Le mode et le prix neuf sont dans `listing.pricing`, jamais publiés.
- Règles du mode `new` calées sur la grille PDF de Kevin : tranches sur le prix neuf, coût de la préparation en multiple du prix neuf (full perf = 3,5), remises 4x4 / camions / bus / remorques…, + 10 % pour Cars et Fast & Furious, plancher 3 500 la semaine. Moteur niveaux 3 et 4 et suspension niveau 4 sont interpolés : ils ne figurent pas dans la grille.

## 8. Photos modifiables depuis l'admin (23/12/2026)
- Flotte : bouton « Photo » (`CarPhotoModal`) → `PUT /api/admin/car-photos/:id` (`url` ou `null`), autorisé même quand la feuille Google fait foi. Les choix sont dans `db.carPhotos` (id → adresse), **à part de `db.cars`**, et appliqués à la lecture par `photoCars` / `withPhoto`. La photo choisie passe avant la colonne Photo de la feuille ; « Remettre la photo d'origine » la supprime.
- Pas d'envoi de fichier. Les photos envoyées avant le 25/12/2026 restent dans le stockage (`photo-<id>`) et lisibles sur `GET /photos/<id>`.
- Photos livrées avec le site : fichier dans `public/vehicules/` (JPG 16:10) + une ligne dans `SITE_PHOTOS` (`server/photos.mjs`). Ordre : choix de l'admin, puis `SITE_PHOTOS`, puis colonne Photo de la feuille.
- Véhicules de particuliers : même champ (`PhotoField`) dans « Modifier ». Le formulaire public n'accepte qu'un lien, pas d'envoi de fichier.

## 9. Comptabilité (23/12/2026)
- Admin : onglet « Comptabilité » (`AdminAccountingPanel` + `src/components/accounting/`), textes, dates et export CSV dans `src/utils/accounting.ts`. Tout le calcul et toutes les règles sont dans `server/accounting.mjs`. Les données sont chargées par `AdminDashboard`, qui affiche aussi le CA de la semaine en haut.
- **Dû** : recalculé depuis les dossiers. **La location se paie en une fois, au départ** (choix de Kevin, 26/12/2026 ; avant, un paiement tous les 7 jours). `en_attente` ne compte pas. États : `late` (clés remises et date de départ passée), `due`, `keys` (clés non remises). Dossier déjà payé en partie à la semaine : le solde est dû en une fois. Clés remises = prix entier dû, même si le véhicule est rendu plus tôt.
- **Annulation** : gratuite jusqu'à 2 h avant le départ. Après la remise des clés, le serveur la refuse (client et admin) et rien n'est remboursé, même en cas de retour anticipé (choix de Kevin, 26/12/2026). La règle est écrite dans l'accueil, la FAQ, la fiche véhicule, la réservation et le reçu (`NO_REFUND` dans `src/utils/receipt.ts`). En cas d'erreur de clic, repasser d'abord le dossier à « Prête au retrait ».
- **Payé** : écrit dans `db.accounting` (`payments`, `entries`, `deposits`, `payouts`, `closedWeeks`) avec une copie du client et du véhicule. Supprimer un dossier ou changer son statut ne modifie donc jamais ce qui est encaissé.
- **CA d'une semaine** = argent reçu cette semaine-là (date du paiement, lundi → dimanche, heure de Paris) + amendes + dégâts + cautions retenues − remises − remboursements. **Bénéfice** = CA − taxes − part des propriétaires − commissions − dépenses. Les ajustements sont entièrement pour B & W, même sur un véhicule de particulier.
- **Remise sur un dossier** (`PUT …/discounts/:dossier`, en $ ou en %, 0 la retire) : `booking.discount` en $. `totalEstimatedPrice` reste le prix avant remise ; le montant à afficher est `amountDue(booking)`. Elle baisse ce qu'il reste à payer, et seulement la part de B & W (jamais les taxes ni la part d'un propriétaire). Chaque paiement garde la remise déduite (`payment.discount`) ; l'annuler la rend au dossier. Motif et employé dans `db.accounting.discounts`, jamais envoyés au client. La remise apparaît sur le reçu.
- **Ajustement** (bouton « Ajustement ») : correction libre en plus ou en moins, remboursement, amende, dégâts. Il change le CA de la semaine, pas ce que le client doit. Le type `remise` n'est plus proposé, les anciennes écritures restent lisibles.
- Clôture : semaines terminées seulement ; aucune écriture ne peut plus y être datée ni annulée. Réouverture possible, tracée dans le journal de sécurité.
- Routes : `GET /api/admin/accounting` ; `POST|DELETE …/payments`, `…/entries`, `…/payouts` ; `POST|PATCH|DELETE …/deposits` ; `PUT …/weeks/:lundi`. Chaque écriture renvoie toute la comptabilité.
- L'employé (`by`) est l'identifiant du compte admin connecté, mis par le serveur ; les écritures d'avant le 26/12/2026 gardent le nom tapé à la main. Tous les prix du site s'affichent en $. Pas de paiement partiel. Les retards de restitution et les prolongations ne sont pas facturés (choix de Kevin).
- **Deux activités** (25/12/2026) : chaque écriture a un `sector`, `vehicules` ou `immobilier` (absent des anciennes = véhicules). `loyer` et `vente` sont toujours immobilier ; remises, amendes, etc. au choix. L'onglet Semaine affiche `caVehicles`, `caProperty` et `ca`, leur somme.
- **Commissions** (choix de Kevin, 26/12/2026) : 70 % (`COMMISSION_RATE`) de la part de B & W, remise déduite, pour le compte qui marque la location comme payée. Locations de véhicules seulement (ni immobilier, ni amendes, ni cautions). Montant gardé dans `payment.commission` : changer le taux ne modifie pas le passé, et les paiements d'avant n'en ont pas. Déduites du bénéfice la semaine du paiement, versées dans « À reverser » (`kind: 'commission'`). Un remboursement ne baisse pas la commission ; annuler le paiement la supprime.
- **Moyen de paiement** (choix de Kevin, 26/12/2026) : choisi dans la fenêtre « Payé », obligatoire. Gardé dans `payment.method` et copié dans `booking.paidWith` (reçu, dossier), retiré si le paiement est annulé. L'ancien champ `paymentMethodAtCounter` des dossiers, rempli d'office, n'est plus lu.
- **Primes** : écriture `prime` (dépense), saisie par semaine dans « Employés ». Comptée dans `expenses`, et à part dans `bonuses`.
- **PDF de la semaine** : `server/weekReport.mjs` (jsPDF côté serveur), envoyé par `externalSheet.sendWeekPdf` au même script Google. Vérifié au démarrage, chaque heure et à chaque clôture. `db.accounting.weekReports` garde l'empreinte du dernier envoi par semaine : un changement renvoie le PDF. Il contient des noms de clients : il va dans un dossier Drive privé, l'onglet « Comptabilité » n'a que les liens. Les libellés sont une copie de `JOURNAL_LABELS`.
- **Alerte de retard** : `alertLatePayments` (`server/index.mjs`) vérifie au démarrage puis chaque heure, et envoie un seul message Discord par paiement en retard. Déjà signalés : `db.accounting.lateAlerts`.
- Tout changement de statut passe par `setBookingStatus` (enregistre `keysAt` et `endedAt`).

## 10. Téléphones (22/12/2026)
- Tout est réglé sous 640 px (`max-sm:` ou valeurs de base suivies de `sm:`). Au-dessus, l'affichage ordinateur ne doit pas bouger.
- Fenêtres : `m-overlay` (fond), `m-panel`, `m-body` (zone qui défile), `m-foot`, `m-close` dans `src/index.css` les passent en plein écran. À reprendre pour toute nouvelle fenêtre.
- `src/utils/useBackToClose.ts` : le bouton Retour du téléphone ferme la fenêtre du dessus (dans la réservation, il revient à l'étape précédente). À appeler dans chaque fenêtre.
- Admin : les tableaux portent `m-cards` et s'affichent en fiches ; chaque `td` a un `data-label`, ou `m-full` pour prendre toute la largeur, et `m-actions` pour les boutons. La barre d'onglets défile horizontalement.
- Logo : composant `Logo` dans l’en-tête de chaque page et de chaque fenêtre (fond noir obligatoire, le logo est clair).
- Champs à 16 px minimum sur téléphone (sinon l'iPhone zoome), zones à toucher d'environ 44 px.

## 11. Immobilier (23/12/2026)
- Page publique `#immobilier` (`PropertiesPage` + `PropertyDetailModal`) : biens à louer et à vendre, filtres, visite par téléphone (`src/data/contacts.ts`). Pas encore de demande de visite en ligne ni de réservation.
- Le bandeau de l'accueil (`PropertyBanner`) n'apparaît que s'il y a au moins un bien en ligne. Le lien du menu est toujours là.
- Stockage : `db.properties`, **à part de `db.cars`** (la synchro Google Sheets remplace `db.cars`). Règles dans `server/properties.mjs` ; types et statuts à garder identiques dans `src/data/properties.ts`.
- Statuts : `brouillon` et `conclu` (loué ou vendu) invisibles, `disponible` et `réservé` en ligne. `privateNote` ne sort que des routes admin.
- `price` = loyer par semaine en location, prix total en vente. `deposit` = caution, location seulement.
- Admin : onglet « Immobilier » (`AdminPropertiesPanel` + `PropertyForm`), routes `GET|POST /api/admin/properties`, `PUT|DELETE /api/admin/properties/:id`. Le catalogue public renvoie `properties`.
- Comptabilité : loyers, ventes et commissions se saisissent à la main avec « Encaissement immobilier » (voir §9). Pas de loyers attendus ni de cautions.
- Menu du haut : sous 1280 px, « Engagements » et « Comment ça marche » sont masqués, faute de place.

## 11 bis. Politique de cookies (26/12/2026)
- Page publique `#cookies` (`src/components/CookiesPage.tsx`), ouverte depuis le bas de page. Liste des cookies et du stockage du navigateur dans `src/data/cookies.ts`.
- Seulement des cookies nécessaires (connexion, sécurité), donc pas de bandeau. **Ajouter ou changer un cookie, `localStorage` ou `sessionStorage` = mettre cette liste et sa date à jour.** Un cookie facultatif (publicité, mesure d'audience) demande l'accord du visiteur avant d'être posé.

## 11 ter. Données personnelles et CNIL (26/12/2026)
- Page publique `#confidentialite` (`src/components/PrivacyPage.tsx`), textes dans `src/data/privacy.ts`. **Nouvelle information demandée ou nouvel usage = mettre cette page à jour.** Rappel court sous les formulaires : `src/components/ui/PrivacyNotice.tsx`.
- `server/privacy.mjs` : au démarrage puis chaque heure, les dossiers finis depuis `RETENTION_MONTHS` (12, à garder égal à `RETENTION`) perdent nom, téléphone, permis, demande spéciale et compte Discord. Véhicule, dates et montants restent (`booking.erasedAt`). Les demandes de véhicules refusées ou retirées sont supprimées après le même délai (`closedAt`), sauf part encore due au propriétaire.
- Effacement à la demande : bouton du dossier admin, `POST /api/admin/bookings/:id/erase-client`, pour toute la personne. Refusé si une réservation est en cours. Copie de ses données par le client : `GET /api/public/my-data`.
- Un effacement change la semaine de comptabilité : son PDF est renvoyé et l'ancien part à la corbeille de Drive.
- Date de naissance et année de permis retirées : jamais demandées, l'ancien formulaire envoyait des valeurs inventées.
- Polices servies par le site (`@fontsource-variable`), plus aucun appel à Google Fonts.
- Déconnexion Discord : `client-sessions` garde la date de déconnexion 30 jours (plus de compteur permanent).

## 12. Connexion des clients avec Discord (25/12/2026)
- **Clients seulement** : jamais d'accès admin par Discord (choix de Kevin). **Obligatoire** pour réserver, proposer un véhicule, annuler et noter (choix de Kevin, 26/12/2026) : `requireClient` répond 401 sans connexion, 503 si Discord n'est pas configuré. En local aussi, il faut donc les variables Discord pour tester une réservation.
- `server/discordLogin.mjs` : OAuth2 code + PKCE + `state`, droit `identify` seul, jeton Discord non conservé. Désactivé sans `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` (le site invite à téléphoner). `DISCORD_REDIRECT_URI` facultatif (défaut : `RENDER_EXTERNAL_URL` + `/api/auth/discord/callback`).
- Session : cookie `__Host-bw_client_session` signé (30 jours, HttpOnly, SameSite=Strict), secret dans la clé de stockage `client-auth`. Sans état côté serveur : la déconnexion efface le cookie, changer `client-auth` ferme toutes les sessions client.
- Routes : `GET /api/auth/discord`, `GET /api/auth/discord/callback`, `GET /api/public/me` (`discordEnabled`, `user`, `bookings`), `POST /api/public/logout`.
- Réservation faite en étant connecté : `booking.discord` = `{id, username, name}`, affiché dans le dossier admin (« compte vérifié »). Les dossiers faits avant la connexion ne sont pas rattachés. Un dossier rattaché n'est pas gardé dans `localStorage`.
- **Pas d'email pour un client connecté** (réservation et véhicule proposé) : `driver.email` / `owner.email` est vide, et `discord` = `{id, username, name}` vient de la session, jamais du formulaire. Accès au dossier (annulation, avis) : son compte Discord seulement.
- **Dossiers d'avant, faits par email** : `POST /api/public/bookings/claim` (`{id, email}`) les rattache au compte connecté, une fois pour toutes. Automatique pour ceux gardés sur l'appareil (`bw_my_bookings_v2`, vidé ensuite), sinon formulaire dans « Mes réservations ». Les demandes de véhicules faites par email restent modifiables dans l'admin.
- Une personne = son identifiant Discord, sinon son email (`ownerKey`, `clientKey` : une demande en attente par personne, regroupement en comptabilité). Le tableur reçoit « pseudo (identifiant) » dans la colonne « Email / Discord ».
- Front : `src/utils/discordLogin.ts` (départ, retour au même endroit), `DiscordAccount.tsx` (bandeau), boutons dans `Navbar`.

## 13. Prix selon la durée (26/12/2026)
- La durée est convertie en mois de 30 jours, semaines et jours : `rentalPrice` dans `server/pricing.mjs` = `src/utils/pricing.ts`, à garder identiques. On retient le découpage le moins cher : 10 jours = 1 semaine + 3 jours, 5 ou 6 jours = 1 semaine, 20 jours = 1 mois (3 semaines dépassent le tarif mois).
- Un véhicule sans tarif semaine ou mois reste au tarif jour. Les options par jour comptent les jours réels.
- Le choix jour / semaine / mois de `BookingModal` ne sert qu'à choisir la durée : même durée, même prix.
- `booking.billed` = `{mois, semaine, jour}` facturés. Les dossiers sans `billed` sont d'avant : leur prix ne change pas et le reçu garde leur formule (`rateType`, `periods`).

## 14. Plusieurs véhicules et contrat (26/12/2026)
- Une demande (`POST /api/public/bookings`, `carIds`) crée **un dossier par véhicule**, avec les mêmes dates, options et conducteur (choix de Kevin). Clés, caution, paiement, retour, annulation et part du propriétaire restent donc séparés. Réponse : `{bookings}`. Tout ou rien : un seul véhicule pris refuse l'envoi.
- Limites : `MAX_CARS_PER_REQUEST` (4, serveur et `src/utils/availability.ts`) et `MAX_PENDING_PER_CLIENT` (4 véhicules en attente par compte Discord, demandes confondues).
- Choix des véhicules : `BookingVehicles.tsx`, à la première étape de `BookingModal`. Une seule alerte Discord par demande.
- **Contrat :** `booking.contract` = `{id: CT-…, version, acceptedAt}`, le même sur tous les dossiers de la demande (c'est lui qui les relie : `contractBookings`). Les dossiers d'avant n'en ont pas.
- Texte dans `src/data/contract.ts`. Pour le changer, ajouter une version dans `ARTICLES` et passer `CONTRACT_VERSION` (`server/index.mjs`) à cette version : les contrats déjà acceptés gardent leur texte.
- Deux cases obligatoires en plus des conditions, vérifiées par le serveur : `acceptLiability` (dégâts, actions illégales, fourrière) et `acceptDisclosure` (coordonnées transmises en cas d'affaire en justice).
- PDF fait dans le navigateur (`src/utils/contractPdf.ts`, mise en page commune avec le reçu dans `src/utils/pdf.ts`), depuis la fenêtre du reçu, côté client et admin. Il suit l'état des dossiers (dates, remise, annulation). Coordonnées du personnage seulement, **jamais le compte Discord** : la page « Données personnelles » (`src/data/privacy.ts`) le promet, garder les deux d'accord. L'effacement d'un client retire aussi `booking.contract`.

## 15. Clavier, pages légales et catalogue en panne (30/12/2026)
- **Fenêtres :** toute nouvelle fenêtre utilise `useDialog` (`src/utils/useDialog.ts`) sur l'élément qui couvre l'écran : focus à l'ouverture, Tab gardé à l'intérieur, Échap, retour au bouton de départ. L'admin ne se ferme pas avec Échap.
- **Textes légaux :** `#mentions-legales` et `#conditions` (`TextPage.tsx`, textes dans `src/data/legal.ts`). Une règle de réservation qui change = mettre à jour ce fichier, la FAQ et le contrat.
- **Places, portes, bagages :** `null` quand la case de la feuille est vide, et rien n'est affiché. Remplir la feuille suffit pour les faire apparaître.
- **Catalogue sans réponse :** `CatalogStatus` affiche un message et « Réessayer ». Il n'y a plus de véhicules d'exemple côté navigateur.
