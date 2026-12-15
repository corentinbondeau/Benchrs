/**
 * Club & Team Types
 */

export interface Club {
  id: string;
  name: string;
  logo_url?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  metadata?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface Team {
  id: string;
  club_id?: string;
  name: string;
  coach_user_id?: string;
  color_primary?: string;
  color_secondary?: string;
  logo_url?: string;
  account_type: 'club' | 'team';
  settings?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface ClubMember {
  id: string;
  club_id: string;
  user_id: string;
  role: 'coach' | 'player' | 'parent' | 'staff';
  affiliation_number?: string;
  affiliated_at: Date;
  created_at: Date;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'player' | 'parent' | 'coach' | 'assistant_coach';
  shirt_number?: number;
  position?: string;
  joined_at: Date;
  created_at: Date;
}

export type TeamMemberRole = 'owner' | 'coach' | 'player' | 'parent';

export interface ParentStudent {
  parent_id: string;
  student_id: string;
  team_id: string;
}
