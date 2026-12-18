# B & W — Fiche de Suivi & Architecture (Handoff Claude Code)

> **Objectif :** Permettre à Claude Code de comprendre l'ensemble du projet sans lire tous les fichiers.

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
  - **Protégées (cookie requis, + `X-CSRF-Token` en écriture) :** `POST /api/admin/logout`, `GET /api/admin/security-events`, `GET/PATCH/DELETE /api/admin/bookings`, `POST/PUT/DELETE /api/admin/cars`, `POST /api/admin/cars/reset`, `PUT /api/admin/categories`, `PUT /api/admin/collections`
- **Réservations (serveur = source de vérité) :** le client envoie un `BookingRequest` (`carId`, dates, options, conducteur, paiement). Le serveur génère l'ID (`BW-AAAA-XXXXXX`, 6 caractères aléatoires), relit le véhicule dans `db.json` (refus si indisponible), recalcule `days` et `totalEstimatedPrice` (grille identique à `BookingModal.tsx`, à garder synchronisée) et force `status: en_attente`.
- **Accès client à un dossier :** référence **+ email du conducteur** obligatoires. Le navigateur garde `{id, email}` dans `localStorage` (`bw_my_bookings_v2`) pour retrouver ses dossiers. Annulation client possible seulement si `en_attente` ou `confirmée`.
- **Validation admin :** statut de dossier limité aux 5 valeurs du type `Booking['status']`, véhicule = nom + prix requis, ID véhicule généré/dédoublonné côté serveur.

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
- `src/components/FleetCatalog.tsx` : Catalogue filtrable (marque GTA, catégorie, collection, carburant, prix).
- `src/components/BookingModal.tsx` : Formulaire client en 4 étapes (envoie un `BookingRequest`).
- `src/components/ManageBookingModal.tsx` : Recherche d'un dossier par référence + email, annulation.
- `src/components/AdminLoginModal.tsx` : Connexion admin via `/api/admin/login`.
- `src/components/AdminDashboard.tsx` : 3 onglets (`Gestion du Parc`, `Dossiers Réservations`, `Catégories & Collections`).
- `src/components/AddCarModal.tsx` : Ajout & édition complète d'un véhicule + sélection/création de collection.

## 5. Stockage & Hébergement (ajouté le 18/12/2026)
- `server/storage.mjs` : couche de stockage clé/valeur (`db`, `admin`). **Sans `DATABASE_URL`** → fichiers `server/data/<clé>.json` (mode local). **Avec `DATABASE_URL`** → PostgreSQL (table `bw_store(key, value jsonb)`, créée automatiquement), via la dépendance `pg`.
- `server/index.mjs` charge `db` et `admin` en mémoire au démarrage ; `loadDb()` renvoie une copie, `saveDb()` met le cache à jour tout de suite puis écrit dans la base via une file d'écritures ordonnée (`persist`). Les handlers font `await saveDb(db)`.
- Production (`NODE_ENV=production` ou variable `RENDER`) : écoute sur `0.0.0.0`, cookie admin `Secure`, IP client lue dans `true-client-ip` / `x-forwarded-for`, sert le build Vite (`dist/`, fallback SPA sur `index.html`), refuse de démarrer sans `ADMIN_PASSWORD` si aucun admin n'existe. `ADMIN_RESET=1` réécrit l'admin depuis `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- `GET /api/health` pour le health check. `npm start` lance le serveur. `npm run db:import [-- --force]` copie `server/data/db.json` vers la base de `DATABASE_URL`.
- **Catalogue Google Sheets (`server/sheetSync.mjs`)** : si `GOOGLE_SHEET_CSV_URL` est définie (lien « Publier sur le Web », `pubhtml` converti en `output=csv`), le serveur relit la feuille au démarrage puis toutes les `SHEET_SYNC_MINUTES` (défaut 5) et remplace `db.cars` + `db.categories` (collections fusionnées). Colonnes lues par nom d'en-tête : Numéro de véhicule, Nom du véhicule, Moteur/Freins/Transmission/Suspension (Origine=1, Niveau N=N, Max / Compétition=5), Turbo, Catégorie, Statut (« Disponible » = réservable), Tarif / Jour (obligatoire), Tarif / Semaine et / Mois (affichés en équipements) ; Prix barré (→ originalPrice si > tarif jour), Caution, Kilométrage inclus ; Marque, Modèle complet, Collection, Tag, Description (→ highlightText), Carburant, Places, Portes, Bagages, Photo (https, sinon image générique), Équipements (séparés par , ou ;). Jamais publiées : Plaque, Locataire actuel, Date de retour, Notes. ID = `v-<numéro>` sinon `v-<nom>[-<plaque>]`. Échec réseau / réponse non CSV / redirection hors Google / zéro véhicule valide → catalogue précédent conservé. En mode feuille, les écritures admin sur véhicules et catégories renvoient 409. `GET/POST /api/admin/sheet-sync` = état / relecture immédiate (bouton dans l'admin). Le catalogue public renvoie `managedBySheet`.
- Déploiement : Render (service web gratuit, `render.yaml`) + Neon (PostgreSQL gratuit). Guide utilisateur : `DEPLOIEMENT.md`. `server/data/` est dans `.gitignore`.
