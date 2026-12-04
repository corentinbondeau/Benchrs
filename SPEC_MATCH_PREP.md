# Spécification : Bloc Préparation d'Avant-Match (Phase Prep)

**Date** : Dec 4, 2026  
**Branche** : `Prep`  
**Status** : En cours de développement

---

## 🎯 Objectif

Implémenter un bloc **réservé aux coachs** pour organiser la préparation d'un match, intégrant :
1. Informations du match (équipes, date, heure, lieu)
2. Coups de pied arrêtés (corners, coups francs, penalties)
3. Tactiques et schémas
4. Statistiques des deux équipes (classement + dynamique récente)

---

## 📋 Fonctionnalités

### 1️⃣ Informations du Match

**Localisation** : Haut du composant `MatchPrepCard`

**Données affichées** (réutilisées depuis la table `events`) :
- Adversaire : `opponent` ou `opponent_name` (depuis Event)
- Date/Heure : `event_date`, `match_started_at`
- Lieu : `location`
- Statut du match : `status` (upcoming, ongoing, completed, cancelled)

**Gestion données manquantes** :
- Si `opponent` = `null` → Afficher "Adversaire non défini"
- Si `location` = `null` → Afficher "Lieu non défini"
- Si `event_date` = `null` → Afficher "Date non définie"

**Non interroger d'API pour cette section** : Réutiliser les données existantes de l'Event.

---

### 2️⃣ Coups de Pied Arrêtés (Set Pieces)

**Types supportés** (MatchSetPieceType) :
- Corners gauche/droit (`corner_left`, `corner_right`)
- Coups francs gauche/droit (`free_kick_left`, `free_kick_right`)
- **[NOUVEAU]** Penalties (`penalty_kick`)

**Champs par coup de pied** :
- **Tireur** : ID du joueur (dropdown parmi les joueurs de l'équipe)
- **Consigne** : Texte libre (ex: "premier poteau", "loin du gardien")
- **Schéma tactique** : ExerciseSchematic optionnel (via dialog ExerciseSchematicDialog)

**Persistance** :
- Stockée dans `match_prep.set_pieces_data` (JSONB)
- Structure : `MatchSetPiece[]`

**Permissions** :
- Coachs : CRUD complet
- Joueurs/Parents : Lecture seule

---

### 3️⃣ Tactiques

**Champs** :
- **Consignes tactiques** : Texte libre (plan de jeu, animation, placements)
- **Schéma tactique** : ExerciseSchematic (reutiliser le composant ExerciseSchematicDialog)

**Persistance** :
- `match_prep.instructions` (TEXT)
- `match_prep.instructions_schema` (JSONB, ExerciseSchematic)

**Permissions** : Comme pour Set Pieces.

---

### 4️⃣ Statistiques des Équipes

#### 4.1 Localisation dans l'UI

Nouvelles cartes **juste avant** la section "Coups de pied arrêtés" :
- 🗂️ Résumé classement + dynamique
- 🏆 Comparaison visuelle des deux équipes

#### 4.2 Données à récupérer

**Pour NOTRE équipe** (depuis Supabase ou API interne) :
- Rang actuel, points, matchs joués, buts pour/contre
- Dynamique : 3-5 derniers matchs (résultats + scores)

**Pour l'ADVERSAIRE** (source hybride) :
1. **Première tentative** : Chercher dans `championship_standings` via DOFA
   - Si un championnat DOFA est lié à l'événement, chercher l'adversaire
   - Récupérer stats DOFA (points, matchs joués, buts pour/contre)
2. **Seconde tentative** : Chercher des matchs passés contre cet adversaire en base
   - Derniers résultats directs (si historique existe)
3. **Fallback** : Afficher "Statistiques non disponibles"

#### 4.3 Format d'affichage

**Vue Classement** :
```
┌─────────────────────────────────────┐
│          Classement actuel           │
├─────────────────────────────────────┤
│ 🔵 Notre Équipe                     │
│    Rang: 3/12 | Points: 42          │
│    Matchs: 15 | Buts: 32-18         │
│                                     │
│ 🔴 Adversaire (si dispo)            │
│    Rang: 7/12 | Points: 28          │
│    Matchs: 15 | Buts: 24-26         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│        Dynamique - Derniers matchs   │
├─────────────────────────────────────┤
│ Notre Équipe:                       │
│  ✅ 2-1 (Adversaire X)              │
│  ✅ 1-0 (Adversaire Y)              │
│  ❌ 0-3 (Adversaire Z)              │
│                                     │
│ Adversaire:                         │
│  ✅ 2-1 (Équipe A)                  │
│  ⚽ 0-0 (Équipe B)                  │
│  ❌ 1-2 (Équipe C)                  │
└─────────────────────────────────────┘
```

**Gestion données manquantes** :
- Si classement indisponible : "Classement non disponible"
- Si dynamique indisponible : "Pas d'historique de matchs"
- Pas de graphiques complexes, juste du texte/badges

---

## 🔧 Architecture Technique

### TypeScript Types

```typescript
// Nouveau type
export type MatchSetPieceType = 
  | "free_kick_left" 
  | "free_kick_right" 
  | "corner_left" 
  | "corner_right"
  | "penalty_kick";  // ✨ NOUVEAU

// Stats équipe existante, à améliorer
export interface TeamStats {
  rank?: number;
  points: number;
  played: number;
  won?: number;
  drawn?: number;
  lost?: number;
  goals_for: number;
  goals_against: number;
}

// Dynamique matchs
export interface RecentMatch {
  date: string;
  opponent: string;
  our_score: number;
  their_score: number;
  result: "win" | "draw" | "loss";
}

// Wrapper pour l'affichage
export interface MatchStatisticsDisplay {
  our_team?: TeamStats;
  opponent?: TeamStats;
  our_recent_matches?: RecentMatch[];
  opponent_recent_matches?: RecentMatch[];
  loading: boolean;
  error?: string;
}
```

### Migrations Supabase

**Pas de migration nécessaire** :
- Tables `match_prep`, `events`, `championship_standings` existent déjà
- `set_pieces_data` JSONB existant (peut stocker le nouveau type `penalty_kick`)
- Ajouter juste la valeur `penalty_kick` aux enums si présent en DB

### APIs à créer/modifier

#### `POST /api/matches/[id]/stats`

**Entrée** :
```json
{
  "eventId": "uuid",
  "teamId": "uuid"
}
```

**Sortie** :
```json
{
  "our_team": {
    "rank": 3,
    "points": 42,
    "played": 15,
    "won": 12,
    "drawn": 6,
    "lost": 2,
    "goals_for": 32,
    "goals_against": 18
  },
  "opponent": {
    "rank": 7,
    "points": 28,
    "played": 15,
    "goals_for": 24,
    "goals_against": 26
  },
  "our_recent_matches": [
    {
      "date": "2025-12-01",
      "opponent": "FC Example",
      "our_score": 2,
      "their_score": 1,
      "result": "win"
    }
  ],
  "opponent_recent_matches": [
    {
      "date": "2025-12-01",
      "opponent": "FC Us",
      "our_score": 1,
      "their_score": 2,
      "result": "loss"
    }
  ],
  "error": null
}
```

**Logique** :
1. Récupérer l'Event (pour trouver `opponent`, `team_id`)
2. Chercher notre classement dans `championship_standings`
3. Chercher le classement de l'adversaire en DOFA (si disponible)
4. Chercher les 5 derniers matchs de chaque équipe
5. Retourner les données ou `null` pour les sections manquantes

---

## 🧪 Tests

### Tests Unitaires (Vitest)

**Fichier** : `src/__tests__/match-prep.test.ts`

**Coverage** :
- ✅ Seul un coach peut modifier la prep
- ✅ Un joueur peut lire mais pas modifier
- ✅ Enregistrement des objectifs, consignes, coups de pied
- ✅ Champs manquants affichent "N/A" correctement
- ✅ Ajout d'un penalty crée le bon type `penalty_kick`
- ✅ Suppression d'un coup de pied fonctionne
- ✅ Schémas tactiques sont sauvés/restaurés

### Tests E2E (Playwright)

**Fichier** : `e2e/match-prep.spec.ts`

**Scénarios** :
1. Coach ouvre un match, remplit la prep (objectives, set pieces, tactics)
2. Coach ajoute un penalty avec schéma
3. Coach enregistre → données persistent
4. Coach recharge la page → données restaurées
5. Joueur accède au match → voit la prep (read-only)
6. Joueur essaie de modifier → ❌ boutons disabled
7. Stats adversaire s'affichent (ou "N/A" si indisponibles)
8. PDF export fonctionne (si dans scope)

---

## 📐 Format d'Affichage (UI/UX)

### Composant MatchPrepCard (amélioré)

**Sections** (dans l'ordre) :
1. **Header** : "🔒 Préparation d'avant-match"
   - Bouton "Dossier PDF" (si coach)
2. **Infos du match** (read-only)
   - Adversaire, date, lieu, statut
3. **Coups de pied arrêtés** (editable pour coach)
   - Liste corners, francs, penalties
   - Sélecteur joueur + consigne + schéma
4. **Tactiques** (editable pour coach)
   - Consignes texte + schéma
5. **Statistiques** (read-only)
   - Classement + dynamique nos équipes
6. **Analyse adversaire**
   - Points forts/faibles (editable pour coach)
7. **Bouton Enregistrer** (coach only)

### Icônes & Couleurs

- 🔒 Lock : réservé coach
- 🔴 Penalty : penalty
- ⚽ Corner : corner
- 📍 Free kick : coup franc
- 📊 Stats : classement
- ⚠️ N/A : données manquantes

---

## ✅ Critères d'Acceptation

- [ ] Bloc visible sur la page match (MatchPrepCard)
- [ ] Seuls coachs peuvent éditer (permissions RLS coté serveur)
- [ ] Penalties intégrés (type + UI)
- [ ] Stats équipes affichées (classement + 3-5 derniers matchs)
- [ ] Données manquantes gérées sans inv enter (N/A)
- [ ] Tests unitaires couvrant permissions
- [ ] Tests E2E couvrant flow complet
- [ ] Localisation FR OK
- [ ] PDF export fonctionnel (si existant)
- [ ] Pas de console errors / warnings

---

## 🚀 Prochaines étapes

1. **Phase 2** : Mettre à jour les types TypeScript
2. **Phase 3** : Implémenter l'API `/api/matches/[id]/stats`
3. **Phase 4** : Améliorer MatchPrepCard avec stats
4. **Phase 5-7** : Tests + polissage
5. **Phase 8** : Documentation + nettoyage

---

## 📝 Notes

- **Réutiliser** ExerciseSchematic, PitchField, SetPieceTemplatePicker existants
- **Ne pas inventer** de données : toujours afficher N/A plutôt que des valeurs par défaut
- **Hybride** : Le coach peut saisir, mais le système propose les données DOFA/championnat si dispo
- **Permissions** : Vérifier côté serveur (`isTeamCoach()` en RLS)

