/**
 * Events (Match & Training) Types
 */

export type EventType = 'match' | 'training';
export type EventStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'excused'
  | 'pending';
export type MatchResult = 'win' | 'loss' | 'draw';
export type AvailabilityStatus = 'dispo' | 'pas_dispo' | 'incertain';

export interface Event {
  id: string;
  team_id: string;
  club_id?: string;
  type: EventType;
  title: string;
  description?: string;
  event_date: Date;
  end_date?: Date;
  location?: string;
  opponent?: string;
  status: EventStatus;
  score_us?: number;
  score_them?: number;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface MatchAvailability {
  id: string;
  event_id: string;
  user_id: string;
  team_id: string;
  availability: AvailabilityStatus;
  responded_at?: Date;
  absence_reason?: string;
  created_at: Date;
  updated_at: Date;
}

export interface MatchStats {
  id: string;
  event_id: string;
  player_id?: string;
  team_id: string;
  goals?: number;
  assists?: number;
  yellow_cards?: number;
  red_cards?: number;
  minutes_played?: number;
  rating?: number;
  notes?: string;
  created_at: Date;
}

export interface MatchPrep {
  id: string;
  event_id: string;
  team_id: string;
  coach_id?: string;
  objectives?: string[];
  instructions?: string;
  instructions_schema?: Record<string, unknown>;
  opponent_strengths?: string;
  opponent_weaknesses?: string;
  created_at: Date;
  updated_at: Date;
}

export interface SetPiece {
  id: string;
  prep_id?: string;
  type?: string;
  label?: string;
  taker_ids?: string[];
  note?: string;
  schema?: Record<string, unknown>;
  created_at: Date;
}

export interface Formation {
  id: string;
  event_id?: string;
  team_id: string;
  name?: string;
  formation_data?: Record<string, unknown>;
  created_at: Date;
}

export interface TrainingSession {
  id: string;
  event_id?: string;
  team_id: string;
  coach_id?: string;
  title?: string;
  description?: string;
  objectives?: string[];
  exercises?: Record<string, unknown>;
  difficulty?: 'easy' | 'medium' | 'hard';
  created_at: Date;
}
