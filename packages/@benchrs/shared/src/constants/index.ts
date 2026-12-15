/**
 * Global Constants
 */

export const SPORTS = {
  FOOTBALL: 'football',
  BASKETBALL: 'basketball',
  VOLLEYBALL: 'volleyball',
  HANDBALL: 'handball',
  TENNIS: 'tennis',
  RUGBY: 'rugby',
} as const;

export const USER_ROLES = ['admin', 'coach', 'player', 'parent'] as const;

export const TEAM_MEMBER_ROLES = ['owner', 'coach', 'player', 'parent'] as const;

export const EVENT_TYPES = ['match', 'training'] as const;

export const EVENT_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled'] as const;

export const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused', 'pending'] as const;

export const MATCH_RESULTS = ['win', 'loss', 'draw'] as const;

export const POSITIONS = {
  GOALKEEPER: 'goalkeeper',
  DEFENDER: 'defender',
  MIDFIELDER: 'midfielder',
  FORWARD: 'forward',
  STRIKER: 'striker',
} as const;

export const FORMATIONS = {
  '4-4-2': '4-4-2',
  '4-3-3': '4-3-3',
  '3-5-2': '3-5-2',
  '5-3-2': '5-3-2',
  '4-1-4-1': '4-1-4-1',
} as const;

export const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard'] as const;

export const GOAL_CATEGORIES = [
  'goals',
  'assists',
  'matches',
  'minutes',
  'assiduite',
  'other',
] as const;

export const PERMISSIONS = {
  CLUB: [
    'create_team',
    'manage_teams',
    'view_all_stats',
    'manage_licences',
    'manage_members',
    'view_financials',
    'send_notifications_all',
  ] as const,
  TEAM: [
    'manage_team',
    'manage_events',
    'manage_training',
    'edit_lineup',
    'view_stats',
    'send_notifications',
  ] as const,
};

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MIN_PAGE_SIZE: 1,
} as const;

export const CACHE = {
  EVENT_TTL_HOURS: 1,
  TEAM_TTL_HOURS: 2,
  USER_TTL_HOURS: 4,
  STATS_TTL_HOURS: 6,
} as const;

export const VALIDATION = {
  MIN_PASSWORD_LENGTH: 8,
  MAX_NAME_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 1000,
  PHONE_MIN_LENGTH: 10,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const API = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:3000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'benchrs:auth:token',
  REFRESH_TOKEN: 'benchrs:auth:refresh_token',
  USER_DATA: 'benchrs:user:data',
  TEAM_DATA: 'benchrs:team:data',
  PREFERENCES: 'benchrs:user:preferences',
  SYNC_STATUS: 'benchrs:sync:status',
  DEVICE_ID: 'benchrs:device:id',
} as const;

export const NOTIFICATION_TYPES = [
  'match_scheduled',
  'training_scheduled',
  'availability_requested',
  'chat_message',
  'team_invite',
  'player_joined',
  'licence_expiring',
  'certificate_expiring',
  'match_started',
  'training_started',
] as const;

export const ACCOUNT_TYPES = {
  CLUB: 'club',
  TEAM: 'team',
} as const;

export const TRANSFER_STATUSES = ['pending', 'approved', 'rejected'] as const;

export const LICENCE_STATUSES = ['valid', 'expired', 'pending'] as const;

export const MEDICAL_STATUSES = ['valid', 'expired', 'pending'] as const;

export const FINANCIAL_STATUSES = ['pending', 'paid', 'cancelled'] as const;

export const FINANCIAL_TYPES = ['license_fee', 'training', 'match', 'other'] as const;

export const INJURY_SEVERITIES = ['minor', 'moderate', 'severe'] as const;

export const INJURY_STATUSES = ['active', 'recovered', 'monitoring'] as const;

export const SEASON_STATUSES = ['upcoming', 'active', 'completed'] as const;

export const AVAILABILITY_STATUSES = ['dispo', 'pas_dispo', 'incertain'] as const;

export const SHIRT_NUMBERS: readonly number[] = Array.from({ length: 100 }, (_, i) => i + 1);
