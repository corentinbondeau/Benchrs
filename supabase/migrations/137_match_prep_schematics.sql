-- 137 : Schémas de préparation + coups de pied arrêtés structurés
-- - Consignes tactiques : ajout d'un schéma (JSONB, format ExerciseSchematic).
-- - Coups de pied arrêtés : remplacés par une liste structurée
--   (type gauche/droit, tireur, note, schéma) — `set_pieces_data` JSONB.
-- - Suppression du champ texte libre `set_pieces` et de « joueurs clés adverses ».

ALTER TABLE public.match_prep
  ADD COLUMN IF NOT EXISTS instructions_schema JSONB;

ALTER TABLE public.match_prep
  ADD COLUMN IF NOT EXISTS set_pieces_data JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.match_prep
  DROP COLUMN IF EXISTS key_players;

ALTER TABLE public.match_prep
  DROP COLUMN IF EXISTS set_pieces;
