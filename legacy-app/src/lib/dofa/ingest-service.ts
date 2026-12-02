import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { buildMatchUpserts } from "@/lib/dofa/persist-mapping";
import { planEventSync, type ExistingEventRecord } from "@/lib/dofa/event-sync";
import type { DofaMatch } from "@/lib/dofa/parse-matches";
import type { TeamIdentity } from "@/lib/dofa/types";

type AdminClient = ReturnType<typeof createAdminClient>;

export interface IngestEventSyncResult {
  created: number;
  updated: number;
  noop: number;
  conflict: number;
  skippedLocked: number;
  postponed: number;
  rescheduledResetAttendances: number;
  errors: number;
}

export interface IngestMatchesResult {
  imported: number;
  updated: number;
  skipped: number;
  eventSync: IngestEventSyncResult;
}

export interface IngestValidatedMatchesInput {
  supabase: AdminClient;
  championshipId: string;
  teamId: string;
  championshipClNo: number | null;
  championshipTeamNumber: number | null;
  selectedTeamClNo?: number;
  selectedTeamNumber?: number;
  matches: DofaMatch[];
  undatedCount: number;
  officialStandings?: unknown;
  actorId: string | null;
}

/**
 * Applique un lot de matchs DOFA déjà validé sur un championnat Benchrs.
 *
 * Logique partagée entre la route d'ingestion manuelle
 * (`/api/championships/dofa/ingest`, collage depuis la FFF) et le cron
 * hebdomadaire (`/api/championships/cron`, rafraîchissement automatique de
 * toute la poule). La validation du payload reste la responsabilité de
 * l'appelant (`validateIngestPayload`) : ici on ne reçoit que des matchs
 * déjà validés.
 *
 * ⚠️ Règle d'or : aucun DELETE. Un lot vide est un no-op strict.
 */
export async function ingestValidatedMatches(
  input: IngestValidatedMatchesInput
): Promise<IngestMatchesResult> {
  const { supabase, championshipId } = input;

  const { data: existingRows, error: existingRowsError } = await supabase
    .from("championship_standings")
    .select("dofa_ma_no, event_id, last_imported_kickoff, last_imported_location")
    .eq("championship_id", championshipId);

  if (existingRowsError) {
    throw existingRowsError;
  }

  const existingMaNos = new Set(
    (existingRows ?? []).map((row: { dofa_ma_no: number }) => row.dofa_ma_no)
  );

  const matchUpserts = buildMatchUpserts(input.matches, championshipId);

  let imported = 0;
  let updated = 0;
  const skipped = input.undatedCount;

  for (const match of input.matches) {
    if (existingMaNos.has(match.maNo)) {
      updated += 1;
    } else {
      imported += 1;
    }
  }

  if (matchUpserts.length > 0) {
    const { error: upsertError } = await supabase
      .from("championship_standings")
      .upsert(matchUpserts, { onConflict: "championship_id,dofa_ma_no" });

    if (upsertError) {
      throw upsertError;
    }
  }

  const standingRows = (existingRows ?? []) as Array<{
    dofa_ma_no: number;
    event_id: string | null;
    last_imported_kickoff: string | null;
    last_imported_location: string | null;
  }>;

  const linkedRows = standingRows.filter((row) => row.event_id);
  const eventIds = linkedRows.map((row) => row.event_id as string);

  let eventsById = new Map<
    string,
    { event_date: string | null; end_date: string | null; location: string | null }
  >();
  let eventIdsWithAttendances = new Set<string>();

  if (eventIds.length > 0) {
    try {
      const { data: eventRows } = await supabase
        .from("events")
        .select("id, event_date, end_date, location")
        .in("id", eventIds);

      eventsById = new Map(
        (eventRows ?? []).map(
          (e: {
            id: string;
            event_date: string | null;
            end_date: string | null;
            location: string | null;
          }) => [
            e.id,
            { event_date: e.event_date, end_date: e.end_date, location: e.location },
          ]
        )
      );

      const { data: attendanceRows } = await supabase
        .from("attendances")
        .select("event_id")
        .in("event_id", eventIds);

      eventIdsWithAttendances = new Set(
        (attendanceRows ?? []).map((a: { event_id: string }) => a.event_id)
      );
    } catch (err) {
      console.error("[ingest-service] Erreur lecture events/attendances (event-sync):", err);
    }
  }

  const existingEventRecords: ExistingEventRecord[] = linkedRows
    .map((row) => {
      const eventId = row.event_id as string;
      const event = eventsById.get(eventId);
      if (!event) return null;
      return {
        dofaMaNo: row.dofa_ma_no,
        eventId,
        eventDate: event.event_date,
        endDate: event.end_date,
        location: event.location,
        hasAttendances: eventIdsWithAttendances.has(eventId),
        lastImportedKickoff: row.last_imported_kickoff,
        lastImportedLocation: row.last_imported_location,
      };
    })
    .filter((r): r is ExistingEventRecord => r !== null);

  const coachTeam: TeamIdentity = {
    clNo: input.selectedTeamClNo ?? input.championshipClNo ?? 0,
    number: input.selectedTeamNumber ?? input.championshipTeamNumber ?? 0,
  };

  const plan = planEventSync(input.matches, existingEventRecords, Date.now(), coachTeam);

  const eventSync: IngestEventSyncResult = {
    created: 0,
    updated: 0,
    noop: 0,
    conflict: 0,
    skippedLocked: 0,
    postponed: 0,
    rescheduledResetAttendances: 0,
    errors: 0,
  };

  for (const action of plan) {
    try {
      switch (action.action) {
        case "create": {
          const { data: inserted, error: insertError } = await supabase
            .from("events")
            .insert({
              team_id: input.teamId,
              type: action.event.type,
              title: `Match vs ${action.event.opponent}`,
              event_date: action.event.event_date,
              opponent: action.event.opponent,
              location: action.event.location,
              is_home: action.event.is_home,
              created_by: input.actorId,
            })
            .select("id")
            .single();

          if (insertError || !inserted) {
            throw insertError ?? new Error("Insertion d'événement sans résultat");
          }

          await supabase
            .from("championship_standings")
            .update({
              event_id: (inserted as { id: string }).id,
              last_imported_kickoff: action.event.event_date,
              last_imported_location: action.event.location,
            })
            .eq("championship_id", championshipId)
            .eq("dofa_ma_no", action.maNo);

          eventSync.created += 1;
          break;
        }

        case "update": {
          if (Object.keys(action.changes).length > 0) {
            await supabase.from("events").update(action.changes).eq("id", action.eventId);
          }

          const standingsPatch: Record<string, unknown> = {};
          if (action.changes.event_date !== undefined) {
            standingsPatch.last_imported_kickoff = action.changes.event_date;
          }
          if (action.changes.location !== undefined) {
            standingsPatch.last_imported_location = action.changes.location;
          }
          if (Object.keys(standingsPatch).length > 0) {
            await supabase
              .from("championship_standings")
              .update(standingsPatch)
              .eq("championship_id", championshipId)
              .eq("dofa_ma_no", action.maNo);
          }

          eventSync.updated += 1;
          break;
        }

        case "reschedule-reset-attendances": {
          await supabase
            .from("events")
            .update({ event_date: action.changes.event_date })
            .eq("id", action.eventId);

          await supabase
            .from("attendances")
            .update({ status: "pending", absence_reason: null, responded_at: null })
            .eq("event_id", action.eventId);

          await supabase
            .from("championship_standings")
            .update({ last_imported_kickoff: action.changes.event_date })
            .eq("championship_id", championshipId)
            .eq("dofa_ma_no", action.maNo);

          eventSync.rescheduledResetAttendances += 1;
          break;
        }

        case "postpone": {
          eventSync.postponed += 1;
          break;
        }

        case "skip-locked": {
          eventSync.skippedLocked += 1;
          break;
        }

        case "conflict": {
          eventSync.conflict += 1;
          break;
        }

        case "noop": {
          eventSync.noop += 1;
          break;
        }
      }
    } catch (err) {
      console.error(
        `[ingest-service] Erreur event-sync (action=${action.action}, maNo=${action.maNo}):`,
        err
      );
      eventSync.errors += 1;
    }
  }

  await supabase
    .from("championships")
    .update({ last_imported_at: new Date().toISOString() })
    .eq("id", championshipId);

  if (input.officialStandings !== undefined) {
    await supabase
      .from("championships")
      .update({ official_standings: input.officialStandings })
      .eq("id", championshipId);
  }

  return { imported, updated, skipped, eventSync };
}
