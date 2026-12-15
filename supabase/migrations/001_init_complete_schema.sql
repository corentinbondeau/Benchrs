-- Benchrs v2.0 - Supabase Database Schema
-- Migration: 001_init_complete_schema.sql
-- Created: 2024-12-15
-- Description: Complete schema for multi-club and standalone team modes

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS & AUTH
-- ============================================

CREATE TYPE user_role AS ENUM ('admin', 'coach', 'player', 'parent');
CREATE TYPE account_type AS ENUM ('club', 'team');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  encrypted_password VARCHAR,
  name VARCHAR NOT NULL,
  avatar_url VARCHAR,
  account_type account_type NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_account_type ON users(account_type);

-- Profiles (Player-specific data)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  first_name VARCHAR,
  last_name VARCHAR,
  avatar_url VARCHAR,
  position VARCHAR,
  shirt_number INT,
  vma FLOAT,
  vmi FLOAT,
  metadata JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- MODE CLUB TABLES
-- ============================================

CREATE TYPE club_account_role AS ENUM ('comite', 'manager');

CREATE TABLE clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  logo_url VARCHAR,
  website VARCHAR,
  email VARCHAR,
  phone VARCHAR,
  address TEXT,
  city VARCHAR,
  postal_code VARCHAR,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_clubs_name ON clubs(name);

-- Club Accounts (Comité accounts)
CREATE TABLE club_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
  role club_account_role NOT NULL,
  can_manage_teams BOOLEAN DEFAULT true,
  can_view_all_stats BOOLEAN DEFAULT true,
  can_manage_licences BOOLEAN DEFAULT true,
  can_manage_members BOOLEAN DEFAULT true,
  can_view_financials BOOLEAN DEFAULT false,
  can_send_notifications BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, club_id)
);

CREATE INDEX idx_club_accounts_club ON club_accounts(club_id);
CREATE INDEX idx_club_accounts_user ON club_accounts(user_id);

-- Club Members (Affiliation)
CREATE TYPE club_member_role AS ENUM ('coach', 'player', 'parent', 'staff');

CREATE TABLE club_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role club_member_role NOT NULL,
  affiliation_number VARCHAR,
  affiliated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(club_id, user_id)
);

CREATE INDEX idx_club_members_club ON club_members(club_id);
CREATE INDEX idx_club_members_user ON club_members(user_id);

-- ============================================
-- MODE ÉQUIPE TABLES
-- ============================================

CREATE TYPE team_account_role AS ENUM ('coach', 'assistant_coach');
CREATE TYPE team_member_role AS ENUM ('player', 'parent', 'coach', 'assistant_coach');

CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  name VARCHAR NOT NULL,
  coach_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  color_primary VARCHAR,
  color_secondary VARCHAR,
  logo_url VARCHAR,
  account_type account_type NOT NULL,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_teams_club ON teams(club_id);
CREATE INDEX idx_teams_coach ON teams(coach_user_id);
CREATE INDEX idx_teams_account_type ON teams(account_type);

-- Team Accounts (Coach accounts)
CREATE TABLE team_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  role team_account_role NOT NULL,
  can_manage_team BOOLEAN DEFAULT true,
  can_manage_events BOOLEAN DEFAULT true,
  can_manage_training BOOLEAN DEFAULT true,
  can_edit_lineup BOOLEAN DEFAULT true,
  can_view_stats BOOLEAN DEFAULT true,
  can_send_notifications BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, team_id)
);

CREATE INDEX idx_team_accounts_team ON team_accounts(team_id);
CREATE INDEX idx_team_accounts_user ON team_accounts(user_id);

-- Team Members (Joueurs/Parents affectés à une équipe)
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role team_member_role NOT NULL,
  shirt_number INT,
  position VARCHAR,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_id, user_id)
);

CREATE INDEX idx_team_members_team ON team_members(team_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);

-- ============================================
-- SHARED TABLES (Club + Équipe)
-- ============================================

CREATE TYPE event_type AS ENUM ('match', 'training');
CREATE TYPE event_status AS ENUM ('upcoming', 'ongoing', 'completed', 'cancelled');
CREATE TYPE availability_status AS ENUM ('dispo', 'pas_dispo', 'incertain');

-- Events (Matchs + Entraînements)
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  type event_type NOT NULL,
  title VARCHAR NOT NULL,
  description TEXT,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  location VARCHAR,
  opponent VARCHAR,
  status event_status DEFAULT 'upcoming',
  score_us INT,
  score_them INT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_events_team_date ON events(team_id, event_date DESC);
CREATE INDEX idx_events_club_date ON events(club_id, event_date DESC);
CREATE INDEX idx_events_team_status ON events(team_id, status);

-- Match Availability (Sondages)
CREATE TABLE match_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  availability availability_status,
  responded_at TIMESTAMP WITH TIME ZONE,
  absence_reason VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, user_id)
);

CREATE INDEX idx_match_availability_event ON match_availability(event_id);
CREATE INDEX idx_match_availability_user ON match_availability(user_id);

-- Match Stats
CREATE TABLE match_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  player_id UUID REFERENCES users(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  goals INT DEFAULT 0,
  assists INT DEFAULT 0,
  yellow_cards INT DEFAULT 0,
  red_cards INT DEFAULT 0,
  minutes_played INT,
  rating FLOAT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, player_id)
);

CREATE INDEX idx_match_stats_event ON match_stats(event_id);
CREATE INDEX idx_match_stats_player ON match_stats(player_id);

-- Match Prep
CREATE TABLE match_prep (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  coach_id UUID REFERENCES users(id) ON DELETE SET NULL,
  objectives TEXT[],
  instructions TEXT,
  instructions_schema JSONB,
  opponent_strengths TEXT,
  opponent_weaknesses TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id)
);

CREATE INDEX idx_match_prep_event ON match_prep(event_id);
CREATE INDEX idx_match_prep_team ON match_prep(team_id);

-- Set Pieces
CREATE TABLE set_pieces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prep_id UUID REFERENCES match_prep(id) ON DELETE CASCADE,
  type VARCHAR,
  label VARCHAR,
  taker_ids UUID[] DEFAULT '{}',
  note TEXT,
  schema JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Formations
CREATE TABLE formations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR,
  formation_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Chat & Communication
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  channel_id VARCHAR NOT NULL,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  attachments JSONB DEFAULT 'null'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_chat_team_channel_date ON chat_messages(team_id, channel_id, created_at DESC);
CREATE INDEX idx_chat_club_channel_date ON chat_messages(club_id, channel_id, created_at DESC);

-- Training Sessions
CREATE TABLE training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  coach_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR,
  description TEXT,
  objectives TEXT[],
  exercises JSONB,
  difficulty VARCHAR CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- MODE CLUB - ADMIN FEATURES
-- ============================================

CREATE TYPE licence_status AS ENUM ('valid', 'expired', 'pending');

-- Licences (Club-wide)
CREATE TABLE licences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID REFERENCES users(id) ON DELETE CASCADE,
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  licence_number VARCHAR,
  category VARCHAR,
  valid_from TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status licence_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_licences_club ON licences(club_id);
CREATE INDEX idx_licences_player ON licences(player_id);
CREATE INDEX idx_licences_expires ON licences(expires_at);

-- Medical Certificates (Club-wide)
CREATE TABLE medical_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID REFERENCES users(id) ON DELETE CASCADE,
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
  valid_from TIMESTAMP WITH TIME ZONE,
  valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
  notes TEXT,
  status licence_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_certs_club ON medical_certificates(club_id);
CREATE INDEX idx_certs_player ON medical_certificates(player_id);
CREATE INDEX idx_certs_expires ON medical_certificates(valid_until);

-- Financials (Club-wide)
CREATE TYPE financial_type AS ENUM ('license_fee', 'training', 'match', 'other');
CREATE TYPE financial_status AS ENUM ('pending', 'paid', 'cancelled');

CREATE TABLE financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
  type financial_type,
  amount DECIMAL(10, 2),
  currency VARCHAR DEFAULT 'EUR',
  description TEXT,
  related_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  related_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  status financial_status DEFAULT 'pending',
  due_date TIMESTAMP WITH TIME ZONE,
  paid_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_financials_club ON financial_transactions(club_id);
CREATE INDEX idx_financials_status ON financial_transactions(status);
CREATE INDEX idx_financials_due_date ON financial_transactions(due_date);

-- ============================================
-- SYNC METADATA
-- ============================================

CREATE TABLE sync_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  last_sync TIMESTAMP WITH TIME ZONE,
  device_id VARCHAR,
  app_version VARCHAR,
  account_type account_type,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, device_id)
);

CREATE INDEX idx_sync_metadata_user ON sync_metadata(user_id);

-- ============================================
-- RLS POLICIES (Row Level Security)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE set_pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE formations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE licences ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_metadata ENABLE ROW LEVEL SECURITY;

-- Mode CLUB : User voit toutes données du club
CREATE POLICY "Club users can view club data"
  ON teams FOR SELECT
  USING (club_id IN (
    SELECT club_id FROM club_accounts WHERE user_id = auth.uid()
  ));

CREATE POLICY "Club users can view club events"
  ON events FOR SELECT
  USING (club_id IN (
    SELECT club_id FROM club_accounts WHERE user_id = auth.uid()
  ));

CREATE POLICY "Club users can view club members"
  ON club_members FOR SELECT
  USING (club_id IN (
    SELECT club_id FROM club_accounts WHERE user_id = auth.uid()
  ));

-- Mode ÉQUIPE : User voit seulement données de son équipe
CREATE POLICY "Team users can view team data"
  ON teams FOR SELECT
  USING (id IN (
    SELECT team_id FROM team_accounts WHERE user_id = auth.uid()
  ) OR id IN (
    SELECT team_id FROM team_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Team users can view team events"
  ON events FOR SELECT
  USING (team_id IN (
    SELECT team_id FROM team_accounts WHERE user_id = auth.uid()
  ) OR team_id IN (
    SELECT team_id FROM team_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Team users can view team members"
  ON team_members FOR SELECT
  USING (team_id IN (
    SELECT team_id FROM team_accounts WHERE user_id = auth.uid()
  ) OR team_id IN (
    SELECT team_id FROM team_members WHERE user_id = auth.uid()
  ));

-- Public read for event details (authenticated users)
CREATE POLICY "Authenticated users can read events"
  ON events FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read match availability"
  ON match_availability FOR SELECT
  USING (auth.role() = 'authenticated');

-- ============================================
-- TIMESTAMPS AUTO-UPDATE TRIGGERS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to tables with updated_at
CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER clubs_updated_at BEFORE UPDATE ON clubs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER club_accounts_updated_at BEFORE UPDATE ON club_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER teams_updated_at BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER team_accounts_updated_at BEFORE UPDATE ON team_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER match_availability_updated_at BEFORE UPDATE ON match_availability
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER match_prep_updated_at BEFORE UPDATE ON match_prep
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER licences_updated_at BEFORE UPDATE ON licences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER medical_certificates_updated_at BEFORE UPDATE ON medical_certificates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER financial_transactions_updated_at BEFORE UPDATE ON financial_transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER sync_metadata_updated_at BEFORE UPDATE ON sync_metadata
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- END OF MIGRATION
-- ============================================

COMMIT;
