"use client";

import { useEffect, useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useTeam } from "@/lib/team";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  ArrowLeft,
  Swords,
  Target,
  AlertTriangle,
  Minus,
  TrendingUp,
  Shield,
  Pencil,
  Check,
  Bell,
  Radio,
  Lock,
  PenLine,
  Share2,
  ClipboardList,
  Car,
  Heart,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ConvocationsDialog } from "@/components/ConvocationsDialog";
import { AnnouncementDialog } from "@/components/announcements/AnnouncementDialog";
import { EventCoachActions } from "@/components/EventCoachActions";
import {
  AttendanceLists,
  EventInfoCard,
  type MyPresenceInfo,
  type PlayerAttendanceRow,
} from "@/components/EventDetail";
import { ChildSwitcher } from "@/components/ChildSwitcher";
import { useSelectedChild } from "@/lib/useSelectedChild";
import { fetchTeamActivePlayers } from "@/lib/players";
import { logActivity } from "@/lib/activity";
import { saveAttendanceRow } from "@/lib/attendance";
import { authFetch } from "@/lib/api-client";
import { LiveMatchTracker } from "@/components/LiveMatchTracker";
import { MatchReportCard } from "@/components/match/MatchReportCard";
import { MatchAgenda } from "@/components/match/MatchAgenda";
import { DepartureNotifier } from "@/components/event/DepartureNotifier";
import { MatchAvailabilityCard } from "@/components/match/MatchAvailabilityCard";
import { MatchPoster } from "@/components/match/MatchPoster";
import { MatchFeedback } from "@/components/match/MatchFeedback";
import { PlayerRatings } from "@/components/match/PlayerRatings";
import { MatchMvpCard } from "@/components/match/MatchMvpCard";
import { MatchChecklist } from "@/components/match/MatchChecklist";
import { MatchPrepCard } from "@/components/match/MatchPrepCard";
import { SessionRpe } from "@/components/training/SessionRpe";
import { WeatherWidget } from "@/components/event/WeatherWidget";
import { TerrainImpraticable } from "@/components/event/TerrainImpraticable";
import { LockerPlaylist } from "@/components/event/LockerPlaylist";
import { RecoveryProtocolCard } from "@/components/match/RecoveryProtocolCard";
import { isEventLocked, isLockedForRole, CONVOCATION_LOCKED_MESSAGE, EVENT_LOCKED_MESSAGE, getEventDurationMinutes, isRpeFormOpen } from "@/lib/event-lock";
import { filterPresentPlayers } from "@/lib/stats/filterPresentPlayers";
import { computeMinutesPlayed, type Substitution, type RedCard } from "@/lib/stats/computeMinutesPlayed";
import { LineupEditor } from "@/components/lineup/LineupEditor";
import type {
  AttendanceStatus,
  Event,
  MatchStat,
  Formation,
  FormationData,
  MatchLineup,
  Profile,
} from "@/types";

type MatchEvent = Event & {
  meeting_time: string | null;
  convocations_sent_at?: string | null;
};

interface PlayerStat extends MatchStat {
  profile?: Profile;
}

interface LineupEntry extends MatchLineup {
  profile?: Profile;
}

interface StatsFormEntry {
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
}

const FORMATION_POSITIONS: Record<string, { x: number; y: number; label: string }[]> = {
  "4-3-3": [
    { x: 50, y: 90, label: "Gardien" },
    { x: 20, y: 72, label: "DG" },
    { x: 40, y: 75, label: "DC" },
    { x: 60, y: 75, label: "DC" },
    { x: 80, y: 72, label: "DD" },
    { x: 30, y: 52, label: "MDC" },
    { x: 50, y: 48, label: "MC" },
    { x: 70, y: 52, label: "MC" },
    { x: 20, y: 28, label: "AG" },
    { x: 50, y: 25, label: "BU" },
    { x: 80, y: 28, label: "AD" },
  ],
  "4-4-2": [
    { x: 50, y: 90, label: "Gardien" },
    { x: 20, y: 72, label: "DG" },
    { x: 40, y: 75, label: "DC" },
    { x: 60, y: 75, label: "DC" },
    { x: 80, y: 72, label: "DD" },
    { x: 20, y: 48, label: "MG" },
    { x: 40, y: 52, label: "MC" },
    { x: 60, y: 52, label: "MC" },
    { x: 80, y: 48, label: "MD" },
    { x: 35, y: 25, label: "BU" },
    { x: 65, y: 25, label: "BU" },
  ],
};

function getResultColor(result: string | null) {
  if (result === "win") return "bg-green-100 text-green-700 border-green-200";
  if (result === "loss") return "bg-red-100 text-red-700 border-red-200";
  if (result === "draw") return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-blue-100 text-blue-700 border-blue-200";
}

function getResultLabel(result: string | null) {
  if (result === "win") return "Victoire";
  if (result === "loss") return "Défaite";
  if (result === "draw") return "Nul";
  return "—";
}

export default function MatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { currentTeam, userRole } = useTeam();
  const isCoach = userRole === "coach" || userRole === "owner";
  const matchId = params.id as string;

  const [match, setMatch] = useState<MatchEvent | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStat[]>([]);
  const [formation, setFormation] = useState<Formation | null>(null);
  const [lineups, setLineups] = useState<LineupEntry[]>([]);
  const [allPlayers, setAllPlayers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [posterOpen, setPosterOpen] = useState(false);
  const [editingStats, setEditingStats] = useState(false);
  const [statsForm, setStatsForm] = useState<Record<string, StatsFormEntry>>({});
  const [savingStats, setSavingStats] = useState(false);
  const [editingScore, setEditingScore] = useState(false);
  const [scoreUs, setScoreUs] = useState<string>("");
  const [scoreThem, setScoreThem] = useState<string>("");
  const [matchResult, setMatchResult] = useState<string>("");
  const [matchPlayers, setMatchPlayers] = useState<PlayerAttendanceRow[]>([]);
  const [parentLinks, setParentLinks] = useState<{ parent_id: string; student_id: string }[]>([]);
  const { children: myChildren, selectedChildId: childId, setChild: setChildId } = useSelectedChild(currentTeam?.id);

  const presentPlayers = useMemo(() => {
    type LocalProfile = { id: string; [key: string]: unknown };
    type LocalAttRow = { profile: LocalProfile; status: "present" | "late" | "absent" | "excused" | "pending" | null };
    return filterPresentPlayers(
      allPlayers as unknown as LocalProfile[],
      matchPlayers as unknown as LocalAttRow[]
    ) as unknown as import("@/types").Profile[];
  }, [allPlayers, matchPlayers]);
  const [convDialogOpen, setConvDialogOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [liveNow, setLiveNow] = useState(() => Date.now());
  const [liveToken, setLiveToken] = useState<string | null>(null);
  const [matchSubstitutions, setMatchSubstitutions] = useState<Substitution[]>([]);
  const [matchRedCards, setMatchRedCards] = useState<RedCard[]>([]);
  const [halfDuration, setHalfDuration] = useState(45);
  const [matchFormat, setMatchFormat] = useState(11);

  const liveOpenAt = match?.event_date
    ? new Date(match.event_date).getTime() - 30 * 60 * 1000
    : null;

  async function shareLiveScore() {
    const res = await authFetch("/api/matches/live-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: matchId }),
    });
    if (!res.ok) {
      toast.error("Impossible de générer le lien de score live");
      return;
    }
    const { liveToken: token } = (await res.json()) as { liveToken: string };
    setLiveToken(token);
    const liveUrl = `${window.location.origin}/live/${matchId}?token=${token}`;

    // Message personnalisé avec le contexte du match
    const opponent = match?.opponent || match?.title || "Match";
    const matchDate = match?.event_date
      ? new Date(match.event_date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
      : "";
    const scoreText = match?.score_us != null && match?.score_them != null
      ? `\n⚽ Score actuel : ${match.score_us} - ${match.score_them}`
      : "";
    const teamName = currentTeam?.name || "";
    const shareText = `🏟️ ${teamName} vs ${opponent}${matchDate ? `\n📅 ${matchDate}` : ""}${scoreText}\n\nSuis le match en direct sur Benchrs 👇\n${liveUrl}`;

    if (navigator.share) {
      try {
        // Ne pas passer url séparément — WhatsApp ignore text quand url est présent
        await navigator.share({
          title: `${teamName} vs ${opponent} — Match en direct`,
          text: shareText,
        });
        return;
      } catch {
        // partage annulé → fallback copie
      }
    }
    await navigator.clipboard.writeText(shareText);
    toast.success("Lien de score live copié");
  }

  useEffect(() => {
    if (liveOpenAt === null || liveOpenAt <= liveNow) return;
    const t = setTimeout(() => setLiveNow(Date.now()), liveOpenAt - liveNow);
    return () => clearTimeout(t);
  }, [liveOpenAt, liveNow]);

  const liveReady = liveOpenAt !== null && liveOpenAt <= liveNow;

  useEffect(() => {
    if (!currentTeam) return;
    const supabase = createClient();
    const team = currentTeam;

    async function fetchMatchData() {
      const [matchRes, statsRes, formRes, lineupsRes, playersRes, attRes, parentLinksRes, subEventsRes, teamSettingsRes] = await Promise.all([
        supabase
          .from("events")
          .select("*")
          .eq("id", matchId)
          .eq("team_id", team.id)
          .single(),
        supabase
          .from("match_stats")
          .select("*, profile:profiles!match_stats_player_id_fkey(id, first_name, last_name, shirt_number, position)")
          .eq("event_id", matchId)
          .eq("team_id", team.id),
        supabase
          .from("formations")
          .select("*")
          .eq("event_id", matchId)
          .eq("team_id", team.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("match_lineups")
          .select("*, profile:profiles!match_lineups_player_id_fkey(id, first_name, last_name, shirt_number, position)")
          .eq("event_id", matchId)
          .eq("team_id", team.id),
        fetchTeamActivePlayers(team.id),
        supabase
          .from("attendances")
          .select("id, user_id, status, absence_reason")
          .eq("event_id", matchId)
          .eq("team_id", team.id),
        supabase
          .from("parent_student")
          .select("parent_id, student_id")
          .eq("team_id", team.id),
        supabase
          .from("match_events")
          .select("event_type, player_id, related_player_id, minute")
          .eq("event_id", matchId)
          .eq("team_id", team.id)
          .in("event_type", ["substitution", "red_card"]),
        supabase
          .from("team_settings")
          .select("half_duration, match_format")
          .eq("team_id", team.id)
          .maybeSingle(),
      ]);

      setMatch(matchRes.data as MatchEvent | null);
      setPlayerStats((statsRes.data as PlayerStat[]) || []);
      setFormation(formRes.data as Formation | null);
      setLineups((lineupsRes.data as LineupEntry[]) || []);
      setAllPlayers(playersRes);
      setParentLinks((parentLinksRes.data as { parent_id: string; student_id: string }[]) || []);
      setHalfDuration((teamSettingsRes.data as { half_duration?: number } | null)?.half_duration ?? 45);
      setMatchFormat((teamSettingsRes.data as { match_format?: number } | null)?.match_format ?? 11);

      const rawEvents = (subEventsRes.data || []) as {
        event_type: string;
        player_id: string | null;
        related_player_id: string | null;
        minute: number | null;
      }[];
      const subs: Substitution[] = rawEvents
        .filter((s) => s.event_type === "substitution" && s.player_id && s.related_player_id && s.minute != null)
        .map((s) => ({
          playerOut: s.player_id as string,
          playerIn: s.related_player_id as string,
          minute: s.minute as number,
        }));
      setMatchSubstitutions(subs);
      // Cartons rouges : le temps de jeu du joueur s'arrête à la minute de
      // l'expulsion et il ne peut plus être réintégré par un changement.
      const reds: RedCard[] = rawEvents
        .filter((s) => s.event_type === "red_card" && s.player_id)
        .map((s) => ({ playerId: s.player_id as string, minute: s.minute }));
      setMatchRedCards(reds);

      const atts = (attRes.data || []) as { id: string; user_id: string; status: string; absence_reason: string | null }[];
      const allP = playersRes;
      const merged: PlayerAttendanceRow[] = allP.map((p) => {
        const att = atts.find((a) => a.user_id === p.id);
        return {
          profile: p,
          status: att ? (att.status as AttendanceStatus) : null,
          attendanceId: att ? att.id : null,
          absenceReason: att?.absence_reason ?? null,
        };
      });
      setMatchPlayers(merged);

      setLoading(false);
    }

    fetchMatchData();
  }, [matchId, currentTeam, isCoach, user?.id, userRole]);

  // Rechargement ciblé de formation + match_lineups après une sauvegarde depuis
  // <LineupEditor> (carte « Composition »), pour garder la carte read-only et les
  // dérivés starters/subs cohérents (§7D du lot 7).
  async function reloadLineupData() {
    if (!currentTeam) return;
    const supabase = createClient();
    const [formRes, lineupsRes] = await Promise.all([
      supabase
        .from("formations")
        .select("*")
        .eq("event_id", matchId)
        .eq("team_id", currentTeam.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("match_lineups")
        .select("*, profile:profiles!match_lineups_player_id_fkey(id, first_name, last_name, shirt_number, position)")
        .eq("event_id", matchId)
        .eq("team_id", currentTeam.id),
    ]);
    setFormation(formRes.data as Formation | null);
    setLineups((lineupsRes.data as LineupEntry[]) || []);
  }

  if (!currentTeam) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Chargement de l&apos;équipe...</p>
      </div>
    );
  }

  async function refreshPlayerStats() {
    const supabase = createClient();
    const { data } = await supabase
      .from("match_stats")
      .select("*, profile:profiles!match_stats_player_id_fkey(id, first_name, last_name, shirt_number, position)")
      .eq("event_id", matchId)
      .eq("team_id", currentTeam!.id);
    if (data) {
      setPlayerStats((data as PlayerStat[]) || []);
    }
  }

  function initStatsForm() {
    // Calculer les minutes si le match a démarré et qu'elles ne sont pas en base
    let minutesMap = new Map<string, number>();
    let hasLineup = false;
    if (match?.match_started_at) {
      const fdData = formation?.formation_data as FormationData | null;
      const lineupStarters = (fdData?.positions || [])
        .map((p) => p.player_id)
        .filter((id): id is string => Boolean(id));
      hasLineup = lineupStarters.length > 0;

      const subInIds = new Set(matchSubstitutions.map((s) => s.playerIn));
      // Si la composition est renseignée : les titulaires réels démarrent à 0,
      // les remplaçants du banc n'apparaissent pas => 0 minute sauf entrée.
      // Sinon fallback : tous les présents sauf les entrants (composition absente).
      const starterIds = hasLineup
        ? lineupStarters
        : presentPlayers.map((p) => p.id).filter((id) => !subInIds.has(id));
      minutesMap = computeMinutesPlayed(
        match.match_started_at,
        match.match_ended_at ?? null,
        matchSubstitutions,
        starterIds,
        undefined,
        match.match_halftime_at ?? null,
        match.match_resumed_at ?? null,
        halfDuration,
        matchRedCards
      );
    }

    const form: Record<string, StatsFormEntry> = {};

    for (const p of presentPlayers) {
      const existing = playerStats.find((s) => s.player_id === p.id);
      const computed = minutesMap.get(p.id);
      // Composition renseignée → un joueur hors map est resté sur le banc :
      // on écrase l'ancienne valeur en base par 0 plutôt que de la conserver.
      let minutes = computed ?? existing?.minutes_played ?? 0;
      if (hasLineup && computed === undefined) minutes = 0;
      form[p.id] = {
        goals: existing?.goals || 0,
        assists: existing?.assists || 0,
        yellow_cards: existing?.yellow_cards || 0,
        red_cards: existing?.red_cards || 0,
        minutes_played: minutes,
      };
    }

    setStatsForm(form);
    setEditingStats(true);
  }

  async function saveStats() {
    setSavingStats(true);
    const supabase = createClient();

    for (const [playerId, stats] of Object.entries(statsForm)) {
      const existing = playerStats.find((s) => s.player_id === playerId);
      const hasData = stats.goals > 0 || stats.assists > 0 || stats.yellow_cards > 0 || stats.red_cards > 0 || stats.minutes_played > 0;

      if (existing) {
        if (hasData) {
          await supabase
            .from("match_stats")
            .update({
              goals: stats.goals,
              assists: stats.assists,
              yellow_cards: stats.yellow_cards,
              red_cards: stats.red_cards,
              minutes_played: stats.minutes_played,
            })
            .eq("id", existing.id);
        } else {
          await supabase.from("match_stats").delete().eq("id", existing.id);
        }
      } else if (hasData) {
        await supabase.from("match_stats").insert({
          event_id: matchId,
          player_id: playerId,
          team_id: currentTeam!.id,
          goals: stats.goals,
          assists: stats.assists,
          yellow_cards: stats.yellow_cards,
          red_cards: stats.red_cards,
          minutes_played: stats.minutes_played,
        });
      }
    }

    const { data: refreshed } = await supabase
      .from("match_stats")
      .select("*, profile:profiles!match_stats_player_id_fkey(id, first_name, last_name, shirt_number, position)")
      .eq("event_id", matchId)
      .eq("team_id", currentTeam!.id);

    setPlayerStats((refreshed as PlayerStat[]) || []);
    setEditingStats(false);
    setSavingStats(false);
    toast.success("Stats enregistrées");
  }

  function updateStatField(playerId: string, field: keyof StatsFormEntry, value: number) {
    setStatsForm((prev) => ({
      ...prev,
      [playerId]: { ...prev[playerId], [field]: Math.max(0, value) },
    }));
  }

  function initScoreForm() {
    setScoreUs(match?.score_us?.toString() ?? "");
    setScoreThem(match?.score_them?.toString() ?? "");
    setMatchResult(match?.match_result ?? "");
    setEditingScore(true);
  }

  async function saveScore() {
    const us = scoreUs === "" ? null : parseInt(scoreUs);
    const them = scoreThem === "" ? null : parseInt(scoreThem);

    let result = matchResult;
    if (us !== null && them !== null) {
      if (us > them) result = "win";
      else if (us < them) result = "loss";
      else result = "draw";
    }

    const supabase = createClient();
    const { error } = await supabase
      .from("events")
      .update({
        score_us: us,
        score_them: them,
        match_result: result || null,
        ...(us !== null && them !== null ? { status: "completed" } : {}),
      })
      .eq("id", matchId);

    if (error) {
      toast.error("Erreur lors de la sauvegarde");
      return;
    }

    setMatch((prev) => prev ? {
      ...prev,
      score_us: us,
      score_them: them,
      match_result: result as "win" | "loss" | "draw" | null,
      ...(us !== null && them !== null ? { status: "completed" } : {}),
    } : prev);
    setEditingScore(false);
    toast.success("Score mis à jour");

    if (us !== null && them !== null && currentTeam) {
      const resultLabel =
        result === "win" ? "victoire" : result === "loss" ? "défaite" : "nul";
      await logActivity({
        teamId: currentTeam.id,
        clubId: currentTeam.club_id,
        userId: user?.id,
        actionType: "match.score",
        description: `Score enregistré : ${us}-${them} (${resultLabel})${match?.opponent ? ` vs ${match.opponent}` : ""}`,
        metadata: { eventId: matchId, scoreUs: us, scoreThem: them, result },
      });
    }
  }

  function getPlayerProfile(playerId: string): Profile | undefined {
    return allPlayers.find((p) => p.id === playerId);
  }

  async function updateMatchAttendance(userId: string, status: AttendanceStatus, reason?: string) {
    if (isLockedForRole(match?.event_date, match?.end_date, isCoach)) {
      toast.error(CONVOCATION_LOCKED_MESSAGE);
      return;
    }
    const existing = matchPlayers.find((p) => p.profile.id === userId);

    // Optimiste : l'état local change AVANT l'écriture pour que le bouton
    // « Ma présence » reste coloré immédiatement (statut choisi).
    setMatchPlayers((prev) =>
      prev.map((p) =>
        p.profile.id === userId
          ? { ...p, status, attendanceId: p.attendanceId || "new", absenceReason: reason || null }
          : p
      )
    );

    await saveAttendanceRow({
      eventId: matchId,
      userId,
      teamId: currentTeam!.id,
      status,
      reason,
      attendanceId: existing?.attendanceId ?? null,
    });

    toast.success(
      status === "present"
        ? "Présence enregistrée"
        : status === "late"
          ? "Retard enregistré"
          : status === "excused"
            ? "Excuse enregistrée"
            : "Absence enregistrée"
    );

    const playerName = getPlayerProfile(userId)?.first_name || "Un joueur";
    const statusLabel =
      status === "present" ? "présent" : status === "late" ? "en retard" : status === "excused" ? "excusé" : "absent";
    await logActivity({
      teamId: currentTeam!.id,
      clubId: currentTeam!.club_id,
      userId: user?.id,
      actionType: "attendance.update",
      description: `${playerName} marqué ${statusLabel}${match?.opponent ? ` vs ${match.opponent}` : ""}`,
      metadata: { eventId: matchId, userId, status },
    });
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-32 animate-pulse rounded bg-muted" />
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-muted-foreground">
          Match introuvable
        </div>
      </div>
    );
  }

  const matchDate = new Date(match.event_date);
  const matchIsOver = match.status === "completed";
  const eventIsLocked = isLockedForRole(match?.event_date, match?.end_date, isCoach);
  const fd = formation?.formation_data as FormationData | null;
  const positions = fd?.positions || [];
  const captainId = fd?.captain_id;
  const starterIds = positions.map((p) => p.player_id).filter((id): id is string => Boolean(id));
  const benchIds = (fd?.bench || []).filter((id): id is string => Boolean(id));

  const statsWithProfiles = playerStats.map((ps) => ({
    ...ps,
    profile: ps.profile || getPlayerProfile(ps.player_id),
  }));

  const formEntries = Object.entries(statsForm).map(([playerId, stats]) => ({
    playerId,
    stats,
    profile: getPlayerProfile(playerId),
  })).filter((e) => e.profile);

  formEntries.sort((a, b) => (a.profile?.shirt_number ?? 999) - (b.profile?.shirt_number ?? 999));

  let myPresence: MyPresenceInfo | undefined;
  if (!isCoach && user?.id) {
    // Un joueur ne peut répondre que s'il a une convocation (ligne attendances existante).
    if (userRole === "player") {
      const me = matchPlayers.find((p) => p.profile.id === user.id && !!p.attendanceId);
      if (me) {
        myPresence = {
          label: "Ma présence",
          playerId: me.profile.id,
          status: me.status,
        };
      }
    } else if (userRole === "parent" && childId) {
      const child = matchPlayers.find((p) => p.profile.id === childId && !!p.attendanceId);
      if (child) {
        myPresence = {
          label: `Présence de ${child.profile.first_name}`,
          playerId: child.profile.id,
          status: child.status,
        };
      }
    }
  }

  return (
    <div className="section-gap">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="-ml-2">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Retour
      </Button>

      {/* Match Header */}
      <div className="rounded-xl bg-[var(--color-navy)] text-white p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex items-center gap-2">
                <Badge className={getResultColor(match.match_result)}>
                  {getResultLabel(match.match_result)}
                </Badge>
              </div>
              <h1 className="text-2xl font-bold break-words">{match.title}</h1>
              {match.opponent && (
                <p className="text-white/80 text-lg break-words">vs {match.opponent}</p>
              )}
              {match.type === "match" && match.is_home === true && (
                <span className="inline-flex items-center rounded-full border border-emerald-300/40 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  Domicile
                </span>
              )}
              {match.type === "match" && match.is_home === false && (
                <span className="inline-flex items-center rounded-full border border-orange-300/40 bg-orange-400/10 px-2.5 py-0.5 text-xs font-medium text-orange-300">
                  Extérieur
                </span>
              )}
              {isCoach && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setConvDialogOpen(true)}
                  >
                    <Bell className="h-3.5 w-3.5 mr-1" />
                    Convoquer
                  </Button>
                  <Link
                    href={`/matches/${matchId}/feuille`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/40 px-3 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    Feuille de match
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white/40 text-white hover:bg-white/10 hover:text-white"
                    onClick={() => setAnnouncementOpen(true)}
                  >
                    <PenLine className="h-3.5 w-3.5 mr-1" />
                    Annonce IA
                  </Button>
                  <EventCoachActions
                    event={match}
                    isMatch={true}
                    onSaved={(updated) => setMatch(updated)}
                  />
                  <TerrainImpraticable
                    event={match}
                    teamId={currentTeam.id}
                    isCoach={isCoach}
                    url={`/matches/${matchId}`}
                  />
                </div>
              )}
              {!isCoach && (
                <Link
                  href={`/matches/${matchId}/feuille`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/40 px-3 text-xs font-medium text-white hover:bg-white/10"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Feuille de match
                </Link>
              )}
            </div>
            {match.score_us !== null && match.score_them !== null && (
              <div className="text-center shrink-0">
                <div className="inline-flex items-center gap-2 sm:gap-3 rounded-xl bg-white/20 px-3 sm:px-6 py-3">
                  <span className="text-3xl sm:text-4xl font-bold tabular-nums">{match.score_us}</span>
                  <Minus className="h-6 w-6 text-white/60" />
                  <span className="text-3xl sm:text-4xl font-bold tabular-nums">{match.score_them}</span>
                </div>
                <button
                  onClick={() => setPosterOpen(true)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-gold)] px-3 py-1.5 text-xs font-bold text-[var(--color-navy)] transition-opacity hover:opacity-90"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Partager l&apos;affiche
                </button>
              </div>
            )}
          </div>
      </div>

      {/* Match en direct — visible dès 30 min avant le coup d'envoi */}
      {liveReady ? (
        <LiveMatchTracker
          eventId={matchId}
          teamId={currentTeam.id}
          players={presentPlayers}
          canEdit={isCoach || userRole === "parent"}
          isCoach={isCoach}
          userId={user?.id}
          eventTitle={match.title}
          startedAt={match.match_started_at ?? null}
          endedAt={match.match_ended_at ?? null}
          halftimeAt={match.match_halftime_at ?? null}
          resumedAt={match.match_resumed_at ?? null}
          starterIds={starterIds}
          benchIds={benchIds}
          onMatchUpdate={(patch) =>
            setMatch((prev) => (prev ? { ...prev, ...patch } : prev))
          }
          onStatsChange={refreshPlayerStats}
          halfDuration={halfDuration}
          onShareLive={shareLiveScore}
        />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Radio className="h-4 w-4 text-[var(--color-gold)]" />
              Match en direct
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Le suivi en direct sera disponible 30 minutes avant le début du match.
            </p>
          </CardContent>
        </Card>
      )}

      <DepartureNotifier
        eventId={matchId}
        teamId={currentTeam.id}
        isCoach={isCoach}
        location={match.location}
        url={`/matches/${matchId}`}
        departureAt={match.departure_notified_at ?? null}
        arrivalAt={match.arrival_notified_at ?? null}
        onSent={(kind, at) =>
          setMatch((prev) =>
            prev
              ? kind === "depart"
                ? { ...prev, departure_notified_at: at }
                : { ...prev, arrival_notified_at: at }
              : prev
          )
        }
      />

      {/* Commutateur d'enfant (parents multi-enfants) */}
      {userRole === "parent" && (
        <ChildSwitcher
          kids={myChildren}
          selectedChildId={childId}
          onSelect={setChildId}
        />
      )}

      {/* Raccourcis contextuels */}
      {isCoach && match.status !== "completed" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Link
            href="/carpooling"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            <Car className="h-4 w-4 text-muted-foreground shrink-0" />
            Covoiturage
          </Link>
          <Link
            href="/tactics"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            <Swords className="h-4 w-4 text-muted-foreground shrink-0" />
            Tactique
          </Link>
          <Link
            href="/attendance"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            <Users className="h-4 w-4 text-muted-foreground shrink-0" />
            Presences
          </Link>
          <Link
            href="/medical"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            <Heart className="h-4 w-4 text-muted-foreground shrink-0" />
            Infirmerie
          </Link>
        </div>
      )}

      {/* Partie 1 — Informations globales */}
      <EventInfoCard
        date={matchDate}
        endDate={match.end_date ? new Date(match.end_date) : null}
        meetingTime={match.meeting_time}
        location={match.location}
        isCoach={isCoach}
        myPresence={myPresence}
        convocationsSent={!!match?.convocations_sent_at}
        responseDeadline={match?.response_deadline}
        onRespond={myPresence ? (status, reason) => updateMatchAttendance(myPresence.playerId, status, reason) : undefined}
      />

      {/* Météo du jour J */}
      <WeatherWidget
        eventId={matchId}
        eventDate={match.event_date}
        latitude={match.latitude ?? null}
        longitude={match.longitude ?? null}
        location={match.location}
        isCoach={isCoach}
      />

      {/* Playlist de vestiaire */}
      <LockerPlaylist
        eventId={matchId}
        teamId={currentTeam.id}
        isCoach={isCoach}
        userId={user?.id ?? ""}
      />

       {/* Sondage de disponibilité avant match — Toujours visible pour permettre la réinitialisation */}
       {!matchIsOver && (
         <MatchAvailabilityCard
           eventId={matchId}
           teamId={currentTeam.id}
           isCoach={isCoach}
           childPlayerId={childId ?? undefined}
           eventDate={match.event_date}
           endDate={match.end_date}
           convocationsSent={!!match?.convocations_sent_at}
         />
       )}

      {/* Préparation d'avant-match (plan de jeu + dossier PDF) */}
      <MatchPrepCard eventId={matchId} teamId={currentTeam.id} isCoach={isCoach} />

      {/* Checklist avant-match */}
      {!matchIsOver && (
        <MatchChecklist
          eventId={matchId}
          teamId={currentTeam.id}
          isCoach={isCoach}
          myPlayerId={userRole === "player" ? (user?.id ?? null) : childId}
        />
      )}

      {/* Score Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Swords className="h-4 w-4 text-[var(--color-gold)]" />
              Score
            </CardTitle>
            {isCoach && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={shareLiveScore}
                  className="bg-red-50 border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
                >
                  <Radio className="h-3.5 w-3.5 mr-1" />
                  {liveToken ? "Lien copié ✓" : "Partager le score live"}
                </Button>
                {editingScore ? (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditingScore(false)}>
                      Annuler
                    </Button>
                    <Button
                      size="sm"
                      className="bg-[var(--color-primary-blue)] text-white"
                      onClick={saveScore}
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Enregistrer
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={initScoreForm}>
                    <Pencil className="h-3.5 w-3.5 mr-1" />
                    Modifier
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {editingScore ? (
            <div className="flex items-center justify-center gap-4">
              <div className="flex flex-col items-center gap-1">
                <Label className="text-xs text-muted-foreground">Nous</Label>
                <Input
                  type="number"
                  min={0}
                  value={scoreUs}
                  onChange={(e) => setScoreUs(e.target.value)}
                  className="h-12 w-20 text-center text-xl font-bold"
                  placeholder="—"
                />
              </div>
              <Minus className="h-6 w-6 text-muted-foreground mt-5" />
              <div className="flex flex-col items-center gap-1">
                <Label className="text-xs text-muted-foreground">Eux</Label>
                <Input
                  type="number"
                  min={0}
                  value={scoreThem}
                  onChange={(e) => setScoreThem(e.target.value)}
                  className="h-12 w-20 text-center text-xl font-bold"
                  placeholder="—"
                />
              </div>
            </div>
          ) : match.score_us !== null && match.score_them !== null ? (
            <div className="flex items-center justify-center gap-6">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">Nous</p>
                <span className="text-4xl font-bold">{match.score_us}</span>
              </div>
              <Minus className="h-6 w-6 text-muted-foreground" />
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">Eux</p>
                <span className="text-4xl font-bold">{match.score_them}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-2">
              Aucun score enregistré
            </p>
          )}
        </CardContent>
      </Card>

      {/* Compte-rendu IA / manuel */}
      <MatchReportCard
        matchId={matchId}
        teamId={currentTeam.id}
        isCoach={isCoach}
        hasData={match.score_us !== null && match.score_them !== null}
      />

      {/* Ordre du jour du match */}
      <MatchAgenda eventId={matchId} teamId={currentTeam.id} isCoach={isCoach} />

      {/* Notes entre joueurs et parents / Joueur du match — après le match uniquement */}
      {matchIsOver ? (
        <>
          <PlayerRatings
            eventId={matchId}
            teamId={currentTeam.id}
            userId={user?.id ?? ""}
            childPlayerId={childId ?? undefined}
            presentPlayers={matchPlayers
              .filter((p) => p.status === "present" || p.status === "late")
              .map((p) => ({
                id: p.profile.id,
                first_name: p.profile.first_name,
                last_name: p.profile.last_name,
              }))}
          />

          {/* Joueur du match (MVP) */}
          <MatchMvpCard
            eventId={matchId}
            teamId={currentTeam.id}
            userId={user?.id ?? ""}
            childPlayerId={childId ?? undefined}
            presentPlayers={matchPlayers
              .filter((p) => p.status === "present" || p.status === "late")
              .map((p) => ({
                id: p.profile.id,
                first_name: p.profile.first_name,
                last_name: p.profile.last_name,
              }))}
            convokedPlayers={matchPlayers
              .filter((p) => p.attendanceId !== null)
              .map((p) => ({
                id: p.profile.id,
                first_name: p.profile.first_name,
                last_name: p.profile.last_name,
              }))}
          />
        </>
      ) : (
        <Card>
          <CardContent className="py-6 text-center">
            <Lock className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Les notes et le vote du joueur du match seront disponibles une fois le match terminé.
            </p>
          </CardContent>
        </Card>
      )}

      {isCoach && !eventIsLocked ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--color-royal)]" />
              Composition
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LineupEditor
              eventId={matchId}
              teamId={currentTeam.id}
              userId={user?.id ?? ""}
              isCoach
              showEventPicker={false}
              showFormationPicker
              onSaved={() => {
                reloadLineupData();
              }}
              matchFormat={matchFormat}
            />
          </CardContent>
        </Card>
      ) : formation?.visibility === "coach" && !isCoach ? (
        positions.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--color-royal)]" />
                Composition
              </CardTitle>
            </CardHeader>
            <CardContent className="py-6 text-center">
              <Lock className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                La composition n&apos;est visible que par les coachs.
              </p>
            </CardContent>
          </Card>
        )
      ) : (
        positions.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--color-royal)]" />
                Composition — {formation?.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isCoach && eventIsLocked && (
                <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="h-4 w-4 shrink-0" />
                  {EVENT_LOCKED_MESSAGE}
                </p>
              )}
              <div className="mx-auto max-w-xs">
                <div className="relative aspect-[2/3] rounded-lg bg-green-700 overflow-hidden">
                  <div
                    className="absolute inset-0 pointer-events-none overflow-hidden"
                    style={{
                      backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 40px, transparent 40px, transparent 80px)",
                    }}
                  />
                  <svg viewBox="0 0 300 450" className="absolute inset-0 h-full w-full pointer-events-none" preserveAspectRatio="none">
                    <rect x="8" y="8" width="284" height="434" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" rx="2" />
                    <line x1="8" y1="225" x2="292" y2="225" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                    <circle cx="150" cy="225" r="50" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                    <circle cx="150" cy="225" r="3" fill="rgba(255,255,255,0.5)" />
                    <rect x="75" y="8" width="150" height="80" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                    <rect x="75" y="362" width="150" height="80" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                  </svg>
                  {positions.map((pos, i) => {
                    const pid = pos.player_id;
                    const player = lineups.find((l) => l.player_id === pid)?.profile;
                    const isCapt = captainId === pid;
                    return (
                      <div
                        key={i}
                        className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                      >
                        <div className={`flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold shadow-lg ${
                          isCapt
                            ? "bg-yellow-400 text-black ring-2 ring-yellow-300"
                            : "bg-[var(--color-royal)] text-white"
                        }`}>
                          {player?.shirt_number ?? "?"}
                        </div>
                        <span className="mt-0.5 text-[8px] font-medium text-white/80 text-center max-w-[60px] truncate drop-shadow">
                          {player ? `${player.first_name.charAt(0)}. ${player.last_name}` : pos.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      )}

      {/* Player Stats — full width */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--color-gold)]" />
              Stats du match
            </CardTitle>
            {isCoach && (
              editingStats ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setEditingStats(false)}>
                    Annuler
                  </Button>
                  <Button
                    size="sm"
                    className="bg-[var(--color-primary-blue)] text-white"
                    onClick={saveStats}
                    disabled={savingStats}
                  >
                    <Check className="h-3.5 w-3.5 mr-1" />
                    {savingStats ? "..." : "Enregistrer"}
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={initStatsForm}>
                  <Pencil className="h-3.5 w-3.5 mr-1" />
                  Saisir les stats
                </Button>
              )
            )}
          </div>
        </CardHeader>
        <CardContent>
          {editingStats ? (
            <div className="space-y-1">
              {formEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Aucun joueur actif dans l&apos;équipe.
                </p>
              ) : (
                <>
                  <div className="hidden md:grid md:grid-cols-[140px_1fr_1fr_1fr_1fr_1fr] gap-2 px-3 pb-1 text-xs text-muted-foreground font-medium border-b">
                    <span>Joueur</span>
                    <span className="text-center">Buts</span>
                    <span className="text-center">Passes</span>
                    <span className="text-center text-yellow-500">Jaunes</span>
                    <span className="text-center text-red-500">Rouges</span>
                    <span className="text-center">Minutes</span>
                  </div>
                  {formEntries.map(({ playerId, stats, profile }) => (
                    <div key={playerId} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center gap-2 w-full md:w-[140px] md:shrink-0">
                        <span className="truncate text-sm font-medium min-w-0">{profile?.first_name} {profile?.last_name}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-2 w-full">
                        <div className="flex flex-col items-center gap-0.5">
                          <Label className="text-[10px] text-muted-foreground">Buts</Label>
                          <Input
                            type="number"
                            min={0}
                            value={stats.goals}
                            onChange={(e) => updateStatField(playerId, "goals", parseInt(e.target.value) || 0)}
                            className="h-9 w-full text-center text-sm px-1"
                          />
                        </div>
                        <div className="flex flex-col items-center gap-0.5">
                          <Label className="text-[10px] text-muted-foreground">Passes</Label>
                          <Input
                            type="number"
                            min={0}
                            value={stats.assists}
                            onChange={(e) => updateStatField(playerId, "assists", parseInt(e.target.value) || 0)}
                            className="h-9 w-full text-center text-sm px-1"
                          />
                        </div>
                        <div className="flex flex-col items-center gap-0.5">
                          <Label className="text-[10px] text-yellow-500">Jaunes</Label>
                          <Input
                            type="number"
                            min={0}
                            max={2}
                            value={stats.yellow_cards}
                            onChange={(e) => updateStatField(playerId, "yellow_cards", parseInt(e.target.value) || 0)}
                            className="h-9 w-full text-center text-sm px-1"
                          />
                        </div>
                        <div className="flex flex-col items-center gap-0.5">
                          <Label className="text-[10px] text-red-500">Rouges</Label>
                          <Input
                            type="number"
                            min={0}
                            max={1}
                            value={stats.red_cards}
                            onChange={(e) => updateStatField(playerId, "red_cards", parseInt(e.target.value) || 0)}
                            className="h-9 w-full text-center text-sm px-1"
                          />
                        </div>
                        <div className="flex flex-col items-center gap-0.5">
                          <Label className="text-[10px] text-muted-foreground">Minutes</Label>
                          <Input
                            type="number"
                            min={0}
                            max={90}
                            value={stats.minutes_played}
                            onChange={(e) => updateStatField(playerId, "minutes_played", parseInt(e.target.value) || 0)}
                            className="h-9 w-full text-center text-sm px-1"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          ) : statsWithProfiles.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Aucune stats enregistrée
            </p>
          ) : (
            <ScrollArea className="w-full">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground border-b">
                    <th className="text-left py-2 pr-2 font-medium">Joueur</th>
                    <th className="text-center py-2 px-2 font-medium">
                      <span className="inline-flex items-center gap-0.5"><Target className="h-3 w-3" />Buts</span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium">
                      <span className="inline-flex items-center gap-0.5"><TrendingUp className="h-3 w-3" />Passes</span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium">
                      <span className="inline-flex items-center gap-0.5"><AlertTriangle className="h-3 w-3 text-yellow-500" /></span>
                    </th>
                    <th className="text-center py-2 px-2 font-medium">
                      <span className="inline-flex items-center gap-0.5"><AlertTriangle className="h-3 w-3 text-red-500" /></span>
                    </th>
                    <th className="text-center py-2 pl-2 font-medium">Min</th>
                  </tr>
                </thead>
                <tbody>
                  {statsWithProfiles.map((ps) => {
                    const p = ps.profile;
                    return (
                      <tr key={ps.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm">{p?.first_name} {p?.last_name}</span>
                          </div>
                        </td>
                        <td className="text-center py-2.5 px-2 text-sm font-bold">{ps.goals || "-"}</td>
                        <td className="text-center py-2.5 px-2 text-sm">{ps.assists || "-"}</td>
                        <td className="text-center py-2.5 px-2 text-sm">
                          {ps.yellow_cards ? <span className="inline-block h-3.5 w-3 rounded-sm bg-yellow-400" /> : "-"}
                        </td>
                        <td className="text-center py-2.5 px-2 text-sm">
                          {ps.red_cards ? <span className="inline-block h-3.5 w-3 rounded-sm bg-red-500" /> : "-"}
                        </td>
                        <td className="text-center py-2.5 pl-2 text-sm text-muted-foreground">{ps.minutes_played || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Retour du coach — après le match uniquement */}
      {matchIsOver ? (
        <MatchFeedback
          matchId={matchId}
          teamId={currentTeam.id}
          isCoach={isCoach}
          userId={user?.id}
          players={allPlayers}
        />
      ) : null}

      {/* Routine de récupération post-match */}
      <RecoveryProtocolCard
        teamId={currentTeam.id}
        isCoach={isCoach}
        matchOver={matchIsOver}
        url={`/matches/${matchId}`}
      />

      {/* Partie 2 — Liste des présents et absents */}
      <AttendanceLists
        players={matchPlayers}
        isCoach={isCoach}
        convocationsSent={!!match?.convocations_sent_at}
        responseDeadline={match?.response_deadline}
        onUpdate={updateMatchAttendance}
        event={{
          id: match.id,
          title: match.title,
          type: match.type,
          event_date: match.event_date,
          end_date: match.end_date,
        }}
        teamId={currentTeam.id}
        parentLinks={parentLinks}
      />

      {/* Suivi de charge (RPE) */}
      <SessionRpe
        eventId={matchId}
        teamId={currentTeam.id}
        isCoach={isCoach}
        userId={user?.id}
        userRole={userRole}
        childId={childId}
        trainingOver={isRpeFormOpen(match.event_date, match.end_date, liveNow)}
        durationHint={getEventDurationMinutes(match.event_date, match.end_date) ?? 120}
      />

      {match && (
        <ConvocationsDialog
          event={match}
          open={convDialogOpen}
          onOpenChange={setConvDialogOpen}
        />
      )}

      {match && (
        <AnnouncementDialog
          open={announcementOpen}
          onOpenChange={setAnnouncementOpen}
          teamId={currentTeam.id}
          event={{
            id: match.id,
            eventType: match.type,
            title: match.title,
            meeting_time: match.meeting_time,
            location: match.location,
            opponent: match.opponent,
          }}
        />
      )}

      {currentTeam && (
        <MatchPoster
          eventId={matchId}
          teamId={currentTeam.id}
          open={posterOpen}
          onOpenChange={setPosterOpen}
        />
      )}
    </div>
  );
}
