/**
 * Authentication & User Types
 */

export type UserRole = 'admin' | 'coach' | 'player' | 'parent';
export type AccountType = 'club' | 'team';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  account_type: AccountType;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ClubAccount {
  id: string;
  user_id: string;
  club_id: string;
  role: 'comite' | 'manager';
  can_manage_teams?: boolean;
  can_view_all_stats?: boolean;
  can_manage_licences?: boolean;
  can_manage_members?: boolean;
  can_view_financials?: boolean;
  can_send_notifications?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface TeamAccount {
  id: string;
  user_id: string;
  team_id: string;
  role: 'coach' | 'assistant_coach';
  can_manage_team?: boolean;
  can_manage_events?: boolean;
  can_manage_training?: boolean;
  can_edit_lineup?: boolean;
  can_view_stats?: boolean;
  can_send_notifications?: boolean;
  created_at: Date;
  updated_at: Date;
}

export type ClubPermission =
  | 'create_team'
  | 'manage_teams'
  | 'view_all_stats'
  | 'manage_licences'
  | 'manage_members'
  | 'view_financials'
  | 'send_notifications_all';

export type TeamPermission =
  | 'manage_team'
  | 'manage_events'
  | 'manage_training'
  | 'edit_lineup'
  | 'view_stats'
  | 'send_notifications';

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  position?: string;
  shirt_number?: number;
  vma?: number;
  vmi?: number;
  metadata?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}
