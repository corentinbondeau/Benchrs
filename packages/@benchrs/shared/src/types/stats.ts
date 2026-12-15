/**
 * Statistics & Training Types
 */

export interface PlayerStats {
  id: string;
  player_id: string;
  team_id: string;
  event_id: string;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
  rating?: number;
  touches?: number;
  passes?: number;
  dribbles?: number;
  tackles?: number;
  interceptions?: number;
  clearances?: number;
  fouls_committed?: number;
  fouls_won?: number;
  created_at: Date;
}

export interface TeamStats {
  id: string;
  team_id: string;
  season?: string;
  games_played: number;
  games_won: number;
  games_drawn: number;
  games_lost: number;
  goals_for: number;
  goals_against: number;
  points: number;
  win_rate: number;
  avg_goals_per_game: number;
  created_at: Date;
  updated_at: Date;
}

export type GoalCategory =
  | 'goals'
  | 'assists'
  | 'matches'
  | 'minutes'
  | 'assiduite'
  | 'other';

export interface PersonalGoal {
  id: string;
  player_id: string;
  team_id: string;
  category: GoalCategory;
  target: number;
  current: number;
  status: 'in_progress' | 'achieved' | 'missed';
  created_at: Date;
  updated_at: Date;
  achieved_at?: Date;
}

export interface Training {
  id: string;
  team_id: string;
  coach_id: string;
  title: string;
  description?: string;
  date: Date;
  duration_minutes: number;
  focus?: string;
  objectives?: string[];
  exercises?: Exercise[];
  attendance?: TrainingAttendance[];
  created_at: Date;
  updated_at: Date;
}

export interface Exercise {
  id: string;
  training_id: string;
  name: string;
  description?: string;
  duration_minutes?: number;
  difficulty: 'easy' | 'medium' | 'hard';
  instructions?: string;
  media_url?: string;
}

export interface TrainingAttendance {
  id: string;
  training_id: string;
  player_id: string;
  status: PlayerAttendanceStatus;
  created_at: Date;
}

export type PlayerAttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'excused'
  | 'pending';

export interface Injury {
  id: string;
  player_id: string;
  team_id: string;
  type: string;
  description: string;
  severity: 'minor' | 'moderate' | 'severe';
  status: InjuryStatus;
  date_injured: Date;
  expected_return?: Date;
  actual_return?: Date;
  created_at: Date;
  updated_at: Date;
}

export type InjuryStatus = 'active' | 'recovered' | 'monitoring';

export interface Season {
  id: string;
  club_id?: string;
  team_id: string;
  name: string;
  start_date: Date;
  end_date: Date;
  status: 'upcoming' | 'active' | 'completed';
  created_at: Date;
  updated_at: Date;
}
