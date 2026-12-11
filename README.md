# GeoAssist — Interventions techniques de proximité

Application web (React + Node/Express + MongoDB) pour localiser des interventions, les proposer aux techniciens proches (`$geoNear`) et suivre leur cycle de vie jusqu'à la clôture.

## Démarrage local

Prérequis : Node 18+, MongoDB local (ou Atlas).

```bash
# Backend
cd backend
cp .env.example .env        # adapter MONGODB_URI et JWT_SECRET
npm install
npm run seed                # jeu de données (efface la base !)
npm run dev                 # http://localhost:5000
npm test                    # tests unitaires (Jest)

# Frontend (autre terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxy /api -> :5000)
```

Comptes de démo (mot de passe `Password123!`) : `client1@geoassist.test`, `client2@geoassist.test`, `tech1@geoassist.test` (disponible, libre, Casablanca), `tech2@geoassist.test` (mission en cours), `tech3@geoassist.test` (mission affectée).

## Architecture

```
backend/src
  config/       env, connexion MongoDB
  models/       User, Sector (secteurs), Site, Intervention, pointSchema (GeoJSON)
  rules/        règles métier pures (éligibilité, transitions, notes) -> testées unitairement
  services/     logique applicative + agrégations MongoDB
  controllers/  un fichier par ressource, adaptateurs HTTP minces (appellent un service)
  routes/       contrat d'API + protection par rôle
  middlewares/  authenticate (JWT), requireRole, errorHandler centralisé
  utils/        ApiError, validation GeoJSON / rayon / chaînes
  scripts/seed.js
frontend/src
  context/AuthContext   session JWT
  components/Maps       React Leaflet (sélection manuelle, marqueurs, cercle de rayon)
  pages/client | technician | Login | InterventionDetail
```

Principes : SRP (routes → contrôleur → service → règles), erreurs via `ApiError` (400/401/403/404/409), identifiants d'auteur/propriétaire toujours déduits du JWT.

## Modèles de données

| Collection | Champs |
|---|---|
| `users` | name, email (unique, normalisé), password (bcrypt, `select:false`), role, available, location (Point), locationUpdatedAt, activeIntervention |
| `secteurs` | code (unique, majuscules), label, active |
| `sites` | name, address, client, sector, location (Point) — index 2dsphere |
| `interventions` | title, description, client, site, sector, technician, location (copie du site), status, createdAt, closedAt, history[], notes[] — index 2dsphere |

Statuts : `a_prendre_en_charge → affectee → en_cours → terminee`. Toute transition invalide renvoie 409.

## GeoJSON et index 2dsphere

Toutes les positions sont des `Point` `{ "type": "Point", "coordinates": [longitude, latitude] }`. `utils/geo.js` valide le type, le nombre de coordonnées (2) et les bornes (lng ±180, lat ±90). Côté Leaflet, qui utilise `[lat, lng]`, les conversions sont centralisées dans `frontend/src/api.js` (`toPoint` / `toLatLng`).

`interventionSchema.index({ location: '2dsphere' })` est obligatoire ; l'intervention embarque une **copie** de la position du site pour que `$geoNear` s'exécute directement sur la collection `interventions`. Un index 2dsphere est aussi posé sur `sites`. `server.js` et le seed appellent `syncIndexes()`.

## Les deux agrégations

**1. Proximité** (`interventionService.nearbyPipeline`) : `$geoNear` (première étape, `spherical`, `maxDistance = rayon × 1000`, `query: { status: 'a_prendre_en_charge' }` pour exclure affectées / en cours / terminées) → `$limit 5` → `$lookup` site et secteur → `$project` (id, title, siteName, sector, `distanceKm = round(distanceMeters / 1000, 2)`) → `$sort` distance. La prise en charge réutilise ce même pipeline (restreint à l'`_id`) pour revérifier le rayon côté serveur.

**2. Statistiques client** (`statsService.bySector`) : `$match` (client connecté + période sur `createdAt`) → `$group` par secteur (`total`, `completed` via `$cond`, `$avg` du délai `(closedAt − createdAt)/60000` uniquement pour les terminées ; `$avg` ignore les `null`, donc moyenne `null` = « non renseigné » s'il n'y a aucune clôture) → `$lookup` secteurs (sans filtre sur `active`, donc secteurs inactifs inclus) → `$project`. Exemple de la spec : clôtures à 30 et 90 min + une ouverte → total 3, moyenne 60.

## Concurrence

La prise en charge : (1) revérifie éligibilité, statut et rayon ; (2) réserve le technicien de façon atomique (`findOneAndUpdate` sur `activeIntervention: null`) ; (3) passe l'intervention à `affectee` avec `findOneAndUpdate({ status: 'a_prendre_en_charge', technician: null })` — une seule requête concurrente aboutit, l'autre reçoit 409 et la réservation du technicien est annulée. La clôture libère le technicien. Une indisponibilité n'interrompt pas une mission en cours.

## Documentation de l'API (Swagger / OpenAPI)

Une fois le backend lancé, la documentation interactive est disponible sur **http://localhost:5000/api/docs** (Swagger UI). Le contrat OpenAPI 3.0 est dans `backend/src/docs/openapi.yaml` (aussi servi en JSON sur `/api/openapi.json`).

Pour tester les routes protégées : `POST /auth/login` → copier le `token` → bouton **Authorize** → coller le token. Chaque route décrit ses paramètres, ses exemples de corps et tous ses codes de réponse (200/201, 400, 401, 403, 404, 409).

## Endpoints

| Méthode | Route | Accès |
|---|---|---|
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authentifié |
| GET | /api/secteurs?active=true | Client |
| GET / POST | /api/sites | Client |
| PATCH | /api/sites/:id | Client propriétaire (nom, adresse ; point/secteur figés après 1er signalement → 409) |
| GET | /api/interventions?status=&sector= | Authentifié (client : les siennes ; technicien : ses missions) |
| POST | /api/interventions | Client — `{ site, title, description }` → 201 |
| GET | /api/interventions/proches?rayon=km | Technicien disponible — max 5 résultats (id, title, siteName, sector, distanceKm + `location` pour le marqueur) |
| GET | /api/interventions/:id | Client auteur / technicien affecté |
| PATCH | /api/interventions/:id/prise-en-charge | Technicien — body `{ rayon }` |
| PATCH | /api/interventions/:id/statut | Technicien affecté — body `{ statut: "en_cours" \| "terminee" }` |
| POST | /api/interventions/:id/notes | Client auteur / technicien affecté — `{ text }` → 201 |
| PATCH | /api/techniciens/me/position | Technicien — `{ location: Point }` (horodatage posé par le serveur) |
| PATCH | /api/techniciens/me/disponibilite | Technicien — `{ available: boolean }` |
| GET | /api/statistiques/secteurs?from=&to= | Client |

## Tests

`backend/tests/interventionRules.test.js` (Jest) : prise en charge valide (statut, technicien, historique) ; technicien indisponible / occupé / sans position (test paramétré) ; clôture refusée tant que le statut est `affectee`. Les agrégations se vérifient en recette sur le jeu de données du seed (voir ci-dessous).

## Recette rapide avec le seed

Depuis `tech1` (Casablanca) : rayon 3 km → 1 résultat (~1,7 km) ; 10 km → 3 ; 30 km → 4 ; 50 km → 4 (Rabat ~84 km exclu). `tech2` (mission en cours) et `tech3` (mission affectée) sont occupés → 403. `client1` : secteur CASA, 2 terminées (30 et 90 min), moyenne 60 min.

## Dépendances externes

Backend : express (HTTP), mongoose (ODM, schémas, index), bcryptjs (hachage), jsonwebtoken (JWT), cors, dotenv, swagger-ui-express et js-yaml (documentation Swagger), jest (tests).
Frontend : react, react-router-dom (espaces Client / Technicien), leaflet + react-leaflet (cartes), vite (build). Tuiles OpenStreetMap.

## Livrables de gestion de projet (à produire de votre côté)

Jira (Epics / US01–US13 / Tasks / Sub-tasks, lien GitHub, ≥ 1 règle d'automatisation), maquette Figma, diagrammes UML (classes, cas d'utilisation), commits conventionnels (`feat:`, `fix:`, `test:`, `docs:`).

## Choix assumés

- **Recherche et marqueurs** : la projection renvoie id, titre, nom du site, secteur, distance et le point GeoJSON du site (pour afficher le marqueur et la distance sur la carte). Elle ne renvoie ni adresse, ni description, ni client avant la prise en charge.
- **Code 403 vs 409** : technicien indisponible, sans position ou déjà occupé → **403** (action non autorisée dans son état actuel). Transition de statut invalide ou demande déjà prise par un autre technicien → **409** (conflit d'état).
- **Seed** : 5 comptes (2 clients, 3 techniciens), 3 secteurs (un inactif), 6 sites, 11 interventions couvrant les 4 statuts (dont une `affectee` pour tech3).
- **DRY** : la recherche d'une intervention par id (404 si invalide/inexistante) est centralisée dans `findInterventionOrFail`.
- Secteur inactif : refusé (400) pour un nouveau site ou signalement ; les dossiers existants restent traitables et comptés.