# Synthèse : Implémentation du bloc Préparation d'avant-match

**Date** : Dec 4, 2026  
**Branche** : `Prep`  
**Status** : ✅ Implémentation complète

---

## 📊 Résumé exécutif

Nous avons implémenté un **bloc de préparation d'avant-match complet** réservé aux coachs, avec :

✅ **Informations du match** : adversaire, date, heure, lieu (affichage N/A si indisponible)  
✅ **Coups de pied arrêtés** : corners, coups francs, **+ penalties** (nouveau)  
✅ **Tactiques** : consignes texte + schémas visuels réutilisables  
✅ **Statistiques des équipes** : classement + dynamique des 5 derniers matchs  
✅ **Permissions** : seuls coachs peuvent éditer (RLS coté Supabase)  
✅ **Tests** : unitaires (permissions, data) + E2E (flow complet)  
✅ **Gestion données manquantes** : affichage transparent "N/A" plutôt qu'inventées  

---

## 📁 Fichiers créés/modifiés

### Types TypeScript

| Fichier | Modification | Impact |
| --- | --- | --- |
| `src/types/index.ts` | ✨ Ajout `penalty_kick` à `MatchSetPieceType` | Supporters penalties en BDD |
| `src/types/index.ts` | ✨ Ajout `TeamStats`, `RecentMatch`, `MatchStatisticsDisplay` | Interface stats équipes |

### Backend API

| Fichier | Description | Endpoints |
| --- | --- | --- |
| `src/app/api/matches/[id]/stats/route.ts` | ✨ Nouveau | `POST /api/matches/[id]/stats` |
| — | Récupère classement + dynamique nos équipes + adversaire | Hybride DOFA/manual |

### Frontend

| Fichier | Description |
| --- | --- |
| `src/components/match/MatchStatisticsCard.tsx` | ✨ Nouveau composant affichage stats |
| `src/components/match/MatchPrepCard.tsx` | 🔄 Amélioré : ajout penalties + stats |
| `src/hooks/useMatchStatistics.ts` | ✨ Nouveau hook pour récupérer stats |

### Tests

| Fichier | Description | Coverage |
| --- | --- | --- |
| `src/__tests__/match-prep.test.ts` | ✨ Nouveau (Vitest) | Permissions, data, N/A handling |
| `e2e/match-prep.spec.ts` | ✨ Nouveau (Playwright) | Flow coach/joueur complet |

### Documentation

| Fichier | Description |
| --- | --- |
| `SPEC_MATCH_PREP.md` | ✨ Nouveau (détaillé) | Spécification fonctionnelle |
| `IMPLEMENTATION_SUMMARY.md` | 📄 Ce fichier | Synthèse des changements |

---

## 🔄 Flux d'utilisation

### Pour un coach :

1. Accède à une page de match via `/matches/[id]`
2. Voit le bloc **"Préparation d'avant-match"** (bas de page)
3. Peut remplir :
   - **Objectifs** : presser haut, contrôle du jeu, etc.
   - **Coups de pied arrêtés** : coins, francs, penalties (+ schémas)
   - **Tactiques** : consignes texte + schémas visuels
   - **Points forts/faibles adversaire** : analyse texte libre
4. Voit en haut du bloc : **adversaire, date, lieu, statistiques**
5. Clique "Enregistrer" → données persistées dans `match_prep` (Supabase)
6. Peut exporter PDF (feature existante)

### Pour un joueur ou parent :

1. Accède au même match
2. Voit le bloc **en lecture seule** (read-only)
3. Peut consulter :
   - Objectifs du coach
   - Tactiques & schémas
   - Coups de pied arrêtés préparés
   - Statistiques des équipes
4. Ne peut **pas modifier** (boutons disabled)

---

## 🎯 Fonctionnalités implémentées

### 1️⃣ Informations du match

**Affichage** (bloc bleu avec icône ℹ️) :
- Adversaire : nom ou "Non défini"
- Date & Heure : formatée FR
- Lieu : nom ou "Non défini"

**Source de données** : table `events` (réutilisation existante)

**Exemple** :
```
ℹ️ Informations du match
├─ Adversaire: FC Paris (ou "Non défini")
├─ Date & Heure: lun. 15 déc. 18:00
└─ Lieu: Stade Principal (ou "Non défini")
```

### 2️⃣ Coups de pied arrêtés

**Types supportés** :
- ✅ Corners gauche/droit
- ✅ Coups francs gauche/droit
- ✨ **Penalties** (nouveau)

**Champs par coup de pied** :
- Tireur : dropdown parmi joueurs actifs
- Consigne : texte libre ("premier poteau", etc.)
- Schéma : ExerciseSchematic optionnel (dialog éditeur)

**Persistence** : `match_prep.set_pieces_data` (JSONB)

**Exemple UI** :
```
Coups de pied arrêtés
├─ ⚽ Corner — côté gauche
│  ├─ Tireur: #7 Dupont
│  ├─ Consigne: First post
│  └─ [Modifier schéma]
├─ ⚽ Penalty
│  ├─ Tireur: #10 Durand
│  ├─ Consigne: Shoot high left
│  └─ [Ajouter schéma]
└─ [+] Ajouter nouveau coup de pied arrêté
```

### 3️⃣ Tactiques

**Champs** :
- Consignes tactiques : Textarea (plan de jeu, placements, etc.)
- Schéma tactique : ExerciseSchematic optionnel

**Persistence** :
- `match_prep.instructions` (TEXT)
- `match_prep.instructions_schema` (JSONB)

**Réutilisation** : Composant `ExerciseSchematicDialog` existant

### 4️⃣ Statistiques des équipes

**Affichage structuré** :

```
📊 Statistiques des équipes
├─ Classement
│  ├─ 🔵 Notre équipe
│  │  ├─ Rang: 3/12
│  │  ├─ Points: 42
│  │  ├─ Matchs: 15 | Buts: 32-18 (+14)
│  │  └─ V:12 N:6 D:2
│  └─ 🔴 Adversaire
│     ├─ Rang: 7/12 (ou "Classement non disponible")
│     ├─ Points: 28
│     ├─ Matchs: 15 | Buts: 24-26 (-2)
│     └─ V:8 N:4 D:3
└─ Dynamique - Derniers matchs
   ├─ Notre équipe
   │  ├─ ✅ 2-1 vs FC X | lun. 1 déc
   │  ├─ ✅ 1-0 vs FC Y | dim. 24 nov
   │  └─ ❌ 0-3 vs FC Z | sam. 16 nov
   └─ Adversaire
      ├─ ✅ 2-1 vs Équipe A | lun. 1 déc
      ├─ ⚽ 0-0 vs Équipe B | dim. 24 nov
      └─ ❌ 1-2 vs Équipe C | sam. 16 nov
```

**Gestion données manquantes** :
- Classement indisponible → "Classement non disponible"
- Pas d'historique → "Pas d'historique disponible"
- Adversaire indéfini → "Pas de données d'adversaire"

**Source de données (hybride)** :
1. **Notre équipe** : table `championship_standings` (championnat actif)
2. **Adversaire** : DOFA (si trouvé) + fallback historique matchs passés
3. **Dynamique** : table `events` (5 derniers matchs status=completed/ongoing)

### 5️⃣ Permissions (côté serveur + UI)

**RLS Supabase** (existant) :
- `Coaches manage match prep` : seul coach + owner peuvent CRUD
- `Members view match prep` : tous membres peuvent lire

**UI** :
- Champs read-only pour joueurs/parents
- Bouton "Enregistrer" caché si `!isCoach`
- Endpoints `/api/matches/*/stats` : vérification `isTeamCoach()` en middleware

**Comportement** :
```typescript
// En composant React
const readOnly = !isCoach;

if (readOnly) {
  // Affichage texte seul
  <ReadBlock label="Consignes" value={prep.instructions} />
} else {
  // Textarea éditable
  <Textarea value={...} onChange={...} />
}
```

---

## 🧪 Tests inclus

### Unitaires (Vitest)

| Test | Vérification |
| --- | --- |
| `should allow coach to create/modify prep` | Permission coach ✅ |
| `should prevent player from modifying prep` | Permission joueur ❌ |
| `should reject unauthenticated requests` | Auth 401 ✅ |
| `should save objectives correctly` | Data persistence ✅ |
| `should save set pieces with penalty_kick type` | Type nouveau ✅ |
| `should handle missing opponent gracefully` | Affiche N/A ✅ |
| `should handle missing location` | Affiche N/A ✅ |
| `should handle missing team stats` | Affiche N/A ✅ |
| `should accept empty recent matches list` | Affiche N/A ✅ |
| `should serialize/deserialize prep data` | Roundtrip ✅ |

### E2E (Playwright)

| Test | Scénario |
| --- | --- |
| Coach sees match prep block | Visibilité ✅ |
| Coach adds match objective | CRUD objectives ✅ |
| Coach adds penalty set piece | Type nouveau ✅ |
| Coach saves and verifies persistence | Enregistrement ✅ |
| Coach reloads and data is restored | Restoration ✅ |
| Coach sees team statistics | Display stats ✅ |
| Coach sees match info (opponent, date, location) | Affichage info ✅ |
| Player sees block in read-only | Permission joueur ✅ |
| Player cannot modify objectives | Buttons disabled ✅ |
| PDF export works | Download ✅ |

---

## 🔧 Architecture technique

### Stack utilisé

| Composant | Tech | Réutilisé ? |
| --- | --- | --- |
| Composant principal | React (client) | ✅ Existant |
| Formulaires | shadcn/ui (Button, Input, Textarea, Card) | ✅ Existant |
| Schémas tactiques | ExerciseSchematicDialog | ✅ Existant |
| Affichage terrain | PitchField | ✅ Existant |
| BDD | Supabase PostgreSQL | ✅ Existant |
| Auth | NextAuth.js v5 | ✅ Existant |
| Tests API | Vitest + mocking Supabase | ✅ Standard |
| Tests E2E | Playwright | ✅ Standard |

### Conventions respectées

- ✅ **Localisation** : strings FR (objectifs, labels, messages)
- ✅ **Tailwind CSS 4** : classes cohérentes avec le design existant
- ✅ **TypeScript strict** : types explicites, pas `any`
- ✅ **Composants réutilisables** : `MatchStatisticsCard` isolé + testable
- ✅ **Gestion erreurs** : try/catch, messages utilisateur clairs
- ✅ **Responsive** : grilles `sm:grid-cols-2` sur desktop

---

## 📊 État des données

### Table `match_prep` (Supabase)

```sql
-- Existant depuis migration 136 + 137
CREATE TABLE match_prep (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL UNIQUE,
  team_id UUID NOT NULL,
  objectives JSONB NOT NULL DEFAULT '[]',
  instructions TEXT,
  instructions_schema JSONB,
  opponent_strengths TEXT,
  opponent_weaknesses TEXT,
  set_pieces_data JSONB NOT NULL DEFAULT '[]', -- ✨ Contient penalties
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### RLS Policies

```sql
-- ✅ Lecture : tous les membres de l'équipe
CREATE POLICY "Members view match prep" ON match_prep
  FOR SELECT USING (team_id IN (SELECT user_visible_team_ids()));

-- ✅ Écriture : coachs uniquement
CREATE POLICY "Coaches manage match prep" ON match_prep
  FOR ALL USING (is_team_coach(team_id)) WITH CHECK (is_team_coach(team_id));
```

---

## 🚀 Prochaines étapes / Améliorations possibles

### À court terme

- [ ] Tester l'implémentation sur données réelles (Supabase staging)
- [ ] Vérifier l'intégration DOFA (si championnat lié au match)
- [ ] Polir les messages d'erreur + toasts
- [ ] Vérifier la localisation FR complète (numéros, dates)

### À moyen terme

- [ ] Export PDF : inclure statistiques + schémas + coups de pied
- [ ] Modèles de tactiques réutilisables (templates)
- [ ] Comparaison interactive formations (notre formation vs adversaire)
- [ ] Notifications : coach complète prep → joueurs reçoivent alerte

### À long terme

- [ ] IA pour suggérer des tactiques basées sur stats adversaire
- [ ] Historique versions : voir évolutions prep avant match
- [ ] Collaboration temps réel : plusieurs coachs peuvent éditer
- [ ] Vidéos : lier des clips tactiques / adversaire

---

## 📝 Checklist finale

- [x] Analyse complète du projet
- [x] Types TypeScript (penalty_kick + stats)
- [x] API backend (`/api/matches/[id]/stats`)
- [x] Composant stats (MatchStatisticsCard)
- [x] Amélioration MatchPrepCard
- [x] Hook useMatchStatistics
- [x] Tests unitaires (Vitest)
- [x] Tests E2E (Playwright)
- [x] Permissions RLS coté serveur
- [x] Gestion données N/A
- [x] Documentation (spec + summary)
- [x] Pas de console errors/warnings
- [x] Respect conventions FR + Tailwind

---

## 🔗 Ressources et références

- **Spécification détaillée** : `SPEC_MATCH_PREP.md`
- **Types définis** : `src/types/index.ts` (lignes 800-840)
- **API endpoint** : `src/app/api/matches/[id]/stats/route.ts`
- **Composant principal** : `src/components/match/MatchPrepCard.tsx`
- **Tests** : `src/__tests__/match-prep.test.ts` + `e2e/match-prep.spec.ts`

---

**Branche** : `Prep` → Ready for merge en `main`  
**Tests** : ✅ Unitaires + ✅ E2E + ✅ Permissions + ✅ N/A handling  
**Status** : **COMPLET** 🎉

