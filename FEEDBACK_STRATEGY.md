# 📋 Stratégie de Collecte des Besoins - Benchrs

## 🎯 Objectif

Recueillir les attentes, frustrations et besoins des 3 groupes utilisateurs principaux :
- **Coachs** : Gestion d'équipe, tactique, préparation physique, communication
- **Joueurs** : Suivi personnel, communication, stats, défis
- **Parents** : Suivi de leurs enfants, calendrier, communication, transparence

---

## 📊 Besoins Principaux Identifiés

### 🏆 COACHS
**Priorité 1 (Critiques) :**
- [ ] Gestion simplifiée des convocations et présences
- [ ] Suivi des blessures et indisponibilités en temps réel
- [ ] Feuille de match et tactique pré-match
- [ ] Génération automatique de fiches d'entraînement (IA)
- [ ] Statistiques et analyse de performance par joueur
- [ ] Communication rapide avec l'équipe + parents
- [ ] Gestion des compositions d'équipe et remplaçants
- [ ] Suivi VMA/VMI et préparation physique

**Priorité 2 (Important) :**
- [ ] Calendrier synchronisé avec compétitions officielles
- [ ] Gestion du matériel et des équipements
- [ ] Validation médicale (certificats, contrôles médicaux)
- [ ] Paie/horaires des coachs adjoints
- [ ] Video analytics et replay (future)
- [ ] Prédiction de lineup basée sur les stats

**Priorité 3 (Souhaitable) :**
- [ ] Comparaison avec autres clubs
- [ ] Génération de rapports de saison automatiques
- [ ] Intégration avec FFF/ligues officielles

---

### ⚽ JOUEURS
**Priorité 1 (Critiques) :**
- [ ] Calendrier des matchs et entraînements
- [ ] Notification de convocation 48h avant
- [ ] Suivi de leurs stats personnelles (buts, passes, notes)
- [ ] Défis hebdomadaires et gamification
- [ ] Communication avec le coach et l'équipe
- [ ] Localisation du terrain et directions GPS
- [ ] Covoiturage et organisation logistique

**Priorité 2 (Important) :**
- [ ] Statistiques comparatives (rank dans l'équipe)
- [ ] Suivi VMA/VMI et fiches d'entraînement personnalisées
- [ ] Gallery photos/vidéos des matchs et entraînements
- [ ] Feed social de l'équipe
- [ ] Notifications push pour les annonces
- [ ] Historique des matchs et statistiques de saison

**Priorité 3 (Souhaitable) :**
- [ ] Badges et achievements
- [ ] Prédiction de lineup
- [ ] Entraînement personnalisé (IA)

---

### 👨‍👩‍👧 PARENTS
**Priorité 1 (Critiques) :**
- [ ] Calendrier simple et lisible des matchs/entraînements
- [ ] Notifications de convocation et rappels
- [ ] Suivi des stats/performance de leur enfant
- [ ] Localisation du terrain (GPS)
- [ ] Covoiturage et organisation du transport
- [ ] Contact d'urgence du coach

**Priorité 2 (Important) :**
- [ ] Galerie photos des matchs (progression enfant)
- [ ] Transparence sur les horaires et lieux
- [ ] Annonces du club (changements de planning)
- [ ] Communication rapide en cas de problème
- [ ] Accès simplifié (interface claire, peu d'options)
- [ ] Export calendrier (Google Calendar, Outlook)

**Priorité 3 (Souhaitable) :**
- [ ] Téléchargement/impression feuille de match
- [ ] Suivi VMA/VMI de l'enfant
- [ ] Alertes si enfant blessé ou absent
- [ ] Comparaison avec autres enfants (anonyme)

---

## 🛠️ Format des Formulaires

### Format 1️⃣ : Formulaires Spécialisés (Par Rôle)
**Avantage :** Questions très ciblées, pertinentes, pas de bruit
**Inconvénient :** Duplique la logique

**Chemin :** `/app/(public)/feedback/[role]/` (coach, player, parent)

---

### Format 2️⃣ : Formulaire Unique avec Branches Conditionnelles
**Avantage :** Maintenance facile, cohérence globale
**Inconvénient :** Interface plus chargée

**Chemin :** `/app/(public)/feedback/survey`

---

### Format 3️⃣ : Formulaire en Plusieurs Étapes (Multi-Step)
**Avantage :** Progressif, moins écrasant, suivi de progression
**Inconvénient :** Déplie plus d'étapes

**Chemin :** `/app/(public)/feedback/survey`

---

## 🎨 Recommandation Proposée

### **Approche Hybride Recommandée :**

1. **Page d'accueil feedback** (`/feedback`)
   - 3 boutons : "Je suis Coach" / "Je suis Joueur" / "Je suis Parent"
   - Affiche un résumé de ce qu'on va demander
   - Estimation temps de réponse (~5-10 min)

2. **Formulaires spécialisés multi-étapes** (`/feedback/[role]`)
   - **Étape 1 :** Infos générales (nom, club, rôle, ancienneté)
   - **Étape 2 :** Satisfaction sur les fonctionnalités existantes (NPS)
   - **Étape 3 :** Priorités et besoins manquants (checkboxes + texte libre)
   - **Étape 4 :** Suggestions libres et contact optionnel

3. **Stockage :** Table Supabase `feedback_surveys`
   - `id` (UUID)
   - `user_role` (enum: coach, player, parent)
   - `club_name` (text)
   - `email` (text, optionnel)
   - `satisfaction_score` (1-10)
   - `priority_needs` (jsonb array)
   - `free_feedback` (text)
   - `created_at` (timestamp)
   - `updated_at` (timestamp)

---

## 📱 Variantes de Déploiement

### **Option A : Bouton Feedback dans l'App**
- Ajouter un bouton flottant ou lien "Donner mon avis" en bas de chaque page
- Redirect vers le formulaire public
- ✅ Accès facile pour utilisateurs connectés
- ❌ Peut être intrusif

### **Option B : Modal de Feedback Périodique**
- Affiche un modal tous les 7 jours après 3 actions
- "Prendre 2 minutes pour nous aider ?"
- ✅ Capture feedback organique
- ❌ Peut être annoying

### **Option C : Email + Landing Page**
- Envoyer email aux utilisateurs actifs
- Lien vers landing page `/feedback`
- ✅ Externe, non-intrusive
- ✅ Idéal pour collection en masse
- ❌ Dépend du taux de clic

### **Option D : QR Code en Pied de Page**
- QR code vers `/feedback` sur page publique
- Afficher dans emails, documents téléchargés
- ✅ Très accessible
- ✅ Sans friction

---

## 📈 Itérations Futures

### Phase 2 : Analyse des Résultats
- Dashboard admin pour visualiser les réponses
- Clustering des besoins par rôle
- Priorisation basée sur les votes

### Phase 3 : Feedback Loop
- Newsletter aux users : "Vous avez demandé X, on a commencé Y"
- Mise à jour de la roadmap publique
- Fermeture de la boucle

---

## 🚀 Prochaines Étapes

1. **Créer les 3 formulaires** (Coach, Player, Parent)
2. **Implémenter la table Supabase** `feedback_surveys`
3. **Ajouter RLS policies** pour l'accès aux données
4. **Mettre en place landing page** `/feedback`
5. **Campagne de collection** (email + QR code)
6. **Analytics & reporting** dashboard
