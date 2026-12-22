# Benchrs

> La plateforme tout-en-un de gestion d'equipe de football amateur.

Benchrs est une **Progressive Web App** (PWA) qui centralise la gestion complete d'un club de football amateur : calendrier, statistiques, communication, administration, et bien plus.

## Fonctionnalites principales

- **Calendrier** — Matchs, entrainements, evenements avec export ICS
- **Statistiques** — Buts, passes, notations, temps de jeu, comparaison de joueurs
- **Communication** — Chat temps reel, notifications push, annonces automatisees par IA
- **Gestion d'equipe** — Effectif, convocations, presences, covoiturage
- **Preparation physique** — Suivi VMA/VMI, fiches d'entrainement generees par IA, defis hebdomadaires
- **Administration** — Cotisations, tresorerie, licences, certificats medicaux, inventaire materiel
- **Club** — Gestion multi-equipes, comite, terrains, club house, transferts inter-equipes
- **Score live** — Suivi de match en temps reel partageable par lien
- **Galerie** — Photos et videos organisees par albums
- **IA** — Generation de fiches d'entrainement, bilans de saison, newsletters, voeux personnalises (Ollama, IA locale)
- **Page publique** — Vitrine du club avec formulaire de demande d'essai

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Frontend | [Next.js 16](https://nextjs.org/) (App Router, React 19, TypeScript) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| Backend / BDD | [Supabase](https://supabase.com/) (PostgreSQL + RLS + Realtime + Auth + Storage) |
| IA | [Ollama](https://ollama.ai/) (IA locale, generation de contenu) |
| PDF | [@react-pdf/renderer](https://react-pdf.org/) |
| Charts | [Recharts](https://recharts.org/) |
| Notifications | Web Push + [nodemailer](https://nodemailer.com/) |
| Tests | [Playwright](https://playwright.dev/) (E2E) |
| CI/CD | [GitHub Actions](https://github.com/features/actions) |
| Deploiement | [Vercel](https://vercel.com/) |

## Demarrage rapide

### Prerequis

- Node.js >= 20.9.0
- npm
- Compte [Supabase](https://supabase.com/) (projet cree)

### Installation

```bash
# Cloner le repo
git clone git@github.com:corentinbondeau/Benchrs.git
cd Benchrs

# Installer les dependances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local
# Renseigner les cles Supabase, NextAuth, Ollama, etc.

# Lancer en dev
npm run dev
```

L'application sera accessible sur [http://localhost:3000](http://localhost:3000).

### Variables d'environnement

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cle anonyme Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Cle service role Supabase (serveur uniquement) |
| `NEXTAUTH_SECRET` | Secret NextAuth.js |
| `NEXTAUTH_URL` | URL de l'application |
| `OLLAMA_URL` | URL du serveur Ollama (défaut : `http://localhost:11434`) |
| `AI_MODEL` | Modèle Ollama à utiliser (défaut : `llama3.1:8b`) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Cles VAPID pour Web Push |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Configuration SMTP pour l'envoi d'emails |
| `CRON_SECRET` | Secret pour les endpoints cron Vercel |

## Scripts

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de developpement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production |
| `npm run lint` | Linting ESLint |
| `npx tsc --noEmit` | Verification des types TypeScript |
| `npx playwright test` | Lancer les tests E2E |

## Contribution

### Workflow Git

1. Creer une branche depuis `main` : `git checkout -b feature/ma-feature`
2. Developper et committer avec des messages conventionnels
3. Pousser et ouvrir une Pull Request
4. CI (typecheck + lint + E2E) doit etre au vert
5. Review et merge

### Conventions de commit

Le projet utilise les [Conventional Commits](https://www.conventionalcommits.org/) :

```
feat(scope): description       # Nouvelle fonctionnalite
fix(scope): description        # Correction de bug
design(scope): description     # Changements UI/UX
docs: description              # Documentation
refactor(scope): description   # Refactoring sans changement fonctionnel
test: description              # Ajout/modification de tests
chore: description             # Maintenance, dependances
```

### Conventions de code

- **TypeScript strict** — `strict: true` dans tsconfig, pas de `any`
- **Tailwind CSS v4** — Classes utilitaires, pas de CSS custom
- **shadcn/ui** — Utiliser les composants existants (`src/components/ui/`)
- **Pages "use client"** — Les pages dashboard sont client-side
- **Migrations SQL** — Via `supabase/migrations/` avec RLS policies
- **Tests** — `npx playwright test` pour les E2E

### Checklist PR

- [ ] TypeScript compile sans erreur (`npx tsc --noEmit`)
- [ ] ESLint passe (`npm run lint`)
- [ ] Tests E2E passent (`npx playwright test`)
- [ ] Migration SQL incluse si modification de schema
- [ ] Types TypeScript mis a jour si nouvelle table/colonne
- [ ] RLS policies ajoutees si nouvelle table

## CI/CD

### Branches

| Branche | Workflow | Deployment |
|---------|----------|-----------|
| `main` | Tests + Build (PR + push) | — |
| `staging` | Tests + Build + Deploy | 🟢 Staging (auto-deploy) |
| `production` | — (aucun trigger auto) | 🔴 Production (MANUEL uniquement) |

### Workflows

| Workflow | Trigger | Actions |
|----------|---------|---------|
| **CI** | PR + push (main, staging) | Lint, Typecheck, Build, E2E |
| **Deploy Staging** | Push sur `staging` | Tests + Deploy Vercel staging |
| **Deploy Production** | 🔴 **MANUEL** (`workflow_dispatch`) | Tests + Deploy Vercel prod + Verify |
| **Worker Image** | Push ai-service ou manual | Build + Push image ARM64 Docker |
| **Branch Cleanup** | Daily @ 2am UTC | Supprimer branches mergées |
| **Release** | Tags `v*` | Créer GitHub release |

### Configuration requise

Voir [.github/SECRETS.md](.github/SECRETS.md) pour la liste des secrets GitHub à configurer:
- Supabase (URL + keys)
- Vercel (token + IDs)
- Ollama (optionnel)

### Déploiement en Production

⚠️ **Le déploiement en production est MANUEL UNIQUEMENT.**

**Procedure:**
1. Aller à **Actions → Deploy to Production**
2. Cliquer sur **Run workflow**
3. Sélectionner **"Oui, déployer en prod"** (confirmation requise)
4. Les quality checks passent → déploiement lancé
5. Vérification health check automatique

### Statut CI

[![CI](https://github.com/corentinbondeau/Benchrs/actions/workflows/ci.yml/badge.svg)](https://github.com/corentinbondeau/Benchrs/actions/workflows/ci.yml)
[![Deploy Staging](https://github.com/corentinbondeau/Benchrs/actions/workflows/deploy-staging.yml/badge.svg)](https://github.com/corentinbondeau/Benchrs/actions/workflows/deploy-staging.yml)
[![Deploy Production](https://github.com/corentinbondeau/Benchrs/actions/workflows/deploy-production.yml/badge.svg)](https://github.com/corentinbondeau/Benchrs/actions/workflows/deploy-production.yml)

## Securite

### Signalement de vulnérabilités

Si vous découvrez une vulnérabilité de sécurité, merci de nous la signaler de manière responsable à :
- **Email** : security@benchrs.fr

Nous nous engageons à :
- Accuser réception dans les 48h
- Traiter le rapport de manière confidentielle
- Ne pas engager de poursuites contre les chercheurs agissant de bonne foi

### Mesures de sécurité

- Authentification via Supabase Auth (PKCE)
- Row Level Security (RLS) sur toutes les tables sensibles
- Clés API publishable/secret (legacy désactivées)
- Buckets de stockage privés avec URLs signées
- Headers de sécurité (HSTS, CSP, COOP/CORP, X-Frame-Options)
- Rate-limiting sur les routes sensibles
- Journalisation RGPD et audit
- Conformité RGPD (export/suppression/consentements)

## Licence

Ce projet est prive. Tous droits reserves.
