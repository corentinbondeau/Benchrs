-- 136 : Dossier d'avant-match (plan de jeu du coach)
-- Objectifs du match, consignes tactiques et analyse de l'adversaire.
-- Une seule fiche par événement (event_id UNIQUE). Visible par l'équipe,
-- modifiable par les coachs uniquement.

CREATE TABLE IF NOT EXISTS public.match_prep (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  instructions TEXT,
  opponent_strengths TEXT,
  opponent_weaknesses TEXT,
  key_players TEXT,
  set_pieces TEXT,
  created_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_match_prep_event ON public.match_prep(event_id);
CREATE INDEX IF NOT EXISTS idx_match_prep_team ON public.match_prep(team_id);

ALTER TABLE public.match_prep ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view match prep" ON public.match_prep;
CREATE POLICY "Members view match prep" ON public.match_prep
  FOR SELECT USING (team_id IN (SELECT public.user_visible_team_ids()));

DROP POLICY IF EXISTS "Coaches manage match prep" ON public.match_prep;
CREATE POLICY "Coaches manage match prep" ON public.match_prep
  FOR ALL USING (public.is_team_coach(team_id)) WITH CHECK (public.is_team_coach(team_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.match_prep TO authenticated;
