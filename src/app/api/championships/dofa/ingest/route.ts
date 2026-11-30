import { NextResponse } from "next/server";
import { getAuthUser, unauthorized, forbidden, isTeamCoach } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateIngestPayload } from "@/lib/dofa/ingest-validation";
import { ingestValidatedMatches } from "@/lib/dofa/ingest-service";
import type { DofaPouleRef } from "@/lib/dofa/types";

/**
 * POST /api/championships/dofa/ingest — endpoint d'ingestion sécurisé
 *
 * ⚠️ Point le plus sensible du chantier : le payload reçu ici provient d'un
 * collage manuel effectué par le coach (JSON copié depuis le site DOFA),
 * lui-même relayé depuis un site tiers (FFF/DOFA). Rien ne garantit son
 * origine ni son intégrité. Toute la confiance repose sur
 * `validateIngestPayload` (fonction pure, réutilisée telle quelle, jamais
 * mockée).
 *
 * Règles de sécurité de cette route :
 *   - authentification obligatoire (401) ;
 *   - autorisation d'ÉCRITURE réservée au coach de l'équipe visée, via
 *     `isTeamCoach` — JAMAIS `isTeamMember` (403 sinon) ;
 *   - aucun détail interne (stack, SQL, nom de colonne) ne fuite dans les
 *     réponses d'erreur : le détail est loggé côté serveur uniquement ;
 *   - garde-fou de fréquence (429) basé sur `championships.last_imported_at`
 *     (colonne du lot 6), sans dépendance de rate-limiting ;
 *   - ⚠️ RÈGLE D'OR : aucun `DELETE` n'est jamais émis par cette route. Un
 *     payload de matchs vide est un no-op valide (200), jamais une purge.
 *     Absence de matchs dans le lot ≠ suppression des matchs déjà connus.
 *
 * L'application en base (upsert + synchronisation de l'agenda) est déléguée
 * à `ingestValidatedMatches` (`src/lib/dofa/ingest-service.ts`), partagé avec
 * le cron hebdomadaire `/api/championships/cron`.
 */

const RATE_LIMIT_WINDOW_MS = 60_000;

const GENERIC_INVALID_PAYLOAD_MESSAGE =
  "Le payload transmis est invalide. Vérifiez le format des données importées.";

// Erreur côté serveur (base de données) — ne doit JAMAIS être confondue avec
// une erreur de payload : la faute n'est pas celle de l'utilisateur.
const GENERIC_DATABASE_ERROR_MESSAGE =
  "Une erreur serveur est survenue pendant le traitement de l'import. Réessayez plus tard.";

// Cas particulier d'erreur DB : colonne (42703) ou contrainte ON CONFLICT
// (42P10) absente, symptôme typique d'une migration non appliquée. On ne
// révèle jamais le nom de la colonne ni la structure de la base au client.
const MIGRATION_MISSING_MESSAGE =
  "Une erreur serveur est survenue (configuration de la base incomplète). Contactez l'administrateur.";

const MIGRATION_MISSING_PG_CODES = new Set(["42703", "42P10"]);

/**
 * Construit la réponse d'erreur pour un échec Supabase (lecture ou écriture).
 * Toujours un 500 : ce n'est jamais une faute du payload envoyé par le client.
 * Le détail technique (code, message Postgres) est loggé côté serveur
 * uniquement — jamais renvoyé au client.
 */
function databaseErrorResponse(context: string, error: { code?: string; message?: string } | null) {
  console.error(`[dofa/ingest] Erreur Supabase (${context}):`, error);

  if (error?.code && MIGRATION_MISSING_PG_CODES.has(error.code)) {
    console.error(
      `[dofa/ingest] Migration probablement manquante (code=${error.code}, contexte=${context}).`
    );
    return NextResponse.json({ error: MIGRATION_MISSING_MESSAGE }, { status: 500 });
  }

  return NextResponse.json({ error: GENERIC_DATABASE_ERROR_MESSAGE }, { status: 500 });
}

interface IngestRequestBody {
  teamId?: string;
  selectedTeamClNo?: number;
  selectedTeamNumber?: number;
  cpNo?: number;
  phase?: number;
  poule?: number;
  matches?: unknown;
}

function isValidRequestShape(
  body: IngestRequestBody
): body is Required<Pick<IngestRequestBody, "teamId" | "cpNo" | "phase" | "poule">> & {
  matches: unknown;
  selectedTeamClNo?: number;
  selectedTeamNumber?: number;
} {
  return (
    typeof body.teamId === "string" &&
    typeof body.cpNo === "number" &&
    typeof body.phase === "number" &&
    typeof body.poule === "number"
  );
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized();

  let body: IngestRequestBody;
  try {
    body = (await req.json()) as IngestRequestBody;
  } catch {
    return NextResponse.json({ error: GENERIC_INVALID_PAYLOAD_MESSAGE }, { status: 400 });
  }

  if (!isValidRequestShape(body)) {
    return NextResponse.json(
      { error: "teamId, cpNo, phase, poule sont requis." },
      { status: 400 }
    );
  }

  if (!(await isTeamCoach(user.id, body.teamId))) {
    return forbidden();
  }

  const triplet: DofaPouleRef = { cp_no: body.cpNo, phase: body.phase, poule: body.poule };
  const rawBody = JSON.stringify(body.matches ?? []);

  const validation = validateIngestPayload({ rawBody, triplet });
  if (!validation.ok) {
    // Détail complet loggé côté serveur uniquement — jamais renvoyé au client.
    console.error(
      `[dofa/ingest] Payload invalide (reason=${validation.reason}): ${validation.message}`
    );
    return NextResponse.json({ error: GENERIC_INVALID_PAYLOAD_MESSAGE }, { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: championship, error: championshipError } = await supabase
    .from("championships")
    .select("id, last_imported_at, dofa_cl_no, dofa_team_number")
    .eq("team_id", body.teamId)
    .eq("dofa_cp_no", body.cpNo)
    .eq("dofa_phase", body.phase)
    .maybeSingle();

  if (championshipError) {
    return databaseErrorResponse("lecture championnat", championshipError);
  }

  if (!championship) {
    return NextResponse.json(
      { error: "Championnat introuvable pour ce triplet de poule." },
      { status: 400 }
    );
  }

  if (championship.last_imported_at) {
    const elapsed = Date.now() - new Date(championship.last_imported_at as string).getTime();
    if (elapsed < RATE_LIMIT_WINDOW_MS) {
      return NextResponse.json(
        { error: "Un import a déjà eu lieu il y a moins de 60 secondes. Réessayez plus tard." },
        { status: 429 }
      );
    }
  }

  const championshipId = championship.id as string;

  let result;
  try {
    result = await ingestValidatedMatches({
      supabase,
      championshipId,
      teamId: body.teamId,
      championshipClNo: (championship.dofa_cl_no as number | null) ?? null,
      championshipTeamNumber: (championship.dofa_team_number as number | null) ?? null,
      selectedTeamClNo: body.selectedTeamClNo,
      selectedTeamNumber: body.selectedTeamNumber,
      matches: validation.matches,
      undatedCount: validation.undatedMatches.length,
      officialStandings: (body as Record<string, unknown>).officialStandings,
      actorId: user.id,
    });
  } catch (err) {
    return databaseErrorResponse("application de l'import", err as { code?: string; message?: string });
  }

  const { imported, updated, skipped, eventSync } = result;

  return NextResponse.json({
    imported,
    updated,
    skipped,
    /** Les matchs sans date ne sont ni dans l'agenda ni comptés comme importés. */
    undated: skipped > 0,
    source: "dofa_import",
    eventSync,
  });
}
