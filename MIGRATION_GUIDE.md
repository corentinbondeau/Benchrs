# 🔧 Guide Technique de Migration : PWA → Mobile Native

## Partie 1 : Structure Codebase Réorganisée

### Monorepo Structure (Recommandé)

```
benchrs-platform/
├── apps/
│   ├── mobile-rn/           ← NEW: React Native + Expo
│   │   ├── src/
│   │   │   ├── screens/     ← Pages principales
│   │   │   ├── components/  ← UI composables
│   │   │   ├── navigation/  ← React Navigation
│   │   │   ├── theme/       ← Design system mobile
│   │   │   └── utils/       ← Helpers mobiles
│   │   ├── app.json
│   │   ├── eas.json         ← Expo build config
│   │   └── package.json
│   │
│   └── web-next/ (optional) ← Keep PWA or sunset
│       └── [existing structure]
│
├── packages/
│   ├── shared/              ← NEW: Code réutilisable
│   │   ├── types/           ← 97 interfaces TS
│   │   ├── api-client/      ← Supabase client
│   │   ├── hooks/           ← useAuth, useTeam, etc.
│   │   ├── utils/           ← Formatters, validators
│   │   ├── constants/       ← Enums, configs
│   │   └── package.json
│   │
│   └── backend/             ← EXISTING: API + DB
│       ├── supabase/        ← Migrations, schema
│       ├── api/             ← 60+ endpoints
│       ├── lib/             ← Business logic
│       └── package.json
│
├── docs/
│   ├── PROMPT_REFONTE_MOBILE.md     ← You are here
│   ├── MIGRATION_GUIDE.md           ← This file
│   ├── API_CONTRACTS.md             ← OpenAPI specs
│   └── DEPLOYMENT.md                ← Store submission
│
├── turbo.json               ← Turborepo config
├── package.json             ← Root monorepo
└── .github/workflows/       ← CI/CD for all apps
```

---

## Partie 2 : Répartition des Fichiers Existants

### Source : `/src` PWA → Destination Mobile

#### 2.1 Types & Constants (→ packages/shared)

| Source | Destination | Notes |
|--------|-------------|-------|
| `src/types/index.ts` (97 interfaces) | `packages/shared/types/` | Zéro changement, juste réorganiser par domaine |
| Enums sportifs | `packages/shared/constants/sports.ts` | Positions, formations, statuts |
| Configurations | `packages/shared/constants/config.ts` | VAPID keys, API endpoints |
| Formats dates | `packages/shared/utils/date.ts` | date-fns wrappers |

**Exemple réorganisation** :
```typescript
// AVANT: src/types/index.ts (1 fichier 1000+ lignes)
export type UserRole = "coach" | "player" | "parent";
export interface Event { ... }
export interface MatchStat { ... }

// APRÈS: packages/shared/types/
packages/shared/types/
  ├── auth.ts       (UserRole, Profile, permissions)
  ├── events.ts     (Event, EventStatus, EventType)
  ├── match.ts      (MatchStat, MatchResult, Formation)
  ├── team.ts       (Team, TeamMember, Club)
  ├── communication.ts (ChatMessage, Announcement)
  ├── admin.ts      (Licence, Certificate, Treasury)
  └── index.ts      (re-exports)
```

#### 2.2 API & Hooks (→ packages/shared)

| Source | Destination | Notes |
|--------|-------------|-------|
| `src/lib/api-client.ts` | `packages/shared/api-client/` | Supabase + interceptors |
| `src/hooks/useMatchStatistics.ts` | `packages/shared/hooks/` | 30+ hooks à réorganiser |
| `src/lib/attendance.ts` | `packages/shared/hooks/useAttendance.ts` | Business logic → hooks |
| `src/lib/team.tsx` | `packages/shared/hooks/useTeam.ts` | Team CRUD |

**Réorganiser les hooks** :
```typescript
// packages/shared/hooks/
├── auth/
│   ├── useAuth.ts         (Login, signup, logout)
│   ├── usePermissions.ts  (Role-based access)
│   └── useSession.ts      (Token management)
├── events/
│   ├── useEvents.ts       (Calendar CRUD)
│   ├── useAttendance.ts   (Convocations)
│   └── useEventDetails.ts (Match data)
├── team/
│   ├── useTeam.ts         (Team info, members)
│   ├── useRoster.ts       (Players list)
│   └── useTeamSettings.ts (Config)
├── communication/
│   ├── useChat.ts         (Messages, Realtime)
│   ├── useNotifications.ts (Push subscriptions)
│   └── useAnnouncements.ts (Newsletter)
├── match/
│   ├── useMatchStats.ts   (Goals, passes, ratings)
│   ├── useLineup.ts       (Formations, positions)
│   └── useTactics.ts      (Schémas, coups de pied)
└── admin/
    ├── useLicences.ts     (Licence management)
    ├── useCertificates.ts (Medical certs)
    └── useTreasury.ts     (Cotisations)
```

#### 2.3 Composants (→ apps/mobile-rn)

| Source | Destination | Type | Notes |
|--------|-------------|------|-------|
| `src/components/ui/*` | `apps/mobile-rn/components/ui/` | UI Kit | Réécrire pour React Native |
| `src/components/match/MatchPrepCard.tsx` | `apps/mobile-rn/screens/match/prep/` | Screen | Adapte au mobile |
| `src/components/chat/ChatBox.tsx` | `apps/mobile-rn/screens/communication/chat/` | Screen | Realtime sync |
| `src/components/training/SessionFiche.tsx` | `apps/mobile-rn/screens/training/` | Screen | PDF → PDFView |

**Exemple conversion** :
```typescript
// AVANT (Web - React/Tailwind)
export function MatchPrepCard({ eventId, teamId, isCoach }) {
  return (
    <Card className="p-6 rounded-lg shadow-sm">
      <CardHeader>
        <h2 className="text-2xl font-bold">Préparation</h2>
      </CardHeader>
      <Form onSubmit={handleSave}>
        <FormField name="instructions" {...} />
      </Form>
    </Card>
  );
}

// APRÈS (Mobile - React Native)
export function MatchPrepScreen({ eventId, teamId, isCoach }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen
        options={{ title: "Préparation" }}
      />
      <Form onSubmit={handleSave}>
        <FormField name="instructions" {...} />
      </Form>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: colors.background },
});
```

#### 2.4 Business Logic (→ packages/shared/lib)

| Source | Destination | Notes |
|--------|-------------|-------|
| `src/lib/stats/` | `packages/shared/lib/stats/` | Stats engine (inchangé) |
| `src/lib/seasonReport.ts` | `packages/shared/lib/reports/` | Report generation |
| `src/lib/ai/` | `packages/shared/lib/ai/` | Ollama prompts |
| `src/lib/dofa/` | `packages/shared/lib/championships/` | DOFA integration |
| `src/lib/attendance.ts` | `packages/shared/lib/attendance.ts` | Convocation logic |

---

## Partie 3 : API Endpoints → Mobile Contracts

### Identifier Endpoints à Exposer

Audit des 60+ endpoints existants :

```typescript
// 🟢 KEEP (Mobile-Critical)
GET   /api/events?team_id={id}&after={date}      // Calendar
POST  /api/events/{id}/attendance                // Convocation response
GET   /api/teams/{id}/members                    // Roster
GET   /api/matches/{id}/stats                    // Match stats
POST  /api/chat/messages                         // Chat
POST  /api/notifications/subscribe               // Push registration

// 🟡 ADAPT (Need mobile-specific versions)
GET   /api/championships/standings               // Paginate for mobile
POST  /api/matches/{id}/prep-pdf/route.ts        // Return JSON, let mobile render

// 🔴 DEPRECATE (PWA only)
GET   /api/season/storybook                      // Web-specific
POST  /api/clubs/newsletter                      // Email-only
```

### OpenAPI Contracts (mobile-first)

```yaml
# docs/api/events.openapi.yaml
paths:
  /api/events:
    get:
      summary: "List events (paginated, mobile-optimized)"
      parameters:
        - name: team_id
          in: query
          required: true
          schema: { type: string }
        - name: after
          in: query
          schema: { type: string, format: date-time }
        - name: limit
          in: query
          schema: { type: integer, default: 50, maximum: 100 }
      responses:
        200:
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Event'
                  pagination:
                    $ref: '#/components/schemas/Pagination'
```

---

## Partie 4 : Design System Mobile

### Composants à Créer (apps/mobile-rn/components)

```typescript
// UI Kit - Atomic Design
components/
├── atoms/
│   ├── Button.tsx         (Primary, secondary, tertiary sizes)
│   ├── Input.tsx          (Text, number, date)
│   ├── Badge.tsx          (Status labels)
│   ├── Avatar.tsx         (User profile images)
│   ├── Icon.tsx           (@expo/vector-icons wrapper)
│   └── Spacer.tsx         (Consistent spacing)
│
├── molecules/
│   ├── Card.tsx           (Container with shadow)
│   ├── ListItem.tsx       (Row with avatar, title, subtitle)
│   ├── FormField.tsx      (Input + label + error)
│   ├── TabBar.tsx         (Custom tab navigation)
│   └── FloatingActionButton.tsx
│
├── organisms/
│   ├── Header.tsx         (Top bar with back/menu)
│   ├── Form.tsx           (Form container + submit)
│   ├── Modal.tsx          (Bottom sheet or fullscreen)
│   ├── List.tsx           (Virtualized FlatList wrapper)
│   └── EmptyState.tsx     (Placeholder screens)
│
└── layout/
    ├── SafeAreaView.tsx   (Notch + home indicator)
    ├── KeyboardAwareView.tsx
    └── BottomTabBar.tsx   (Custom tab bar)
```

### Theme Configuration

```typescript
// apps/mobile-rn/theme/colors.ts
export const colors = {
  primary: "#2563eb",
  secondary: "#10b981",
  error: "#ef4444",
  warning: "#f59e0b",
  success: "#10b981",
  background: "#ffffff",
  surface: "#f9fafb",
  text: {
    primary: "#111827",
    secondary: "#6b7280",
    muted: "#9ca3af",
  },
  border: "#e5e7eb",
};

// apps/mobile-rn/theme/spacing.ts
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// apps/mobile-rn/theme/typography.ts
export const typography = {
  display: { fontSize: 32, fontWeight: "700" },
  heading: { fontSize: 20, fontWeight: "600" },
  body: { fontSize: 16, fontWeight: "400" },
  caption: { fontSize: 12, fontWeight: "400" },
};
```

---

## Partie 5 : Navigation Structure

### Bottom Tab Navigator (Primary)

```typescript
// apps/mobile-rn/navigation/RootNavigator.tsx
export function RootNavigator() {
  return (
    <Tab.Navigator
      screenOptions={navigationOptions}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      {/* Tab 1: Calendrier */}
      <Tab.Screen
        name="Calendar"
        component={CalendarNavigator}
        options={{ title: "Calendrier" }}
      />

      {/* Tab 2: Match */}
      <Tab.Screen
        name="Match"
        component={MatchNavigator}
        options={{ title: "Match" }}
      />

      {/* Tab 3: Équipe */}
      <Tab.Screen
        name="Team"
        component={TeamNavigator}
        options={{ title: "Équipe" }}
      />

      {/* Tab 4: Communication */}
      <Tab.Screen
        name="Communication"
        component={CommunicationNavigator}
        options={{ title: "Chat" }}
      />

      {/* Tab 5: Paramètres */}
      <Tab.Screen
        name="Settings"
        component={SettingsNavigator}
        options={{ title: "Paramètres" }}
      />
    </Tab.Navigator>
  );
}
```

### Nested Stacks Example (Match Tab)

```typescript
// apps/mobile-rn/navigation/MatchNavigator.tsx
export function MatchNavigator() {
  return (
    <Stack.Navigator>
      {/* List screen */}
      <Stack.Screen
        name="MatchList"
        component={MatchListScreen}
        options={{ title: "Matchs" }}
      />

      {/* Detail screen */}
      <Stack.Screen
        name="MatchDetail"
        component={MatchDetailScreen}
        options={({ route }) => ({
          title: route.params?.opponent || "Détails",
        })}
      />

      {/* Prep screen */}
      <Stack.Screen
        name="MatchPrep"
        component={MatchPrepScreen}
        options={{ title: "Préparation" }}
      />

      {/* Lineup screen */}
      <Stack.Screen
        name="Lineup"
        component={LineupScreen}
        options={{ title: "Composition" }}
      />

      {/* Stats screen */}
      <Stack.Screen
        name="MatchStats"
        component={MatchStatsScreen}
        options={{ title: "Statistiques" }}
      />

      {/* Tactics screen */}
      <Stack.Screen
        name="Tactics"
        component={TacticsScreen}
        options={{ title: "Tactique" }}
      />

      {/* Live screen (modal) */}
      <Stack.Group screenOptions={{ presentation: "modal" }}>
        <Stack.Screen
          name="MatchLive"
          component={MatchLiveScreen}
          options={{ title: "Score en direct" }}
        />
      </Stack.Group>
    </Stack.Navigator>
  );
}
```

---

## Partie 6 : State Management

### Zustand (Simple + Performant)

```typescript
// packages/shared/store/authStore.ts
import { create } from "zustand";

interface AuthState {
  user: Profile | null;
  team: Team | null;
  role: UserRole | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  team: null,
  role: null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { user, session } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      const profile = await fetchProfile(user.id);
      set({ user: profile, role: profile.role, error: null });
    } catch (error) {
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, team: null, role: null });
  },
}));

// Usage in component
export function LoginScreen() {
  const { login, isLoading, error } = useAuthStore();
  return (
    <Button
      onPress={() => login("user@example.com", "password")}
      disabled={isLoading}
    >
      {isLoading ? "Connexion..." : "Se connecter"}
    </Button>
  );
}
```

### Store Structure

```typescript
packages/shared/store/
├── auth.ts           // useAuthStore
├── team.ts           // useTeamStore
├── events.ts         // useEventsStore
├── chat.ts           // useChatStore
├── notifications.ts  // useNotificationsStore
├── offline.ts        // useSyncStore (offline queue)
└── ui.ts             // useUIStore (theme, layout)
```

---

## Partie 7 : Offline-First Sync

### Local Database (Realm + Zustand)

```typescript
// packages/shared/db/realm.ts
import Realm from "realm";

export const eventSchema = {
  name: "Event",
  properties: {
    id: "string",
    type: "string",
    title: "string",
    event_date: "string",
    team_id: "string",
    _syncedAt: "date?",
    _dirty: "bool",    // Local modification flag
  },
  primaryKey: "id",
};

export const openRealm = async () => {
  return await Realm.open({
    schema: [eventSchema, attendanceSchema, matchStatSchema],
  });
};

// Sync logic
export async function syncWithBackend() {
  const realm = await openRealm();

  // 1. Upload local changes
  const dirtyEvents = realm.objects("Event").filtered("_dirty = true");
  for (const event of dirtyEvents) {
    try {
      await supabase.from("events").upsert(event);
      realm.write(() => (event._dirty = false));
    } catch (error) {
      console.error("Sync failed:", error);
    }
  }

  // 2. Download fresh data
  const freshEvents = await supabase
    .from("events")
    .select("*")
    .eq("team_id", currentTeamId);

  realm.write(() => {
    for (const event of freshEvents.data) {
      realm.create("Event", event, Realm.UpdateMode.All);
    }
  });

  realm.close();
}
```

---

## Partie 8 : Testing Strategy

### Unit Tests (Vitest)

```typescript
// packages/shared/__tests__/hooks/useAttendance.test.ts
import { renderHook, act } from "@testing-library/react-native";
import { useAttendance } from "../../hooks/useAttendance";

describe("useAttendance", () => {
  it("should fetch attendance records", async () => {
    const { result } = renderHook(() => useAttendance("event-123", "team-456"));

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.attendance).toBeDefined();
    expect(result.current.isLoading).toBe(false);
  });

  it("should update response status", async () => {
    const { result } = renderHook(() => useAttendance("event-123", "team-456"));

    await act(async () => {
      await result.current.respondToEvent("present");
    });

    expect(result.current.attendance.status).toBe("present");
  });
});
```

### E2E Tests (Detox)

```typescript
// e2e/01-auth.e2e.ts
describe("Authentication", () => {
  beforeAll(async () => {
    await device.launchApp();
  });

  it("should login with valid credentials", async () => {
    await element(by.id("email-input")).typeText("user@example.com");
    await element(by.id("password-input")).typeText("password123");
    await element(by.id("login-button")).multiTap();

    await waitFor(element(by.text("Calendrier")))
      .toBeVisible()
      .withTimeout(5000);
  });

  it("should navigate to match detail", async () => {
    await element(by.id("match-item-0")).tap();

    await waitFor(element(by.text("Préparation")))
      .toBeVisible()
      .withTimeout(5000);
  });
});
```

---

## Partie 9 : Performance Checklist

```
Mobile Performance Targets:
  ✓ App startup: <1s (cold launch)
  ✓ Screen transition: <300ms
  ✓ List scroll: 60 FPS (virtualized)
  ✓ Image load: <1s (lazy + caching)
  ✓ API latency: <500ms p95
  ✓ Bundle size: <5MB (gzipped <2MB)
  ✓ Memory: <100MB RSS
  ✓ Battery drain: <5% per hour
  ✓ Offline mode: Functional 100%
  ✓ Crash-free users: >98%
```

### Optimization Techniques

```typescript
// 1. Virtualized Lists
<FlashList
  data={events}
  estimatedItemSize={100}
  renderItem={({ item }) => <EventItem event={item} />}
  keyExtractor={(item) => item.id}
/>

// 2. Image Caching (expo-cached-image or react-native-fast-image)
<Image
  source={{ uri: "https://example.com/image.jpg" }}
  cachePolicy="memory-disk"
  style={{ width: 200, height: 200 }}
/>

// 3. Code Splitting with expo-modules
const TrainingScreen = lazy(() => import("./TrainingScreen"));

// 4. Memoization for expensive components
const MatchStats = memo(({ data }) => {
  return <Charts data={data} />;
}, (prev, next) => prev.data === next.data);
```

---

## Partie 10 : Deployment Checklist

### Pre-Store Submission
```
Functionality:
  ✓ 97 types migré et testés
  ✓ 60+ API endpoints accessible
  ✓ Offline sync 100% fonctionnel
  ✓ Push notifications iOS + Android
  ✓ Camera/Photo library access working
  ✓ File upload/download for PDFs

Performance:
  ✓ App startup <1s
  ✓ List scroll 60fps
  ✓ No memory leaks (<100MB RSS)
  ✓ Battery drain <5%/hour
  ✓ Bundle size <5MB

UI/UX:
  ✓ All screens adapted for mobile (< 6" devices)
  ✓ Dark mode support
  ✓ Landscape + portrait working
  ✓ Accessibility labels (a11y)
  ✓ Localization (FR + EN)

Security:
  ✓ JWT tokens encrypted
  ✓ No secrets in code/config
  ✓ HTTPS only
  ✓ Gitleaks scan clean
  ✓ OWASP Top 10 mitigations

Testing:
  ✓ 80%+ unit coverage
  ✓ Detox E2E (10+ critical paths)
  ✓ Manual QA on iPhone + Android
  ✓ Beta testers (100+) feedback
```

### App Store (iOS)
```
Checklist:
  ✓ Apple Developer account + certificates
  ✓ Provisioning profiles created
  ✓ App Name, Description, Screenshots
  ✓ Privacy Policy + Terms of Service URLs
  ✓ Pricing (Free or IAP)
  ✓ App Category, Keywords, Rating
  ✓ Build signed + uploaded to TestFlight
  ✓ 1-3 days review wait
  ✓ Launch on App Store
```

### Google Play (Android)
```
Checklist:
  ✓ Google Play Developer account ($25 one-time)
  ✓ App signing key (Play Console manages)
  ✓ App Name, Description, Screenshots
  ✓ Privacy Policy + Terms URLs
  ✓ Pricing (Free or IAP)
  ✓ App Category, Keywords, Rating
  ✓ APK/AAB signed + uploaded
  ✓ 2-4 hours review wait (usually)
  ✓ Launch on Play Store
```

---

## Résumé Migration

| Aspect | État Actuel | État Cible | Effort |
|--------|------------|-----------|--------|
| Codebase | 533 files monolithic | Monorepo + 3 workspaces | 2 sem |
| Types | 97 interfaces in 1 file | Organized by domain | 1 sem |
| Components | Tailwind + shadcn | React Native native | 6 sem |
| State | React hooks + Context | Zustand + Realm local | 2 sem |
| Offline | Web Cache API | Realm + operational transform | 3 sem |
| Testing | Playwright E2E | Vitest unit + Detox E2E | 2 sem |
| Total | | | ~19 weeks |

---

**Next**: Follow PROMPT_REFONTE_MOBILE.md for detailed Phase-by-Phase breakdown.
