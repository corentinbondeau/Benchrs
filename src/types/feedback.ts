export type UserRole = 'coach' | 'player' | 'parent';

export interface FeedbackSurvey {
  id?: string;
  user_role: UserRole;
  club_name?: string;
  email?: string;
  phone?: string;
  experience_years?: number;
  satisfaction_score?: number;
  priority_needs?: string[];
  missing_features?: string[];
  free_feedback?: string;
  feature_requests?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FeedbackStep {
  number: number;
  title: string;
  description: string;
}

// Options de besoins par rôle
export const COACH_PRIORITIES = [
  'Convocations et présences simplifiées',
  'Suivi des blessures en temps réel',
  'Feuille de match et tactique pré-match',
  'Génération fiches d\'entraînement (IA)',
  'Statistiques par joueur',
  'Communication rapide équipe + parents',
  'Gestion compositions et remplaçants',
  'Suivi VMA/VMI et préparation physique',
  'Synchronisation calendrier compétitions',
  'Gestion matériel et équipements'
];

export const PLAYER_PRIORITIES = [
  'Calendrier clair et notifications',
  'Suivi statistiques personnelles',
  'Défis hebdomadaires et gamification',
  'Communication équipe',
  'Localisation terrain et GPS',
  'Covoiturage et logistique',
  'Stats comparatives dans l\'équipe',
  'Suivi VMA/VMI personnalisé',
  'Galerie photos/vidéos',
  'Feed social de l\'équipe'
];

export const PARENT_PRIORITIES = [
  'Calendrier simple et lisible',
  'Notifications de convocation',
  'Suivi stats de l\'enfant',
  'Localisation terrain (GPS)',
  'Covoiturage et transport',
  'Contact d\'urgence coach',
  'Galerie photos enfant',
  'Annonces du club',
  'Export calendrier (Google/Outlook)',
  'Alertes si blessure/absence'
];

export const MISSING_FEATURES_OPTIONS = [
  'Meilleure interface mobile',
  'Notifications plus claires',
  'Intégration calendrier externe',
  'Video analytics',
  'Prédiction de lineup',
  'Comparaison avec autres clubs',
  'Rapports automatiques',
  'API pour intégrations',
  'Application native',
  'Support mode offline'
];
