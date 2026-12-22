-- Créer la table feedback_surveys
CREATE TABLE IF NOT EXISTS feedback_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_role TEXT NOT NULL CHECK (user_role IN ('coach', 'player', 'parent')),
  club_name TEXT,
  email TEXT,
  phone TEXT,
  experience_years INT CHECK (experience_years >= 0),
  
  -- Satisfaction globale
  satisfaction_score INT CHECK (satisfaction_score >= 1 AND satisfaction_score <= 10),
  
  -- Besoins par rôle (JSONB pour flexibilité)
  priority_needs JSONB DEFAULT '[]'::jsonb,
  missing_features JSONB DEFAULT '[]'::jsonb,
  
  -- Feedback libre
  free_feedback TEXT,
  feature_requests TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour les requêtes courantes
CREATE INDEX IF NOT EXISTS idx_feedback_role ON feedback_surveys(user_role);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback_surveys(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_email ON feedback_surveys(email);

-- RLS Policy : Autoriser l'insertion anonyme (formulaire public)
ALTER TABLE feedback_surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert" ON feedback_surveys
  FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Allow public select for admins only" ON feedback_surveys
  FOR SELECT
  USING (auth.role() = 'authenticated' AND auth.jwt() ->> 'role' = 'admin');

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_feedback_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_feedback_updated_at
  BEFORE UPDATE ON feedback_surveys
  FOR EACH ROW
  EXECUTE FUNCTION update_feedback_updated_at();
