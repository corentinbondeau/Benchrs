import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthUser, getUserTeamIds } from "@/lib/api-auth";

/**
 * POST /api/debug/championship
 * Debug endpoint pour voir les identifiants DOFA du championnat
 */
export async function POST(req: Request) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const teamIds = await getUserTeamIds(user.id);
    if (!teamIds.length) {
      return NextResponse.json({ error: "No team found" }, { status: 403 });
    }

    const supabase = createAdminClient();
    const teamId = teamIds[0];

    // Récupérer le championnat
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships?.length) {
      return NextResponse.json({ error: "No championship found" }, { status: 404 });
    }

    const championship = championships[0];

    return NextResponse.json({
      championship: {
        id: championship.id,
        name: championship.name,
        team_id: championship.team_id,
        dofa_cp_no: championship.dofa_cp_no,
        dofa_phase: championship.dofa_phase,
        dofa_poule: championship.dofa_poule,
        dofa_cl_no: championship.dofa_cl_no,
        has_dofa_identifiers: !!(championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule),
      },
    });
  } catch (error) {
    console.error("[debug/championship]", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
