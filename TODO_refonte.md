# 📋 Benchrs v2.0 - Plan de Refonte Complet (20 semaines)

**Statut** : 🚀 EN COURS  
**Dernière mise à jour** : 2024-12-15  
**Semaines restantes** : 20 (Phases 1-5)

---

## 🎯 Objectif Global

Transformer Benchrs d'une PWA monolithique (Next.js) en plateforme unifiée mobile-first (React Native + Expo + Web) avec **70% de code partagé**, **3 platforms** (iOS, Android, Web), **offline-first**, et **déploiement automatisé**.

---

## 📊 Résumé par Phase

| Phase | Semaines | Domaine | Statut | Sortie |
|-------|----------|---------|--------|--------|
| **Phase 1** | 1-2 | Foundation & Monorepo | 🟢 EN COURS | Types + Stores + Data layer |
| **Phase 2** | 3-4 | Web MVP | ⏳ PENDING | React Native Web + IndexedDB |
| **Phase 3** | 5-8 | Mobile MVP | ⏳ PENDING | iOS + Android (7 screens) |
| **Phase 4** | 9-14 | Advanced Features | ⏳ PENDING | Stats, Training, Admin, Tactiques |
| **Phase 5** | 15-20 | Launch & Polish | ⏳ PENDING | App Store, Play Store, Sunset PWA |

---

## 🏗️ PHASE 1 : Foundation (Semaines 1-2)

**Objectif** : Créer l'infrastructure de base du monorepo, extraire les types, configurer les stores Zustand, initialiser la couche données.

### Semaine 1

#### Jour 1-2 : Monorepo & Structure
- [x] Créer structure `apps/` (mobile-rn, web-rn, web-next)
- [x] Créer structure `packages/` (@benchrs/core, @benchrs/data, @benchrs/ui, @benchrs/shared, @benchrs/backend, @benchrs/ai)
- [x] Setup Turbo (turbo.json, tsconfig.base.json)
- [x] Configure workspace npm

**Fichiers créés** :
- `turbo.json` ✅
- `tsconfig.base.json` ✅

#### Jour 3-4 : Types (97 interfaces)
- [x] Extraire types existants du repo
- [x] Structurer types par domaine :
  - [x] `auth.ts` (User, ClubAccount, TeamAccount, Permissions) ✅
  - [x] `team.ts` (Club, Team, ClubMember, TeamMember) ✅
  - [x] `events.ts` (Event, MatchStats, MatchAvailability, Formation) ✅
  - [x] `communication.ts` (ChatMessage, Notification) ✅
  - [x] `stats.ts` (PlayerStats, PersonalGoal, Injury) ✅
  - [x] `admin.ts` (Licence, MedicalCertificate, Financial) ✅
  - [x] `sync.ts` (SyncQueue, SyncMetadata) ✅
- [x] Créer types API + Input types ✅

**Package** : `@benchrs/shared` ✅
- `src/types/` (7 fichiers) ✅
- `src/utils/index.ts` (21 utilitaires) ✅
- `src/constants/index.ts` (40+ constantes) ✅

#### Jour 5 : Zustand Stores (8 stores)
- [x] Auth Store (login, logout, tokens, mode detection) ✅
- [x] Team Store (roster, events, lineup) ✅
- [x] Club Store (multi-équipes, members, club-wide) ✅
- [x] Event Store (matchs, training, stats, prep) ✅
- [x] Chat Store (messages, notifications, channels) ✅
- [x] Sync Store (queue, offline, conflict resolution) ✅
- [x] Admin Store (licences, certificates, financials) ✅
- [x] UI Store (theme, modals, toasts) ✅

**Package** : `@benchrs/core` ✅
- `src/store/` (8 stores Zustand) ✅

### Semaine 2

#### Jour 1-2 : Data Layer (Realm + IndexedDB)
- [x] Database Abstraction Interface (IDatabase) ✅
- [x] Realm Adapter placeholder
- [x] IndexedDB Adapter placeholder
- [x] Transaction support
- [x] Sync metadata tracking

**Package** : `@benchrs/data` ✅
- `src/db/index.ts` (Abstraction complète) ✅

#### Jour 3-4 : API Client Layer
- [x] APIClient class (Axios wrapper) ✅
- [x] Interceptors (auth, errors, retry)
- [x] Auto-retry with exponential backoff
- [x] Token refresh strategy
- [x] Offline detection

**Package** : `@benchrs/data` ✅
- `src/api/index.ts` (APIClient complet) ✅

#### Jour 5 : Cache Layer (React Query)
- [x] React Query setup ✅
- [x] Query keys factory ✅
- [x] Cache times (instant, short, medium, long) ✅
- [x] Invalidation utilities ✅
- [x] Custom hooks (useCustomQuery, useCustomMutation) ✅

**Package** : `@benchrs/data` ✅
- `src/cache/index.ts` ✅

#### Jour 6-7 : Packages Boilerplate
- [x] `@benchrs/shared` (types, utils, constants) ✅
- [x] `@benchrs/core` (stores, services) ✅
- [x] `@benchrs/data` (db, api, cache) ✅
- [x] `@benchrs/ui` (placeholder) ✅
- [x] `@benchrs/backend` (placeholder) ✅
- [x] `@benchrs/ai` (placeholder) ✅

**Livrables Phase 1** :
- ✅ Monorepo structure (Turbo + npm workspaces)
- ✅ 97 interfaces TypeScript (types)
- ✅ 8 Zustand stores (state management)
- ✅ Database abstraction layer
- ✅ API client + cache layer
- ✅ 50+ utilitaires + constantes

**Tests Phase 1** :
- [ ] TypeScript compilation (tsc --noEmit)
- [ ] Type checking across packages
- [ ] Store instantiation tests
- [ ] API client unit tests (mock axios)
- [ ] Cache key factory tests

---

## 🌐 PHASE 2 : Web MVP (Semaines 3-4)

**Objectif** : Créer une web app React Native Web fonctionnelle avec offline-first via IndexedDB.

### Semaine 3

#### Migration des Screens
- [ ] Lister les 20+ screens du repo actuel
- [ ] Transformer Next.js pages → React Native screens
- [ ] Setup React Native Web (Webpack config)
- [ ] Migrate Tailwind → React Native StyleSheet

**Screens prioritaires** :
- [ ] Auth (Login, SignUp, ForgotPassword)
- [ ] Home Dashboard (Club vs Team)
- [ ] Calendar (Events list)
- [ ] Match Detail
- [ ] Team Roster
- [ ] Chat
- [ ] Settings

#### Composants Réutilisables
- [ ] Créer package `@benchrs/ui` (50+ composants)
  - [ ] Primitives (Button, Card, Input, Text, View)
  - [ ] Layout (Header, TabBar, Drawer)
  - [ ] Domain (EventCard, PlayerRow, StatCard)

#### IndexedDB Adapter
- [ ] Implémenter `IndexedDBAdapter` (IDatabase)
- [ ] Schema migration
- [ ] Query builder
- [ ] Lazy loading + pagination

### Semaine 4

#### Offline-First Sync
- [ ] Queue local mutations (create, update, delete)
- [ ] Auto-sync when online
- [ ] Conflict resolution (last-write-wins)
- [ ] Optimistic updates UI

#### Web Deployment
- [ ] Vercel setup
- [ ] Environment variables
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] E2E tests (Playwright)

#### Tests Phase 2
- [ ] Component tests (React Testing Library)
- [ ] IndexedDB integration tests
- [ ] Offline scenarios
- [ ] Sync queue tests

**Livrables Phase 2** :
- Webapp React Native Web fonctionnelle
- IndexedDB offline sync
- 50+ UI components
- Vercel deployment
- E2E tests (10+ workflows)

---

## 📱 PHASE 3 : Mobile MVP (Semaines 5-8)

**Objectif** : React Native app iOS/Android avec Expo, Realm local DB, push notifications, 7 core screens.

### Semaine 5-6 : React Native + Expo

#### Setup
- [ ] Expo project initialization
- [ ] Native modules (Realm, notifications)
- [ ] iOS certificates + provisioning profiles
- [ ] Android keystore setup
- [ ] EAS Build + Submit config

#### 7 Core Screens
- [ ] Auth (Login, SignUp, Onboarding)
- [ ] Home Dashboard (tab-based nav)
- [ ] Calendar + Event Detail
- [ ] Match Prep + Lineup Editor
- [ ] Team Roster
- [ ] Chat
- [ ] Settings

#### Local DB (Realm)
- [ ] Realm adapter implementation
- [ ] Schema definitions (20+ objects)
- [ ] Migrations
- [ ] Lazy loading + performance

### Semaine 7-8 : Push Notifications & Build

#### Push Notifications
- [ ] FCM setup (Android)
- [ ] APNs setup (iOS)
- [ ] Push event listeners
- [ ] Notification handlers

#### Builds & Testing
- [ ] iOS build + TestFlight
- [ ] Android build + Play Store beta
- [ ] Detox E2E tests (10+ flows)
- [ ] Performance profiling
- [ ] Battery + memory monitoring

**Livrables Phase 3** :
- iOS app on TestFlight
- Android app on Play Store beta
- Realm offline-first DB
- Push notifications
- 7 core screens
- Detox E2E tests (10+)

---

## 🎯 PHASE 4 : Advanced Features (Semaines 9-14)

**Objectif** : Ajouter les fonctionnalités avancées (stats, training, tactiques, admin).

### Semaine 9-10 : Statistics & Reporting

#### Match Stats
- [ ] Player statistics capture
- [ ] Season aggregation
- [ ] Charts + analytics (Recharts)
- [ ] Export PDF reports

#### Training Module
- [ ] Training session creation
- [ ] Exercise library (AI-powered suggestions)
- [ ] Attendance tracking
- [ ] Performance monitoring

### Semaine 11-12 : Tactical Features

#### Match Prep
- [ ] Formation builder (canvas-based)
- [ ] Set pieces (corner, free-kick, throw-in)
- [ ] Opponent analysis
- [ ] Video annotation (optional)

#### Coaching Tools
- [ ] Player positioning
- [ ] Movement tracking
- [ ] Performance comparison

### Semaine 13-14 : Admin Features (Mode CLUB)

#### Licences & Certificates
- [ ] Licence tracking + expiry alerts
- [ ] Medical certificate management
- [ ] Automated reminders

#### Financial Management
- [ ] Invoice creation
- [ ] Payment tracking
- [ ] Expense management
- [ ] Financial reports

#### Advanced Admin
- [ ] Player transfer management
- [ ] Insurance certificates
- [ ] Carpool coordination

**Tests Phase 4** :
- [ ] Stats calculation tests
- [ ] Formation builder tests
- [ ] Admin permission tests
- [ ] Financial calculation tests

**Livrables Phase 4** :
- Complete stat module + charts
- Training + exercise library
- Tactical formation builder
- Admin dashboards
- 10+ additional screens

---

## 🚀 PHASE 5 : Launch & Polish (Semaines 15-20)

### Semaine 15-16 : Performance & Security

#### Performance Optimization
- [ ] Code splitting by route
- [ ] Image optimization (Cloudinary)
- [ ] Lazy loading
- [ ] Virtual scrolling (500+ items)
- [ ] Bundle analysis (target <5MB web, <10MB mobile)

#### Security Audit
- [ ] Gitleaks scanning
- [ ] Dependency audit (npm)
- [ ] API security review
- [ ] RLS policies verification
- [ ] Penetration testing (optional)

#### Lighthouse Score
- [ ] Target 90+ on web
- [ ] Mobile performance <2s
- [ ] SEO best practices

### Semaine 17-18 : App Store Submission

#### iOS
- [ ] App Store Connect setup
- [ ] Privacy policy + terms
- [ ] Screenshots + app preview video
- [ ] Submission + review
- [ ] TestFlight public link

#### Android
- [ ] Play Console setup
- [ ] Privacy policy + store listing
- [ ] Screenshots + feature graphics
- [ ] Submission + review
- [ ] Staged rollout (10% → 100%)

#### Web
- [ ] Final Vercel deployment
- [ ] Domain + DNS setup
- [ ] SSL certificates
- [ ] SEO optimization
- [ ] Analytics setup (Sentry, LogRocket)

### Semaine 19-20 : Documentation & Handover

#### Documentation
- [ ] API documentation (Swagger/OpenAPI)
- [ ] Component library (Storybook)
- [ ] Architecture guide
- [ ] Deployment guide
- [ ] User guide + video tutorials
- [ ] Developer onboarding

#### Sunset Old PWA
- [ ] Migrate user data
- [ ] Redirect old URLs
- [ ] Archive old code
- [ ] Notify users of new apps

#### Post-Launch
- [ ] Monitoring setup
- [ ] Support plan
- [ ] Feedback collection
- [ ] Future roadmap

**Livrables Phase 5** :
- ✅ App Store (iOS)
- ✅ Play Store (Android)
- ✅ Vercel (Web)
- ✅ Performance optimized (<2s startup)
- ✅ Security audit passed
- ✅ Documentation complete
- ✅ Old PWA sunset

---

## 📈 Success Metrics

| Métrique | Cible | Phase | Vérification |
|----------|-------|-------|--------------|
| **Code Sharing** | 70% | 1-5 | Measure shared code % |
| **Platforms** | 3 (iOS, Android, Web) | 3-5 | App Store + Play Store + Web |
| **Startup Time** | <800ms cold | 4-5 | Lighthouse, device testing |
| **Offline Support** | Full | 2-5 | Sync queue, Realm, IndexedDB |
| **API Endpoints** | 60+ ported | 1-5 | Endpoint count |
| **Test Coverage** | 70%+ | 1-5 | Jest + Detox coverage |
| **Lighthouse Score** | 90+ | 5 | Web performance |
| **Crash-free Users** | >98% | 5 | Sentry dashboard |
| **Build Size** | Web <5MB, Mobile <15MB | 4-5 | Bundle analysis |

---

## 🛠️ Tech Stack (Confirmé)

```
Frontend
├─ React Native + Expo       (Mobile)
├─ React Native Web          (Web same codebase)
├─ React Navigation          (Routing)
├─ Zustand + Immer          (State management)
├─ React Query              (Server state)
└─ TypeScript               (Type safety)

Backend
├─ Supabase (PostgreSQL)    (Database)
├─ Supabase Auth            (JWT auth)
├─ Supabase Realtime        (Real-time)
└─ Hono / Next.js API       (Backend API, optional)

Local Database
├─ Realm                    (Mobile iOS/Android)
├─ IndexedDB                (Web browser)
└─ Abstraction layer        (Unified interface)

Build & Deployment
├─ Turbo                    (Monorepo orchestration)
├─ EAS Build                (Expo managed builds)
├─ EAS Submit               (App Store + Play Store)
├─ Vercel                   (Web hosting)
└─ GitHub Actions           (CI/CD)

Testing
├─ Jest                     (Unit)
├─ Vitest                   (Fast unit)
├─ React Testing Library    (Components)
├─ Detox                    (Mobile E2E)
└─ Playwright               (Web E2E, optional)

Monitoring
├─ Sentry                   (Error tracking)
├─ LogRocket                (Session replay, optional)
└─ Google Analytics         (User analytics)
```

---

## 🚦 Dépendances Entre Phases

```
Phase 1 ✅
  ↓ (types, stores, data layer)
Phase 2 (web MVP)
  ↓ (UI components, navigation)
Phase 3 (mobile MVP)
  ↓ (7 core screens)
Phase 4 (advanced features)
  ↓ (all features)
Phase 5 (launch & polish)
```

**Pas de parallélisation possible** : Phase 2 et 3 dépendent de Phase 1 (types + stores).

---

## 🎓 Notes d'Implémentation

### Mode CLUB vs ÉQUIPE

**Navigation différente après login** :
```
Auth
 ├─ Mode CLUB → ClubDashboard
 │   ├─ Équipes (multi)
 │   ├─ Membres (club-wide)
 │   ├─ Licences
 │   ├─ Certificats
 │   └─ Facturation
 └─ Mode ÉQUIPE → TeamDashboard
     ├─ Calendrier
     ├─ Équipe (roster)
     ├─ Chat
     └─ Paramètres
```

**Data filtering via RLS** :
- Mode CLUB : `club_id` IN (user's clubs)
- Mode ÉQUIPE : `team_id` IN (user's teams)

### Offline-First Stratégie

```
User Action
 ├─ Online  → Direct API call + cache
 └─ Offline
     ├─ Read from local DB (Realm/IndexedDB)
     ├─ Optimistic write to local
     └─ Queue for sync when online
```

### Sync Queue Exemple

```json
{
  "id": "sync-123",
  "entity_type": "Event",
  "entity_id": "event-456",
  "operation": "create",
  "payload": { "title": "Match vs Lyon", ... },
  "status": "pending",
  "created_at": "2024-12-15T10:00:00Z"
}
// When online: POST /events + mark as "synced"
// If fails: retry up to 3 times, then mark "failed"
```

---

## 📅 Timeline Réaliste

```
Semaine 1 (Dec 15-21)      : Monorepo + Types + Stores ✅
Semaine 2 (Dec 22-28)      : Data layer + API + Cache ✅
Semaine 3 (Dec 29-Jan 4)   : Web MVP (screens, IndexedDB)
Semaine 4 (Jan 5-11)       : Web MVP (offline sync, deploy)
Semaine 5-6 (Jan 12-25)    : Mobile MVP (Expo, Realm, 7 screens)
Semaine 7-8 (Jan 26-Feb 8) : Mobile MVP (notifications, build)
Semaine 9-10 (Feb 9-22)    : Stats + Training
Semaine 11-12 (Feb 23-Mar 8): Tactiques + Formation
Semaine 13-14 (Mar 9-22)   : Admin features + Licences
Semaine 15-16 (Mar 23-Apr 5): Performance + Security
Semaine 17-18 (Apr 6-19)   : App Store + Play Store submission
Semaine 19-20 (Apr 20-May 3): Documentation + Launch
```

**Launch estimé** : **Mai 2024** (fin Phase 5)

---

## ✅ Checklist Quotidienne (Developer)

```
[ ] Pull latest main branch
[ ] Review phase tasks (see above)
[ ] Code review: type safety, naming, tests
[ ] Run: npm run typecheck
[ ] Run: npm run test (unit + integration)
[ ] Commit: descriptive message + phase reference
[ ] Push to branch
[ ] Create PR with checklist
[ ] Await approval
[ ] Merge to main
```

---

## 🆘 Blockers & Mitigation

| Risque | Impact | Mitigation |
|--------|--------|-----------|
| **Realm licensing** | High | Test on dev; consider open-source alternatives |
| **iOS code signing** | High | Setup certificates early; use EAS (managed) |
| **Sync conflicts** | Medium | Implement CRDT or last-write-wins early |
| **Bundle size** | Medium | Monitor from Phase 2; lazy-load features |
| **API changes** | Low | Mock API in Phase 1; versioning strategy |
| **Performance** | Medium | Profile from Phase 3; virtualization in Phase 4 |

---

## 📞 Communication Plan

- **Daily standup** : 10min (blockers, progress)
- **Weekly review** : 1h (demos, blockers, adjustments)
- **Bi-weekly client sync** : 1h (demos, decisions)
- **End of phase demo** : Full product walkthrough

---

## 📚 Ressources Utiles

- React Native docs: https://reactnative.dev
- Expo docs: https://docs.expo.dev
- Zustand docs: https://github.com/pmndrs/zustand
- Realm docs: https://www.mongodb.com/docs/realm/
- Supabase docs: https://supabase.com/docs
- React Query docs: https://tanstack.com/query
- Turbo docs: https://turbo.build/repo/docs

---

## 🎉 Prochaines Étapes

1. ✅ **Phase 1 complètement** (types, stores, data layer)
2. ⏳ **Semaine 3** : Lancer Phase 2 (web MVP)
3. ⏳ **Semaine 5** : Lancer Phase 3 (mobile MVP)
4. ⏳ **Semaine 9** : Lancer Phase 4 (advanced features)
5. ⏳ **Semaine 15** : Lancer Phase 5 (launch & polish)

**La refonte débute maintenant ! 🚀**

---

**Version** : 1.0  
**Auteur** : ADIA  
**Date** : 2024-12-15  
**Statut** : 🔄 EN COURS (Phase 1)
