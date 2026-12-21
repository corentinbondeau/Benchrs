import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MatchStatisticsDisplay, TeamStats, RecentMatch } from "@/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const teamId = body?.teamId as string | undefined;

    if (!teamId || !eventId) {
      return NextResponse.json({ error: "teamId et eventId requis" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Fetch le match courant
    const { data: event } = await admin
      .from("events")
      .select("*")
      .eq("id", eventId)
      .maybeSingle();

    if (!event) {
      return NextResponse.json({ loading: false, error: "Match non trouvé" });
    }

    // Fetch les matches de notre équipe pour stats
    const { data: ourMatches } = await admin
      .from("events")
      .select("*")
      .eq("team_id", teamId)
      .eq("type", "match")
      .order("event_date", { ascending: false })
      .limit(50);

    // Calcul stats notre équipe
    let our_team: TeamStats | undefined;
    let our_recent_matches: RecentMatch[] | undefined;

    if (ourMatches && ourMatches.length > 0) {
      let played = 0,
        won = 0,
        drawn = 0,
        lost = 0,
        gf = 0,
        ga = 0;

      ourMatches.forEach((m: any) => {
        if (m.result_we && m.result_them !== null) {
          played++;
          gf += m.result_we || 0;
          ga += m.result_them || 0;

          if (m.result_we > m.result_them) won++;
          else if (m.result_we === m.result_them) drawn++;
          else lost++;
        }
      });

      our_team = {
        points: won * 3 + drawn * 1,
        played,
        won,
        drawn,
        lost,
        goals_for: gf,
        goals_against: ga,
      };

      our_recent_matches = ourMatches
        .slice(0, 5)
        .filter((m: any) => m.result_we !== null && m.result_them !== null)
        .map((m: any) => {
          const our_score = m.result_we || 0;
          const their_score = m.result_them || 0;
          let result: "win" | "draw" | "loss" = "draw";
          if (our_score > their_score) result = "win";
          else if (our_score < their_score) result = "loss";

          return {
            date: m.event_date ? new Date(m.event_date).toLocaleDateString("fr-FR") : "?",
            opponent: m.opponent || "?",
            our_score,
            their_score,
            result,
          };
        });
    }

    // Fetch les matches contre cet adversaire
    let opponent: TeamStats | undefined;
    let opponent_recent_matches: RecentMatch[] | undefined;

    if (event.opponent) {
      const { data: opponentMatches } = await admin
        .from("events")
        .select("*")
        .eq("team_id", teamId)
        .eq("type", "match")
        .textSearch("opponent", event.opponent)
        .order("event_date", { ascending: false })
        .limit(50);

      if (opponentMatches && opponentMatches.length > 0) {
        let played = 0,
          won = 0,
          drawn = 0,
          lost = 0,
          gf = 0,
          ga = 0;

        opponentMatches.forEach((m: any) => {
          if (m.result_we !== null && m.result_them !== null) {
            played++;
            gf += m.result_we || 0;
            ga += m.result_them || 0;

            if (m.result_we > m.result_them) won++;
            else if (m.result_we === m.result_them) drawn++;
            else lost++;
          }
        });

        opponent = {
          points: won * 3 + drawn * 1,
          played,
          won,
          drawn,
          lost,
          goals_for: gf,
          goals_against: ga,
        };

        opponent_recent_matches = opponentMatches
          .slice(0, 5)
          .filter((m: any) => m.result_we !== null && m.result_them !== null)
          .map((m: any) => {
            const our_score = m.result_we || 0;
            const their_score = m.result_them || 0;
            let result: "win" | "draw" | "loss" = "draw";
            if (our_score > their_score) result = "win";
            else if (our_score < their_score) result = "loss";

            return {
              date: m.event_date ? new Date(m.event_date).toLocaleDateString("fr-FR") : "?",
              opponent: m.opponent || "?",
              our_score,
              their_score,
              result,
            };
          });
      }
    }

    const response: MatchStatisticsDisplay = {
      our_team,
      opponent,
      our_recent_matches,
      opponent_recent_matches,
      loading: false,
    };

    return NextResponse.json(response);
  } catch (e) {
    console.error("[stats] Error:", e);
    return NextResponse.json({ loading: false, error: "Erreur interne" }, { status: 500 });
  }
}
