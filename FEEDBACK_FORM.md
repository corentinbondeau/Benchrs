# 📋 Formulaire de Feedback Benchrs

## 🎯 Vue d'ensemble

Un **formulaire unique et progressif (5 étapes)** qui collecte les feedbacks des 3 groupes d'utilisateurs : Coachs, Joueurs et Parents.

Le formulaire s'adapte automatiquement selon le rôle sélectionné pour afficher les priorités pertinentes.

---

## 📂 Structure des fichiers

```
src/
├── app/
│   ├── (public)/
│   │   └── feedback/
│   │       └── page.tsx                 # Page publique du formulaire
│   ├── (dashboard)/
│   │   └── admin/
│   │       └── feedback/
│   │           └── page.tsx             # Dashboard admin (analytics)
│   └── api/
│       └── feedback/
│           └── submit/
│               └── route.ts             # API pour soumettre le feedback
├── components/
│   └── FeedbackForm.tsx                 # Composant principal du formulaire
├── types/
│   └── feedback.ts                      # Types TypeScript + options
│
supabase/
└── migrations/
    └── 20261222_create_feedback_surveys.sql  # Schéma de la table
```

---

## 🔄 Flux du Formulaire

### Étape 1️⃣ : Sélection du Rôle
- 3 options : Coach 🏆 | Joueur ⚽ | Parent 👨‍👩‍👧
- Description courte de chaque rôle
- **Validation :** Rôle obligatoire

### Étape 2️⃣ : Infos Personnelles
- Nom du club * (obligatoire)
- Email (optionnel)
- Téléphone (optionnel)
- Années d'expérience (optionnel)

### Étape 3️⃣ : Satisfaction Globale
- Échelle 1-10 (slider avec boutons)
- Visuel intuitif avec couleurs

### Étape 4️⃣ : Priorités & Besoins Manquants
- **Partie A :** 10 besoins spécifiques au rôle (max 5 à cocher)
  - Coachs : Convocations, blessures, feuille match, etc.
  - Joueurs : Calendrier, stats, défis, communication, etc.
  - Parents : Calendrier, suivi enfant, GPS, covoiturage, etc.
- **Partie B :** 10 fonctionnalités génériques manquantes (sans limite)

### Étape 5️⃣ : Suggestions Libres
- Champ libre : "Ce qui fonctionne bien"
- Champ libre : "Ce qui pourrait être amélioré"

---

## 💾 Schéma de Données

### Table `feedback_surveys`

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | UUID | PK auto-généré |
| `user_role` | TEXT (enum) | coach \| player \| parent |
| `club_name` | TEXT | Nom du club |
| `email` | TEXT | Email optionnel |
| `phone` | TEXT | Téléphone optionnel |
| `experience_years` | INT | Années d'expérience |
| `satisfaction_score` | INT | 1-10 |
| `priority_needs` | JSONB | Array de strings |
| `missing_features` | JSONB | Array de strings |
| `free_feedback` | TEXT | Champ libre positif |
| `feature_requests` | TEXT | Champ libre amélioration |
| `created_at` | TIMESTAMPTZ | Auto-generated |
| `updated_at` | TIMESTAMPTZ | Auto-updated via trigger |

### RLS Policies
- ✅ **Insert public** : Anonyme peut soumettre (pas d'auth requise)
- ✅ **Select** : Admin uniquement (voir dashboard)

---

## 🚀 Déploiement

### 1️⃣ Migration SQL
```bash
# Exécuter la migration Supabase
supabase db push

# Ou manuellement dans Supabase SQL Editor:
# Copier contenu de supabase/migrations/20261222_create_feedback_surveys.sql
```

### 2️⃣ Variables d'environnement (vérifier)
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... # Pour l'API
```

### 3️⃣ Accès public
- **Utilisateurs :** `https://votresite.com/feedback`
- **Admin dashboard :** `https://votresite.com/admin/feedback` (authentifié)

---

## 🎨 Priorités par Rôle

### 🏆 COACH
1. Convocations et présences simplifiées
2. Suivi des blessures en temps réel
3. Feuille de match et tactique pré-match
4. Génération fiches d'entraînement (IA)
5. Statistiques par joueur
6. Communication rapide équipe + parents
7. Gestion compositions et remplaçants
8. Suivi VMA/VMI et préparation physique
9. Synchronisation calendrier compétitions
10. Gestion matériel et équipements

### ⚽ JOUEUR
1. Calendrier clair et notifications
2. Suivi statistiques personnelles
3. Défis hebdomadaires et gamification
4. Communication équipe
5. Localisation terrain et GPS
6. Covoiturage et logistique
7. Stats comparatives dans l'équipe
8. Suivi VMA/VMI personnalisé
9. Galerie photos/vidéos
10. Feed social de l'équipe

### 👨‍👩‍👧 PARENT
1. Calendrier simple et lisible
2. Notifications de convocation
3. Suivi stats de l'enfant
4. Localisation terrain (GPS)
5. Covoiturage et transport
6. Contact d'urgence coach
7. Galerie photos enfant
8. Annonces du club
9. Export calendrier (Google/Outlook)
10. Alertes si blessure/absence

### 🌐 Fonctionnalités Manquantes (tous les rôles)
1. Meilleure interface mobile
2. Notifications plus claires
3. Intégration calendrier externe
4. Video analytics
5. Prédiction de lineup
6. Comparaison avec autres clubs
7. Rapports automatiques
8. API pour intégrations
9. Application native
10. Support mode offline

---

## 📊 Dashboard Admin

Accessible sur `/admin/feedback` (authentifié).

### Métriques Affichées
- ✅ Total de réponses
- ✅ Satisfaction moyenne (1-10)
- ✅ Distribution par rôle (pie chart)
- ✅ Top 10 besoins (bar chart)
- ✅ Derniers 10 feedbacks (liste détaillée)

### Export (future)
- Exporter en CSV
- Générer rapport PDF
- Intégration Google Sheets

---

## 🔐 Sécurité

- ✅ **Pas d'authentification requise** pour soumettre
- ✅ **Email optionnel** (pas de tracking non-consentis)
- ✅ **RLS policies** restreignent l'accès aux données
- ✅ **Pas de données sensibles** stockées
- ✅ **CORS** restreint au domaine

---

## 📱 Responsive Design

- ✅ Mobile-first (adaptée pour téléphones)
- ✅ Tablets (layout 2 colonnes)
- ✅ Desktop (layout confortable)
- ✅ Dark mode (via Tailwind)

---

## 🔧 Personnalisation

### Modifier les priorités par rôle
Éditer `src/types/feedback.ts` :
```typescript
export const COACH_PRIORITIES = [
  'Votre nouvelle priorité',
  // ...
];
```

### Modifier le nombre d'étapes
Éditer `src/components/FeedbackForm.tsx` :
```typescript
const totalSteps = 5; // Changer la valeur
```

### Modifier le nombre de priorités à sélectionner
Éditer `src/components/FeedbackForm.tsx` :
```typescript
disabled={selectedPriorities.length >= 5 && ...} // Changer le 5
```

---

## 🚨 Troubleshooting

### "Erreur lors de l'envoi du formulaire"
- Vérifier les variables d'environnement
- Vérifier la migration SQL est exécutée
- Vérifier les RLS policies dans Supabase

### Les priorités ne s'affichent pas
- Vérifier le rôle est correctement sélectionné
- Vérifier `getPriorityOptions()` retourne bien un array

### Dashboard vide
- Vérifier qu'au moins un feedback a été soumis
- Vérifier l'authentification est correcte
- Vérifier les RLS policies pour `SELECT`

---

## 📈 Prochaines Étapes

1. **Campagne de collecte**
   - Envoyer email avec lien `/feedback`
   - Afficher QR code sur page publique
   - Ajouter bouton flottant dans l'app

2. **Analyse des résultats**
   - Identifier les top 5 demandes
   - Créer roadmap basée sur votes
   - Communiquer à la communauté

3. **Intégrations futures**
   - Export CSV/PDF
   - Google Sheets sync
   - Slack notifications
   - Jira integration (créer issues automatiquement)

---

## 👥 Support

Pour modifier ou améliorer ce formulaire :
- Éditer `src/components/FeedbackForm.tsx`
- Ajouter des champs dans `src/types/feedback.ts`
- Mettre à jour la migration SQL
- Mettre à jour le dashboard admin
