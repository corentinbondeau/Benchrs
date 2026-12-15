/**
 * @benchrs/shared - Type Definitions
 * Central type exports for all Benchrs applications
 */

export * from './auth';
export * from './team';
export * from './events';
export * from './communication';
export * from './stats';
export * from './admin';
export * from './sync';

/**
 * API Response Types
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    page?: number;
    per_page?: number;
    total?: number;
    timestamp: Date;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

/**
 * Form Input Types
 */
export interface CreateTeamInput {
  name: string;
  color_primary?: string;
  color_secondary?: string;
  logo_url?: string;
  account_type: 'club' | 'team';
  club_id?: string;
}

export interface CreateEventInput {
  team_id: string;
  type: 'match' | 'training';
  title: string;
  description?: string;
  event_date: Date;
  end_date?: Date;
  location?: string;
  opponent?: string;
}

export interface UpdateEventInput extends Partial<CreateEventInput> {
  id: string;
}

export interface CreateClubInput {
  name: string;
  logo_url?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postal_code?: string;
}

export interface UpdateClubInput extends Partial<CreateClubInput> {
  id: string;
}

export interface LineupInput {
  event_id: string;
  team_id: string;
  formation: string;
  players: {
    player_id: string;
    position: string;
    shirt_number?: number;
  }[];
}

export interface MatchPrepInput {
  event_id: string;
  team_id: string;
  objectives: string[];
  instructions?: string;
  opponent_strengths?: string;
  opponent_weaknesses?: string;
}

/**
 * Platform-specific Types
 */
export type Platform = 'mobile' | 'web' | 'web-mobile';

export interface PlatformConfig {
  platform: Platform;
  version: string;
  features: {
    offline: boolean;
    camera: boolean;
    gps: boolean;
    notifications: boolean;
  };
}
