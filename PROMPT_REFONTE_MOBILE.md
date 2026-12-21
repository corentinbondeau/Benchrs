# 📱 Prompt de Refonte : Benchrs → Application Mobile Nativeà(iOS/Android)

## 🎯 Objectif Principal

**Transformer Benchrs d'une Progressive Web App (PWA) Next.js en application mobile native (iOS + Android) avec tous les modules existants réorganisés et optimisés pour le mobile.**

**Contrainte majeure** : Zéro perte de fonctionnalités. Tous les modules et données existants doivent être migrés et améliorés.

---

## 📊 État Actuel du Projet

### Stack Technique Actuelle
- **Frontend** : Next.js 16 + React 19 + TypeScript + Tailwind CSS v4
- **Backend** : Supabase (PostgreSQL + RLS + Realtime + Auth + Storage)
- **IA** : Ollama (IA locale pour génération de contenu)
- **PDF** : @react-pdf/renderer pour fiches et rapports
- **Charts** : Recharts pour statistiques
- **Communication** : Web Push + Nodemailer (emails)
- **Tests** : Playwright (E2E)
- **Déploiement** : Vercel (serverless)

### Statistiques Codebase
- **533 fichiers** TypeScript/TSX
- **97 types** TypeScript définis
- **60+ endpoints API** (Next.js)
- **18 domaines fonctionnels** (composants)
- **50+ tables** PostgreSQL

### Domaines Fonctionnels Existants
1. **Calendrier & Événements** – Matchs, entraînements, événements spéciaux
2. **Statistiques de match** – Buts, passes, notations, temps de jeu, comparaisons
3. **Préparation d'avant-match** – Schémas tactiques, instructions, adversaire
4. **Communication temps réel** – Chat, notifications push, annonces
5. **Convocations & Présences** – Automatisation, réponses, historique
6. **Gestion d'effectif** – Profils, rôles, assignations
7. **Formations tactiques** – Schématique sur terrain, positionnement
8. **Coups de pied arrêtés** – Plans tactiques avec schémas SVG
9. **Entraînement** – Fiches générées par IA, exercices, drills
10. **Préparation physique** – VMA/VMI, suivi fitness, défis
11. **Galerie multimédia** – Photos/vidéos par albums
12. **Administration club** – Cotisations, trésorie, licences, certificats médicaux
13. **Covoiturage** – Coordination transport inter-matchs
14. **Rapports saison** – Synthèses statistiques, bilans IA
15. **Scores en direct** – Live tracking partageable par lien
16. **Classement & Championnats** – Standings, journées, intégration DOFA
17. **Page publique** – Vitrine club, demandes d'essai
18. **Notifications intelligentes** – Rappels, annonces auto par IA

### Base de Données
- **~50 tables PostgreSQL** avec RLS (Row-Level Security)
- **Relations complexes** (teams ↔ players ↔ events ↔ stats)
- **Données temps réel** (Supabase Realtime pour chat/notifications)
- **Fichiers volumineux** (photos, vidéos, PDFs via Supabase Storage)

---

## 🏗️ Architecture Cible : Application Mobile Native

### Framework Recommandé
**React Native + Expo** OU **Flutter + Firebase** (à évaluer selon priorités)

**Justification React Native + Expo** :
- Réutiliser la majorité du code TypeScript existant
- Stack backend inchangé (Supabase reste le même)
- Meilleure DX pour équipe familière avec React/TypeScript
- Expo simplifie distribution App Store/Play Store
- Accès natif au GPS, appareil photo, notifications push (EAS Build)

**Alternative Flutter** :
- Performance optimale mobile
- Compilation natively 
- Meilleur contrôle GPU/batterie
- Courbe d'apprentissage > 0 (migration TypeScript → Dart)

**Choix par défaut** : **React Native + Expo** (migration minimale)

---

## 🗂️ Réorganisation des Modules

### 1. **Core Layers** (Réutilisables)

#### 1.1 Backend API (Inchangé)
```
/backend
  /api
    /events          → Calendrier, matchs, entraînements
    /teams           → Gestion d'équipes
    /players         → Profils, effectif
    /stats           → Statistiques matchs
    /championships   → Standings, journées
    /convocations    → Automatisation convocations
    /chat            → Messages temps réel
    /notifications   → Push, emails, annonces
    /admin           → Licences, certificats, trésorie
    /files           → Upload/téléchargement
    /ai              → Génération contenu (Ollama)
  /lib
    /supabase        → Clients, authentification
    /auth            → RLS policies
    /webhooks        → Triggers, crons
    /utils           → Helpers, validations
```

#### 1.2 Shared Data Layer
```
/shared
  /types            → 97 interfaces TypeScript
  /api-client       → Axios/fetch client + interceptors
  /hooks            → useAuth, useTeam, useEvent, etc.
  /utils            → Formatters, validators
  /constants        → Enums, configurations
```

#### 1.3 Core Features (Business Logic)
```
/core
  /auth             → Login, signup, roles, permissions
  /calendar         → Event management, recurrence
  /attendance       → Convocations, réponses, présences
  /teams            → Team CRUD, member roles
  /stats            → Stats engine, rankings
  /notifications    → Push subscriptions, reminders
  /ai               → Content generation prompts
```

---

### 2. **UI Layers** (Réorganisées par Feature)

#### Structure par Domaine Métier
```
/mobile (React Native + Expo)
  /screens
    /auth              → Login, signup, onboarding
    /dashboard         → Hub principal, aperçu
    /calendar          → Liste événements, détails, création
    /match
      /prep             → Préparation d'avant-match
      /lineup           → Formation, composition
      /tactics          → Schémas tactiques, coups de pied
      /live             → Score en direct, tracking
      /stats            → Stats détaillées
      /report           → Rapport post-match
    /training
      /plan             → Calendrier entraînements
      /session          → Fiche séance, exercices
      /fitness          → VMA/VMI, défis
    /team
      /roster           → Effectif, profils
      /admin            → Gestion, invitations
      /settings         → Paramètres équipe
    /communication
      /chat             → Messages temps réel
      /announcements    → Annonces, newsletters
    /gallery           → Photos, vidéos par albums
    /admin             → Licences, certificats, trésorie
    /profile           → Profil joueur/parent/coach
    /settings          → Paramètres utilisateur
  
  /components         → Réutilisables (UI kit)
  /navigation         → Stacks, tabs, drawer
  /theme              → Couleurs, polices, styles
  /utils              → Formatters, validators, helpers
```

#### 2.1 Priorités UI/UX Mobile
1. **Thumbs & Touch** – Boutons suffisamment grands (min 44×44pt)
2. **Offline First** – Cache local, sync quand connecté
3. **Performance** – Listes virtualisées, lazy loading
4. **Notifications** – Badges, push locale/distante
5. **Accessibilité** – VoiceOver/TalkBack, contraste

#### 2.2 Navigation Principale
```
Bottom Tab Navigator:
  - 📅 Calendrier (Events)
  - 🏟️ Match (Préparation + Live + Stats)
  - 👥 Équipe (Roster + Admin)
  - 💬 Communication (Chat + Annonces)
  - ⚙️ Paramètres (Profile + Settings)

Stack Drawer (Secondary):
  - Galerie
  - Admin Club
  - Rapports
  - Paramètres avancés
```

---

## 🔄 Migration Stratégique

### Phase 1 : Préparation (1-2 semaines)
1. **Audit API Backend** – Identifier endpoints à exposer
2. **Définir API Contracts** – Schemas OpenAPI/GraphQL
3. **Setup React Native + Expo** – Boilerplate + navigation
4. **Abstraire Logique Métier** – Déplacer code métier en `/core`
5. **Créer Design System Mobile** – Composants réutilisables

### Phase 2 : MVP Mobile (4-6 semaines)
1. **Auth & Onboarding** – Login, signup, création équipe
2. **Calendrier & Événements** – Liste, détails, création
3. **Préparation Match** – Schémas, instructions, adversaire
4. **Composition (Lineup)** – Formations, positionnement
5. **Chat temps réel** – Messages, notifications
6. **Profil & Paramètres** – Données utilisateur

### Phase 3 : Statistiques & Analytics (3-4 semaines)
1. **Stats Match** – Buts, passes, notations
2. **Standings & Classements** – Classement équipes/joueurs
3. **Rapports Saison** – Synthèses, bilans
4. **Galerie Multimédia** – Photos/vidéos albums
5. **Graphiques Charts** – Recharts → React Native Charts

### Phase 4 : Fonctionnalités Avancées (3-4 semaines)
1. **Entraînements** – Fiches, exercices, IA
2. **Préparation Physique** – VMA/VMI, défis
3. **Score En Direct** – Live tracking
4. **Administration** – Licences, certificats, trésorie
5. **Covoiturage** – Transport coordination
6. **Notifications Intelligentes** – Rappels, annonces

### Phase 5 : Optimisation & Polish (2-3 semaines)
1. **Performance** – Profiling, optimisations
2. **Offline Support** – Sync local-first
3. **Accessibilité** – VoiceOver/TalkBack
4. **Tests E2E** – Detox/Appium
5. **App Store Distribution** – Build, review, submission

---

## 📦 Modules à Réorganiser (Ordre Priorité)

### Criticité 1 (MVP Essential)
- [ ] **Auth & Roles** – Login, permissions, RLS
- [ ] **Calendar & Events** – Toutes les opérations
- [ ] **Team Management** – Membres, invitations
- [ ] **Chat Real-Time** – Messages, notifications
- [ ] **Attendance & Convocations** – Présences, réponses

### Criticité 2 (Core Features)
- [ ] **Match Preparation** – Schémas tactiques, instructions
- [ ] **Lineup & Formations** – Compositions, positionnement
- [ ] **Match Stats** – Buts, passes, notations
- [ ] **Player Profiles** – Données, historiques

### Criticité 3 (Enhanced)
- [ ] **Training Sessions** – Fiches IA, exercices
- [ ] **Fitness Tracking** – VMA/VMI, défis
- [ ] **Gallery** – Photos/vidéos albums
- [ ] **Standings & Rankings** – Classements
- [ ] **Reports** – Synthèses saison

### Criticité 4 (Nice-to-Have)
- [ ] **Admin Features** – Licences, certificats, trésorie
- [ ] **Carpooling** – Transport coordination
- [ ] **Live Scoring** – Score en direct partageable
- [ ] **Public Website** – Vitrine club
- [ ] **Advanced Analytics** – Bilans détaillés

---

## 🗄️ Schéma de Base de Données (Inchangé)

### Tables Critiques (~50 tables)
```sql
-- Identité
users, profiles, clubs, teams, team_members

-- Événements
events, event_recurrence, attendance

-- Matchs & Stats
match_stats, match_prep, formations, formation_data

-- Tactique
coups_pied_arretes (set_pieces), instructions_schema

-- Communication
chat_messages, announcements, notifications, push_subscriptions

-- Administration
licences, medical_certificates, treasury, inventory

-- Galerie
albums, gallery_items

-- IA
ai_session, training_templates

-- Données temps réel
presence_live, match_live

-- Classements
championship_standings, championship_journees

-- Covoiturage
carpooling_trips, carpooling_seats
```

**Migration** : Zéro changement schema. Juste adapter queries côté mobile.

---

## 🔐 Authentification & Sécurité

### OAuth / Magic Link
- **Google / Apple Sign-In** – Priorité native
- **Magic Link** – Email + code (fallback)
- **JWT + Refresh Tokens** – Supabase native

### Permissions & RLS
- **RLS (Row-Level Security)** – Inchangé Supabase
- **Roles** : coach, player, parent, owner
- **Team-scoped** – Chaque utilisateur ne voit que son équipe(s)

### Offline & Security
- **Local Encryption** – Données sensibles chiffrées localement
- **Token Rotation** – Auto-refresh tokens avant expiration
- **Sync Secure** – HTTPS uniquement, API key app-restricted

---

## 🔔 Notifications & Push

### Strategy
- **Remote Push** – Firebase Cloud Messaging (FCM) / APNs
- **Local Notifications** – Reminders, alarms
- **In-App** – Badges, toast messages

### Triggers
1. Convocation match → Push + local reminder
2. Chat nouveau message → Push + badge
3. Annonce coach → Push + notification
4. Rappel départ → Local notification 1h avant
5. Résultats matchs → Push automatique

---

## 📊 Données & Offline-First

### Local Storage Strategy
```
Realm OU SQLite (via Expo):
  - Profil utilisateur & teams
  - Événements 30 derniers jours
  - Messages chat (derniers 100)
  - Présences & attendance
  - Compositions & stats
```

### Sync Logic
```
On App Boot:
  1. Load from local DB
  2. Check online status
  3. If online → fetch fresh from Supabase
  4. Merge local changes (optimistic updates)
  5. Upload pending mutations
  6. Refresh local DB
```

### Conflict Resolution
- **Last-Write-Wins** pour données simples
- **Operational Transform** pour content critique

---

## 🎨 Design System Mobile

### Typography
- **Display** – 32pt, weight 700 (titles)
- **Heading** – 20pt, weight 600 (section titles)
- **Body** – 16pt, weight 400 (content)
- **Caption** – 12pt, weight 400 (meta)
- **Badge** – 10pt, weight 500 (labels)

### Spacing (8pt baseline)
- xs: 4pt, sm: 8pt, md: 12pt, lg: 16pt, xl: 24pt, xxl: 32pt

### Colors (Team Customizable)
- Primary, Secondary, Accent
- Status: success, warning, error, info
- Grayscale: 50-900 (Tailwind-style)

### Éléments Clés
- Buttons: Primary (solid), Secondary (outline), Tertiary (text)
- Cards: Élevation, padding, borders radius 8-12pt
- Lists: Virtualized, dividers, swipe actions
- Modals: Bottom sheet (préféré) vs fullscreen

---

## 🧪 Testing Strategy

### Unit Tests
- Business logic, validators, formatters
- Coverage target: 80%+

### Integration Tests
- API client, auth flow, data sync
- Framework: Vitest (compatible React Native)

### E2E Tests (Mobile-Specific)
- Detox (iOS/Android native)
- Appium (alternative cross-platform)
- Key user journeys: Login → Match → Stats

### Device Testing
- Minimum target: iOS 14+, Android 8+
- Real devices + emulators for regression

---

## 📋 Dépendances Clés (React Native + Expo)

```json
{
  "dependencies": {
    "expo": "^52.0",
    "react-native": "^0.76",
    "@react-navigation/native": "^6.x",
    "@react-navigation/bottom-tabs": "^6.x",
    "@react-navigation/drawer": "^6.x",
    "react-native-supabase-js": "^2.x",
    "zustand": "^4.x",
    "react-native-charts": "^x.x",
    "react-native-pdf": "^x.x",
    "@react-native-camera-roll/camera-roll": "^7.x",
    "@expo/vector-icons": "latest",
    "expo-notifications": "^0.27.x",
    "expo-document-picker": "^x.x",
    "expo-image-picker": "^14.x",
    "date-fns": "^4.x",
    "@react-native-async-storage/async-storage": "^1.x",
    "react-native-mmkv": "^2.x"
  },
  "devDependencies": {
    "detox": "^20.x",
    "@testing-library/react-native": "^12.x",
    "vitest": "^0.34.x"
  }
}
```

---

## 🚀 Déploiement

### iOS
- **Certificate & Provisioning** – Apple Developer Account
- **EAS Build** (Expo) – Build cloud, sign, upload TestFlight
- **App Store Review** – 1-3 jours

### Android
- **Google Play** – Upload APK/AAB
- **Signing** – Play Console key management
- **Store Listing** – Screenshots, descriptions, translations

### CI/CD
```yaml
# GitHub Actions
- Trigger: Push vers main (production), develop (beta)
- Build: EAS CLI (iOS) + Gradle (Android)
- Tests: Detox E2E suite
- Deploy: TestFlight beta → App Store; Google Play beta → Production
```

---

## 📱 Progressive Rollout

### Beta Release (Week 1-2)
- TestFlight (iOS), Google Play Beta (Android)
- Invite 50-100 power users
- Collect crash reports, feedback

### Staged Rollout (Week 3-6)
- 25% → 50% → 75% → 100%
- Monitor crashes, ANR, battery drain
- Hotfix major issues

### Production (Week 7+)
- Full release
- Maintain feature parity with PWA
- Plan PWA deprecation (optional)

---

## 💾 Migration Données Existantes

### Zero Downtime
1. **Dual Support** – PWA + Mobile simultanement 1 mois
2. **Data Sync** – User data accessible from both
3. **User Education** – In-app prompts, notifications
4. **Deprecation** – PWA sunset après 2-3 mois

### Data Validation
```
Pre-migration checklist:
  ✓ 97 types TypeScript migré vers React Native
  ✓ Schema Supabase inchangé, RLS policies valides
  ✓ API endpoints exposent data au format mobile
  ✓ Offline sync handles all CRUD operations
  ✓ Push notifications work iOS + Android
  ✓ File uploads (photos, PDFs) work mobile
```

---

## 🎯 KPIs Post-Migration

### Engagement
- DAU (Daily Active Users) +20% (facilité mobile)
- Session duration +15% (better UX mobile)
- Feature adoption by role (coach/player/parent)

### Performance
- App startup <2s
- List scrolling 60fps
- API latency <500ms p95

### Adoption
- iOS: 10k+ downloads, 4.5+ star rating
- Android: 5k+ downloads, 4.3+ star rating
- PWA → App migration: 70%+ of DAU

### Stability
- Crash-free users: >98%
- ANR rate: <0.5%
- Offline data loss: 0%

---

## ⚠️ Risques & Mitigation

| Risque | Probabilité | Impact | Mitigation |
|--------|------------|--------|-----------|
| Offline sync conflicts | Medium | High | Operational Transform, test suite |
| Performance mobile | High | High | Profiling, lazy loading, virtualization |
| App Store rejection | Low | High | App review guidelines checklist, beta testing |
| Auth token expiry edge cases | Medium | Medium | Auto-refresh, robust error handling |
| Legacy PWA breakage | Low | High | Deprecation plan, parallel support 1 month |
| File upload over mobile network | Medium | Low | Compression, chunked upload, retry |

---

## 📚 Documentation Requise

1. **API Migration Guide** – PWA endpoints → Mobile-compatible
2. **React Native Setup** – Dev environment, build process
3. **Data Sync Architecture** – Offline-first implementation
4. **Component Library** – React Native UI kit
5. **Testing Guide** – Detox setup, test examples
6. **Deployment Checklist** – iOS + Android store submission
7. **User Communication** – Migration announcement, tutorials

---

## 🏁 Timeline Estimé

| Phase | Durée | Livrables |
|-------|-------|-----------|
| Phase 1 (Prep) | 1-2 sem | Boilerplate, design system, API contracts |
| Phase 2 (MVP) | 4-6 sem | Auth, Calendrier, Match prep, Chat |
| Phase 3 (Stats) | 3-4 sem | Stats, Standings, Rapports, Galerie |
| Phase 4 (Advanced) | 3-4 sem | Training, Fitness, Admin, Covoiturage |
| Phase 5 (Polish) | 2-3 sem | Performance, Offline, Tests, Distribution |
| **Total** | **13-19 semaines** | **~4 mois** |

---

## ✅ Checklist de Lancement

### Code
- [ ] 95%+ TypeScript coverage
- [ ] 80%+ unit test coverage
- [ ] Detox E2E for 10+ critical paths
- [ ] Zero console warnings/errors in production

### Product
- [ ] All 18 features ported to mobile
- [ ] Offline sync working for CRUD
- [ ] Push notifications 100% functional
- [ ] Design system complete (12+ components)

### DevOps
- [ ] CI/CD pipeline automated
- [ ] Staging environment mirroring production
- [ ] Monitoring (Sentry, LogRocket)
- [ ] Analytics (Amplitude, Mixpanel)

### Store
- [ ] App Store optimized listing (iOS)
- [ ] Google Play optimized listing (Android)
- [ ] Privacy policy + legal compliance
- [ ] Screenshots, marketing materials

### Beta
- [ ] 100+ beta testers signed up
- [ ] Crash reporting working
- [ ] Feedback loop established
- [ ] Hotfix process documented

---

## 📌 Prochaines Étapes

1. **Approuver architecture** (React Native + Expo vs alternatives)
2. **Allouer ressources** (1-2 devs senior mobile, 1 QA)
3. **Finaliser design system** (Figma mockups pour Phase 1)
4. **Setup repo structure** (Monorepo ou separate repos)
5. **Kickoff Phase 1** (Prep work)

---

**Document créé le** : 2026-12-15  
**Version** : 1.0  
**Statut** : À Révision
