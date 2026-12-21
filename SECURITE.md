# Audit de sécurité — B & W Location (18/12/2026)

Point par point, ce qui a été demandé, ce qui a été fait, et ce qui ne s'applique pas.
Légende : ✅ fait / corrigé · 🟢 était déjà correct · ➖ sans objet · 👉 action de ta part

| # | Demande | État | Détail |
|---|---|---|---|
| 1 | Vraie authentification | ✅ | Session admin signée HMAC-SHA256, cookie `HttpOnly` + `Secure` + `SameSite=Strict` + préfixe `__Host-`. Durée 8 h (7 jours avec « se souvenir de moi »). La déconnexion invalide **toutes** les sessions ouvertes (le secret de session change). |
| 2 | Cacher les clés API | 🟢 | Aucune clé dans le code ni dans le navigateur. Les seuls secrets (`DATABASE_URL`, `ADMIN_PASSWORD`) sont dans les variables Render. |
| 3 | Sécuriser la base de données | ✅ | Connexion Neon chiffrée **avec vérification du certificat** (avant : `rejectUnauthorized: false`, ce qui permettait une interception). Délais max sur les requêtes SQL (10 s). 👉 voir « Actions » pour un utilisateur Neon dédié. |
| 4 | Imposer HTTPS | ✅ | Redirection 308 HTTP → HTTPS + en-tête HSTS (1 an) + `upgrade-insecure-requests`. |
| 5 | Hacher les mots de passe | ✅ | Déjà en scrypt ; renforcé (coût ×2, N=2^15), calcul asynchrone (ne bloque plus le serveur), ancien hachage mis à niveau automatiquement à la connexion. Nouveau mot de passe : 12 caractères min. et 3 types (min/maj/chiffres/symboles). |
| 6 | Valider les formulaires côté serveur | ✅ | Liste blanche stricte : véhicules (types, bornes, longueurs, photos en `https://` uniquement, champs inconnus supprimés), réservations (dates réelles, retour après départ, lieu forcé à « à définir », email, téléphone), catégories/collections (50 max). Avant, un véhicule acceptait n'importe quel champ. |
| 7 | Protection XSS | ✅ | React échappe déjà tout le texte (aucun `innerHTML` dans le code). Ajouté : Content-Security-Policy stricte (scripts du site uniquement), liens d'images limités à `https://` (bloque `javascript:`), caractères de contrôle supprimés. |
| 8 | Enregistrer et surveiller les activités suspectes | ✅ | Journal `[SECURITY]` (JSON) dans les logs Render : échecs de connexion, blocages, jetons CSRF invalides, mauvaise origine, robots qui cherchent `.env`/`.git`/WordPress, requêtes trop grosses, suppressions admin. Alerte `suspicious_ip_alert` quand une IP cumule les signaux. Les 500 derniers événements : `GET /api/admin/security-events` (connecté en admin). |
| 9 | Verrouiller les routes admin | ✅ | Toutes les routes `/api/admin/*` exigent la session **et** un jeton CSRF pour les écritures. La déconnexion est maintenant elle aussi protégée. |
| 10 | Requêtes paramétrées | 🟢 | Les 2 requêtes SQL utilisaient déjà `$1, $2`. Aucune concaténation. |
| 11 | Vérifier les variables d'environnement | ✅ | Contrôle au démarrage : en production, le serveur **refuse de démarrer** si `DATABASE_URL` manque ou est mal formée, si `ADMIN_PASSWORD` fait moins de 12 caractères ou est un mot de passe par défaut, si `ADMIN_EMAIL` est invalide. Avertissement si `ADMIN_RESET=1` est resté actif. |
| 12 | Limite de requêtes | ✅ | Global : 300 requêtes API / 5 min / IP. Connexion : 5 essais / 15 min / IP **et** 20 essais / 15 min pour toutes les IP inconnues (contre les attaques réparties). Chaque essai est compté avant la vérification du mot de passe, donc des requêtes envoyées en parallèle ne passent pas. Les IP depuis lesquelles l'admin s'est connecté (30 jours) ne sont pas bloquées par la limite globale : personne ne peut empêcher l'admin de se connecter. L'IP du visiteur est lue dans `X-Forwarded-For` de droite à gauche en sautant Cloudflare et le proxy de Render ; `True-Client-IP` et `CF-Connecting-IP` sont ignorés car falsifiables. Réservations 20/h, recherches 30/15 min, écritures admin 120/5 min, changement de mot de passe 5/h. Les compteurs se vident automatiquement (plus de fuite mémoire). |
| 13 | Restreindre CORS | ✅ | Aucun en-tête CORS n'est envoyé (donc aucun autre site ne peut lire l'API), les requêtes `OPTIONS` sont refusées et chaque écriture doit venir de l'adresse du site (`Origin` vérifiée). Variable optionnelle `ALLOWED_ORIGINS` si tu ajoutes un nom de domaine. |
| 14 | En-têtes de sécurité | ✅ | CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, sur toutes les réponses (avant : seulement sur l'API, sans CSP ni HSTS). |
| 15 | Cookies de session sécurisés | ✅ | `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, préfixe `__Host-` (impossible à écraser depuis un sous-domaine). |
| 16 | Protection CSRF | ✅ | Double protection : vérification de l'origine sur toute écriture + jeton CSRF lié à la session (cookie `__Host-bw_csrf` renvoyé dans l'en-tête `X-CSRF-Token`), en plus de `SameSite=Strict` et du JSON obligatoire. |
| 17 | Lien de réinitialisation qui expire en 15 min | ➖ | **Il n'existe pas** de « mot de passe oublié » sur le site, donc aucun lien de réinitialisation. Le mot de passe admin se change via Render (`ADMIN_RESET`), ce qui est plus sûr qu'un lien par email. Je n'ai pas inventé la fonctionnalité. |
| 18 | Limiter type et taille des fichiers envoyés | ➖ / ✅ | **Il n'y a aucun envoi de fichier** : les photos sont des liens. Ce qui existe a été limité : corps de requête 100 Ko max (avant 1 Mo), `Content-Type: application/json` obligatoire, liens d'images `https://` uniquement, 10 photos max par véhicule. |
| 19 | Désactiver le mode debug en production | 🟢 / ✅ | Pas de mode debug dans ce projet. Les erreurs renvoient un message générique, le détail reste dans les logs. Ajouté : pas de fichiers `.map` dans le build (le code source n'est pas publié). |
| 20 | Mettre à jour les dépendances vulnérables | ✅ | `npm audit` : **0 vulnérabilité** avant et après. Mises à jour mineures appliquées (vite 8.4.4, lucide-react, plugin-react…). |
| 21 | Supprimer les paquets inutilisés | ✅ | Tous les paquets sont utilisés. `@types/canvas-confetti` déplacé en dépendance de développement. Fichiers morts supprimés : `src/App.css`, `src/assets/*` (hero.png, react.svg, vite.svg), `public/favicon.svg`, `public/icons.svg`. |
| 22 | Chercher les fichiers exposés | ✅ | Le serveur ne sert que le dossier `dist/`, refuse les fichiers cachés et les extensions inconnues ; correction d'une vérification de chemin imparfaite. ⚠️ **Le fichier `.gitignore` manque dans ton dépôt GitHub** (il n'a pas été envoyé) : sans lui, un futur envoi pourrait publier `server/data/` (mot de passe admin local, réservations) ou un `.env`. Il est dans la livraison. |
| 23 | Scanner l'historique git | ✅ | Dépôt public `kevin-dubreucq/Site-Location-Voiture---Immobilier`, 2 commits, scanné avec **gitleaks** + recherche manuelle (chaînes Neon, mots de passe, clés) : **aucun secret**. Seule la chaîne d'exemple `xxxxxxxx` de la doc apparaît. |
| 24 | Révoquer et remplacer les clés compromises | ➖ | Aucune clé n'a fuité dans le dépôt, donc rien à révoquer obligatoirement. 👉 Recommandé quand même (voir ci-dessous) si tu as déjà collé ta `DATABASE_URL` ailleurs (Discord, capture d'écran, chat). |
| 25 | Audit complet | ✅ | Ce document. Autres points corrigés : lecture de cookie qui pouvait planter le serveur, délais réseau contre les connexions lentes volontaires, IDs de réservation et de véhicule validés, login à temps de réponse constant. |

## Synchro Google Sheets (ajoutée le 18/12/2026)

- Le serveur n'accepte comme source qu'une adresse `https://docs.google.com/spreadsheets/...` publiée, ne suit les redirections que vers Google, coupe au bout de 15 s et refuse plus de 2 Mo ou 500 lignes.
- Chaque ligne passe par la même validation que l'admin (`validateCar`) : champs en liste blanche, photos `https://` uniquement. Les colonnes Plaque, Locataire actuel, Date de retour et Notes ne sont jamais publiées sur le site.
- Si la feuille est inaccessible, mal publiée ou ne contient aucun véhicule valide, le site garde le dernier catalogue valide. Les échecs apparaissent dans les logs (`sheet_sync_failed`) et dans l'admin.
- ⚠️ Une feuille « publiée sur le Web » est lisible par toute personne qui a le lien, y compris les colonnes que le site n'affiche pas. Depuis le 18/12/2026, les données privées (locataire actuel, date de retour, notes, prix neufs) sont dans un onglet séparé **non publié** (« Privé (ne pas publier) », vérifié : lien publié de cet onglet → 403). Seul l'onglet « Flotte Véhicules » est publié.

## Actions de ta part (je n'ai pas accès à tes comptes)

1. **Envoyer les fichiers sur GitHub** (voir le message de livraison). Render redéploie tout seul.
2. **Vérifier ton `ADMIN_PASSWORD` sur Render** : il doit faire au moins 12 caractères. Sinon le nouveau déploiement échoue (le site actuel reste en ligne, rien n'est cassé) : change-le, ajoute `ADMIN_RESET=1`, redéploie, puis supprime `ADMIN_RESET`.
3. **Après le déploiement**, reconnecte-toi à l'admin (les anciennes sessions sont invalidées par le changement de cookie).
4. **(Recommandé) Changer le mot de passe de la base Neon** : Neon → ton projet → *Roles* → `neondb_owner` → *Reset password*, puis colle la nouvelle chaîne dans `DATABASE_URL` sur Render. À faire absolument si la chaîne a déjà été partagée quelque part.
5. **(Recommandé) Double authentification** sur GitHub, Render et Neon : ce sont eux les vraies clés du site.
6. **Surveiller** : Render → ton service → *Logs*, recherche `[SECURITY]`. Un `suspicious_ip_alert` ou beaucoup de `login_failed` = quelqu'un essaie d'entrer.

## Limites honnêtes

- Les limites de requêtes sont en mémoire : elles repartent à zéro quand Render redémarre le service (veille gratuite). Suffisant pour ce site, pas pour une attaque massive (il faudrait Cloudflare devant).
- Il n'y a qu'un compte admin, sans double authentification. C'est le point le plus faible restant : un mot de passe long et unique compense.
- Le journal de sécurité en mémoire se vide au redémarrage ; les logs Render gardent l'historique quelques jours (offre gratuite).
- Les réservations contiennent des données de joueurs (pseudo, téléphone en jeu). Elles ne sont visibles qu'avec la référence + l'email, ou en admin.
