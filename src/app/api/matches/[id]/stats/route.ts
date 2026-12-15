import { NextResponse } from "next/server";
import { getAuthUser, isTeamCoach } from "@/lib/api-auth";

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

    if (!teamId) {
      return NextResponse.json({ error: "teamId requis" }, { status: 400 });
    }

    // Pour now, retourne un objet vide avec structure correcte
    // En production, appelle l'API des stats adversaires
    return NextResponse.json({
      opponent: {
        goals_for: 0,
        goals_against: 0,
        won: 0,
        drawn: 0,
        lost: 0,
      },
    });
  } catch (e) {
    console.error("[stats] Error:", e);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
