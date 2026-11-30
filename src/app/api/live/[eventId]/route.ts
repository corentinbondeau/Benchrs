import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const url = new URL(req.url);
  const token = url.searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token manquant" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: event } = await admin
    .from("events")
    .select("id, team_id, title, opponent, location, event_date, status, score_us, score_them, match_started_at, match_ended_at, match_halftime_at, match_resumed_at, live_token, teams(name)")
    .eq("id", eventId)
    .maybeSingle();

  if (!event || !event.live_token || event.live_token !== token) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  }

  const teamRaw = event.teams as { name: string }[] | null;
  const team = teamRaw?.[0] ?? null;

  // Charger la durée de mi-temps configurée pour l'équipe
  const { data: settings } = await admin
    .from("team_settings")
    .select("half_duration")
    .eq("team_id", event.team_id)
    .maybeSingle();
  const halfDuration = (settings as { half_duration?: number } | null)?.half_duration ?? 45;

  // Charger les données enrichies du match en parallèle
  // ⚠️ `team_members` n'a PAS de FK vers `profiles` (user_id → auth.users) :
  // un embed `profiles!inner(...)` échoue silencieusement (data null) → tous
  // les joueurs tombaient sur « Inconnu ». On résout donc les profils en 2
  // requêtes (ids → profiles), et on inclut TOUS les joueurs référencés par
  // les events/stats/composition (joueurs temporaires, joueurs partis).
  const [eventsRes, membersRes, statsRes, lineupsRes, formationRes] = await Promise.all([
    admin
      .from("match_events")
      .select("event_type, player_id, related_player_id, minute, notes")
      .eq("event_id", eventId)
      .eq("team_id", event.team_id)
      .order("minute", { ascending: true, nullsFirst: false }),
    admin
      .from("team_members")
      .select("user_id")
      .eq("team_id", event.team_id)
      .eq("role", "player"),
    admin
      .from("match_stats")
      .select("player_id, goals, assists, yellow_cards, red_cards, minutes_played")
      .eq("event_id", eventId)
      .eq("team_id", event.team_id),
    admin
      .from("match_lineups")
      .select("player_id, position, is_starter")
      .eq("event_id", eventId)
      .eq("team_id", event.team_id),
    admin
      .from("formations")
      .select("visibility")
      .eq("event_id", eventId)
      .eq("team_id", event.team_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const events = eventsRes.data || [];
  const stats = statsRes.data || [];

  // Composition coach-only → non exposée sur la page publique
  const formationVisibility = (formationRes.data as { visibility?: string } | null)?.visibility ?? "team";
  const lineups = formationVisibility === "coach" ? [] : (lineupsRes.data || []);

  // Tous les profils à afficher : effectif joueur + tout joueur référencé par
  // un événement, une stat ou la composition.
  const playerIdSet = new Set<string>();
  for (const m of membersRes.data || []) {
    if (m.user_id) playerIdSet.add(m.user_id as string);
  }
  for (const ev of events) {
    if (ev.player_id) playerIdSet.add(ev.player_id as string);
    if (ev.related_player_id) playerIdSet.add(ev.related_player_id as string);
  }
  for (const s of stats) if (s.player_id) playerIdSet.add(s.player_id as string);
  for (const l of lineups) if (l.player_id) playerIdSet.add(l.player_id as string);

  let players: Array<{
    id: string;
    first_name: string;
    last_name: string;
    shirt_number: number | null;
  }> = [];
  if (playerIdSet.size > 0) {
    const { data: profileRows } = await admin
      .from("profiles")
      .select("id, first_name, last_name, shirt_number")
      .in("id", Array.from(playerIdSet));
    players = (profileRows || []).map((p) => ({
      id: p.id as string,
      first_name: (p.first_name as string) || "",
      last_name: (p.last_name as string) || "",
      shirt_number: (p.shirt_number as number | null) ?? null,
    }));
  }

  return NextResponse.json({
    id: event.id,
    teamName: team?.name ?? "Équipe",
    title: event.title || "Match",
    opponent: event.opponent,
    location: event.location,
    eventDate: event.event_date,
    status: event.status,
    scoreUs: event.score_us,
    scoreThem: event.score_them,
    startedAt: event.match_started_at,
    endedAt: event.match_ended_at,
    halftimeAt: event.match_halftime_at,
    resumedAt: event.match_resumed_at,
    halfDuration,
    events,
    players,
    stats,
    lineups,
  });
}
