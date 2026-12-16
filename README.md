# 📚 Bibliothèque — Gestion de prêts de livres

Application web full-stack en **TypeScript** permettant de gérer le catalogue d'une bibliothèque, ses membres et les emprunts de livres.

Projet réalisé dans le cadre du cours de TypeScript (Sup de Vinci — M1).

---

## 🎯 Objectif

Mettre en pratique TypeScript côté front **et** côté back, avec des **types partagés** entre les deux, afin de garantir que les données échangées par l'API sont cohérentes de bout en bout.

## ✨ Fonctionnalités

### Livres
- Lister, rechercher (titre, auteur, genre) et filtrer les livres
- Ajouter, modifier et supprimer un livre
- Voir la disponibilité d'un livre (disponible / emprunté)

### Membres
- Lister les membres
- Ajouter, modifier et supprimer un membre
- Consulter l'historique des emprunts d'un membre

### Emprunts
- Emprunter un livre avec une date de retour prévue
- Rendre un livre
- Lister les emprunts en cours et les emprunts **en retard**

### Règles métier
- Un livre déjà emprunté ne peut pas être emprunté à nouveau.
- Un membre ne peut pas avoir plus de **3 emprunts** en cours.
- Un membre qui a un emprunt en retard ne peut plus emprunter.
- La durée d'un emprunt est de **14 jours** par défaut.
- Un livre ou un membre avec un emprunt en cours ne peut pas être supprimé.

## 🧩 Modèle de données

```ts
type Genre = 'roman' | 'bd' | 'science' | 'histoire' | 'jeunesse' | 'autre';

interface Book {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  publishedYear: number;
  isbn?: string;
}

interface Member {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
}

type LoanStatus = 'en_cours' | 'rendu' | 'en_retard';

interface Loan {
  id: string;
  bookId: string;
  memberId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt?: string;
  status: LoanStatus;
}
```

Ces types sont définis dans `packages/shared` et importés à la fois par le front et par l'API.

## 🔌 API REST

Toutes les routes sont préfixées par `/api`.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/books` | Liste des livres (filtres : `?search=`, `?genre=`, `?available=`) |
| `GET` | `/books/:id` | Détail d'un livre |
| `POST` | `/books` | Ajouter un livre |
| `PATCH` | `/books/:id` | Modifier un livre |
| `DELETE` | `/books/:id` | Supprimer un livre |
| `GET` | `/members` | Liste des membres |
| `GET` | `/members/:id` | Détail d'un membre et de ses emprunts |
| `POST` | `/members` | Ajouter un membre |
| `PATCH` | `/members/:id` | Modifier un membre |
| `DELETE` | `/members/:id` | Supprimer un membre |
| `GET` | `/loans` | Liste des emprunts (filtre : `?status=`) |
| `POST` | `/loans` | Emprunter un livre (`{ bookId, memberId }`) |
| `PATCH` | `/loans/:id/return` | Rendre un livre |
| `GET` | `/health` | Vérifier que l'API fonctionne |

## 🛠️ Stack technique

| Partie | Technologies |
|---|---|
| Front | React 19, Vite, TypeScript, Tailwind CSS 4 |
| Back | NestJS 11, TypeScript |
| Base de données | PostgreSQL 17, Prisma 7 (ORM) |
| Types partagés | Package `@projet/shared` |
| Monorepo | npm workspaces |
| Tests | Jest, Supertest (API) |

## 📁 Structure

```
projet-ts/
  apps/
    web/          — front React + Vite (@projet/web)
    api/          — back NestJS (@projet/api)
  packages/
    shared/       — types TypeScript communs (@projet/shared)
  package.json    — racine du monorepo
```

## 🚀 Installation et lancement

Prérequis : **Node.js 20+**, **npm** et **Docker Desktop** (pour la base PostgreSQL).

```bash
# Installer toutes les dépendances
npm install

# Créer le fichier d'environnement de l'API
cp apps/api/.env.example apps/api/.env

# Démarrer la base PostgreSQL
docker compose up -d db

# Appliquer les migrations et générer le client Prisma
npm run prisma:migrate -w @projet/api
npm run prisma:generate -w @projet/api

# Lancer le front et l'API en même temps
npm run dev
```

- Front : http://localhost:5173
- API : http://localhost:3000/api

En développement, le front redirige automatiquement les appels `/api` vers l'API (proxy Vite).

### Autres commandes

```bash
npm run dev:api                  # API seule
npm run dev:web                  # Front seul
npm run build                    # Compiler l'API et le front
npm test -w @projet/api          # Tests unitaires de l'API
npm run test:e2e -w @projet/api  # Tests end-to-end de l'API (base démarrée)
```

## 🗄️ Base de données (Prisma)

- Schéma : `apps/api/prisma/schema.prisma` (modèles `Book`, `Member`, `Loan`)
- Migrations : `apps/api/prisma/migrations/`
- Client généré : `apps/api/src/generated/prisma/` (non versionné)
- Accès dans NestJS : injecter `PrismaService` (module global `PrismaModule`)

```bash
npm run prisma:migrate -w @projet/api -- --name <nom>  # Créer une migration après modification du schéma
npm run prisma:generate -w @projet/api                 # Régénérer le client Prisma
npm run prisma:studio -w @projet/api                   # Interface web pour voir les données
```

Le statut d'un emprunt (`en_cours`, `rendu`, `en_retard`) n'est pas stocké en base : il est calculé à partir de `returnedAt` et `dueDate`.

## 🐳 Docker

Prérequis : **Docker Desktop** lancé.

```bash
docker compose up -d --build   # Construire et démarrer
docker compose logs -f         # Voir les logs
docker compose down            # Arrêter
docker compose down -v         # Arrêter et supprimer les données de la base
```

- Front : http://localhost:8080
- API : http://localhost:3000/api
- Adminer : http://localhost:8081 (système **PostgreSQL**, serveur `db`, utilisateur `biblio`, mot de passe `biblio`, base `bibliotheque`)

| Service | Image | Rôle |
|---|---|---|
| `db` | PostgreSQL 17 | Base de données (données conservées dans le volume `db-data`) |
| `api` | Node 22 (build multi-étapes) | Applique les migrations Prisma puis lance l'API NestJS |
| `adminer` | Adminer | Interface web pour consulter et modifier la base |
| `web` | nginx | Sert le front compilé et redirige `/api` vers le service `api` |

Fichiers : `docker-compose.yml`, `apps/api/Dockerfile`, `apps/web/Dockerfile`, `apps/web/nginx.conf`, `.dockerignore`.

## 👤 Auteur

Emma Vaysse — M1, Sup de Vinci
