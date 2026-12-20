# B & W — Fiche de Suivi & Architecture (Handoff Claude Code)

> **Objectif :** Permettre à Claude Code de comprendre l'ensemble du projet sans lire tous les fichiers.

## 1. Vue d'ensemble
- **Nom :** B & W (Location de véhicules GTA 5 / Los Santos)
- **Stack :** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + Backend Node.js (`server/index.mjs`, seule dépendance : `pg` pour PostgreSQL en ligne).
- **Design « Carbone & Champagne » (19/12/2026, retenu après essai d'une version claire) :** fond noir carbone (`ink-950` `#09090B`), ivoire (`bone`), accent or champagne (`ember-500` `#C8A66A` ; `ember-600` pour le texte sur fond clair ; texte `text-ink-950` sur les boutons dorés). Polices : **Saira** (titres `.font-display`, prix et chiffres via `font-mono` → chiffres tabulaires) + **Hanken Grotesk** (texte). Logo officiel fourni par Kevin (20/12/2026) : `public/bw-logo.png` (complet, fond transparent, pied de page) et `public/bw-logo-nav.png` (sans le slogan, barre de navigation), affichés par `src/components/ui/Logo.tsx` (`variant="nav" | "full"`). Favicon : `public/favicon-32.png` + `apple-touch-icon.png`. Source : `/mnt/project-files/logo-bw/bw-logo-officiel-transparent.png`.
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
  - Session : cookie `__Host-bw_admin_session` (dev : `bw_admin_session`) HttpOnly, Secure, SameSite=Strict, signé HMAC-SHA256, 8 h ou 7 j. Logout = rotation de `sessionSecret` (ferme toutes les sessions).
  - CSRF : origine vérifiée sur toute écriture `/api/*` + cookie lisible `__Host-bw_csrf` à renvoyer dans `X-CSRF-Token` pour les écritures admin (`src/api.ts` le fait). Requêtes `OPTIONS` refusées, aucun en-tête CORS.
  - Validation stricte (`validateCar`, `validateBookingRequest`, `validateCarList`) : liste blanche de champs, images `https://` seulement.
  - En-têtes : CSP, HSTS, X-Frame-Options, etc. sur toutes les réponses. Redirection HTTPS en prod.
  - Rate-limits (`RateLimiter`) : global 300 / 5 min / IP, login 5 échecs / 15 min / IP + 20 / 15 min au total, réservations 20/h, recherche + annulation 30/15 min, écritures admin 120/5 min.
  - Journal `[SECURITY]` dans les logs + `GET /api/admin/security-events` (500 derniers).
  - Corps JSON max 100 Ko, `Content-Type: application/json` obligatoire.
- **Routes API :**
  - **Publiques :** `GET /api/public/catalog`, `POST /api/public/bookings`, `POST /api/public/bookings/lookup` (`{id, email}`), `POST /api/public/bookings/:id/cancel` (`{email}`)
  - **Auth :** `GET /api/admin/me`, `POST /api/admin/login`, `POST /api/admin/change-password`
  - **Protégées (cookie requis, + `X-CSRF-Token` en écriture) :** `POST /api/admin/logout`, `GET /api/admin/security-events`, `GET/PATCH/DELETE /api/admin/bookings`, `POST/PUT/DELETE /api/admin/cars`, `POST /api/admin/cars/reset`, `PUT /api/admin/categories`, `PUT /api/admin/collections`, `GET/POST /api/admin/sheet-sync`
- **Réservations (serveur = source de vérité) :** le client envoie un `BookingRequest` (`carId`, dates, options, conducteur, paiement). Le serveur génère l'ID (`BW-AAAA-XXXXXX`, 6 caractères aléatoires), relit le véhicule dans `db.json` (refus si indisponible), recalcule `days` et `totalEstimatedPrice` (grille identique à `BookingModal.tsx`, à garder synchronisée) et force `status: en_attente`.
- **Accès client à un dossier :** référence **+ email du conducteur** obligatoires. Le navigateur garde `{id, email}` dans `localStorage` (`bw_my_bookings_v2`) pour retrouver ses dossiers. Annulation client possible seulement si `en_attente` ou `confirmée`.
- **Validation admin :** statut de dossier limité aux 5 valeurs du type `Booking['status']`, véhicule = nom + prix requis, ID véhicule généré/dédoublonné côté serveur.

## 2a. Parcours public (façon loueur, 19/12/2026)
- Trois vues dans `App.tsx` (`view`), liées au hash pour que le bouton Retour marche : **accueil** (sans hash), **résultats** (`#resultats`), **catalogue** (`#catalogue`).
- Accueil : `Hero` = module de réservation en premier (`SearchForm` : dates avec départ = veille du retour, type de véhicule) + onglet « Parcourir le catalogue ». Puis marques, collections, `FeaturedSelection` (3 mieux notés), engagements, étapes, agences, avis, FAQ.
- « Afficher les véhicules » → `SearchResults` : récap du trajet (modifiable), filtres (type, énergie, budget, tri), liste des véhicules `available` avec **prix total = prix/jour × jours** (`tripDays`, même calcul que `BookingModal`), indisponibles masqués (lien pour les afficher). « Réserver » ouvre `BookingModal` pré-rempli avec le trajet.
- Catalogue = `FleetCatalog` complet (lien Catalogue du menu, clic sur une collection), bouton « Réserver avec mes dates » qui renvoie au module.
- La disponibilité affichée = champ `available` du véhicule (pas de contrôle des chevauchements de dates, le serveur ne publie pas les réservations).

- **Plus aucune agence (19/12/2026)** : la notion d'agence est retirée du site, de l'admin et des données affichées. Le lieu de retrait se fixe au téléphone. Champs techniques `pickupAgency`/`returnAgency` conservés dans les réservations (compatibilité), forcés à `a-definir` par le serveur (`server/security.mjs`) ; `locationLabel()` affiche toujours « Lieu à définir lors de l’appel », y compris pour les anciens dossiers. Mode de règlement non demandé : `maze_bank` (« Virement ») par défaut. Contacts affichés : `src/data/contacts.ts` (Billy BENETT, Directeur, 907-2410 ; Walker JOHNSON, Directeur adjoint, 907-7165).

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
- `src/components/FleetCatalog.tsx` : Catalogue filtrable (marque GTA, catégorie, collection, carburant, prix). Badge « Indisponible pour le moment » et bouton Réserver désactivé si `available` est faux.
- `src/components/BookingModal.tsx` : Formulaire client en 4 étapes (envoie un `BookingRequest`).
- `src/components/ManageBookingModal.tsx` : Recherche d'un dossier par référence + email, annulation.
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
- Prix neufs (format `$`) :
  - PDM : relevé sur `pdm-premium-deluxe-motorsport-…run.app` (API `GET /api/vehicles`), 78 véhicules trouvés. Le site PDM affichait un avertissement « prix en cours de vérification » au moment du relevé.
  - Classic Bikes : relevé sur `classicbikes.fr/catalogue.php`, 30 véhicules (les 29 absents de PDM + Sentinel Classique Large). Flash GT relevé au prix normal (210 989 $), pas au prix promo −5 %.
  - Résultat : les 107 véhicules ont au moins un prix neuf. Ces prix ne se mettent pas à jour tout seuls : il faut refaire un relevé.
- Pas encore fait : afficher « Prix sur demande » pour les véhicules sans tarif / jour (idée abandonnée à la demande de Kevin).
