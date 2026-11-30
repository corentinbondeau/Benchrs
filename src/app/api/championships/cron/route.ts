import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateIngestPayload } from "@/lib/dofa/ingest-validation";
import { ingestValidatedMatches } from "@/lib/dofa/ingest-service";
import {
  fetchAllPouleMatchesServer,
  fetchPouleStandingsServer,
} from "@/lib/dofa/server-fetch";
import type { DofaPouleRef } from "@/lib/dofa/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/championships/cron — rafraîchissement hebdomadaire des poules.
 *
 * Chaque lundi, pour CHAQUE championnat dont le triplet DOFA est configuré,
 * on recharge l'intégralité de la poule depuis la FFF (via le micro-proxy
 * Scaleway, seule IP non bloquée) puis on applique les scores du week-end.
 *
 * - Authentifié par `CRON_SECRET` (Bearer envoyé automatiquement par Vercel).
 * - Un échec sur un championnat n'empêche pas les suivants (best effort).
 * - Aucun DELETE : on met uniquement à jour/ajoute (cf. ingest-service).
 *
 * Filtre optionnel `?teamId=<uuid>` pour ne rafraîchir qu'une équipe (utile
 * pour un test manuel protégé par le même secret).
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { searchParams } = new URL(req.url);
  const teamFilter = searchParams.get("teamId");

  let query = supabase
    .from("championships")
    .select("id, team_id, name, dofa_cp_no, dofa_phase, dofa_poule, dofa_cl_no, dofa_team_number")
    .not("dofa_cp_no", "is", null)
    .not("dofa_phase", "is", null)
    .not("dofa_poule", "is", null);

  if (teamFilter) {
    query = query.eq("team_id", teamFilter);
  }

  const { data: championships, error } = await query;

  if (error) {
    console.error("[championships/cron] lecture championnats:", error);
    return NextResponse.json(
      { error: "Impossible de lire les championnats" },
      { status: 500 }
    );
  }

  const results: Array<{
    championshipId: string;
    name: string;
    ok: boolean;
    imported?: number;
    updated?: number;
    skipped?: number;
    eventsCreated?: number;
    eventsUpdated?: number;
    standingsUpdated?: boolean;
    error?: string;
  }> = [];

  // Marge de sécurité sous `maxDuration=300` : on arrête proprement d'enchaîner
  // les poules plutôt que de laisser Vercel tuer la fonction en plein import.
  const startedAt = Date.now();
  const SOFT_DEADLINE_MS = 270_000;
  let notProcessed = 0;

  for (const c of championships ?? []) {
    if (Date.now() - startedAt > SOFT_DEADLINE_MS) {
      notProcessed += 1;
      continue;
    }

    const cpNo = c.dofa_cp_no as number;
    const phase = c.dofa_phase as number;
    const poule = c.dofa_poule as number;
    const triplet: DofaPouleRef = { cp_no: cpNo, phase, poule };

    try {
      const rawMatches = await fetchAllPouleMatchesServer(cpNo, phase, poule);

      const validation = validateIngestPayload({
        rawBody: JSON.stringify(rawMatches),
        triplet,
      });

      if (!validation.ok) {
        console.warn(
          `[championships/cron] ${c.name}: payload FFF non exploitable (reason=${validation.reason})`
        );
        results.push({
          championshipId: c.id as string,
          name: c.name as string,
          ok: false,
          error: `Payload FFF non exploitable (${validation.reason})`,
        });
        continue;
      }

      let officialStandings: unknown[] | undefined;
      try {
        officialStandings = await fetchPouleStandingsServer(cpNo, phase, poule);
      } catch (err) {
        console.warn(
          `[championships/cron] ${c.name}: classement officiel indisponible`,
          err instanceof Error ? err.message : err
        );
      }

      const result = await ingestValidatedMatches({
        supabase,
        championshipId: c.id as string,
        teamId: c.team_id as string,
        championshipClNo: (c.dofa_cl_no as number | null) ?? null,
        championshipTeamNumber: (c.dofa_team_number as number | null) ?? null,
        matches: validation.matches,
        undatedCount: validation.undatedMatches.length,
        officialStandings,
        actorId: null,
      });

      results.push({
        championshipId: c.id as string,
        name: c.name as string,
        ok: true,
        imported: result.imported,
        updated: result.updated,
        skipped: result.skipped,
        eventsCreated: result.eventSync.created,
        eventsUpdated: result.eventSync.updated,
        standingsUpdated: officialStandings !== undefined,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[championships/cron] ${c.name}: échec`, message);
      results.push({
        championshipId: c.id as string,
        name: c.name as string,
        ok: false,
        error: message,
      });
    }
  }

  return NextResponse.json({
    ranAt: new Date().toISOString(),
    total: results.length,
    succeeded: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    notProcessed,
    results,
  });
}
