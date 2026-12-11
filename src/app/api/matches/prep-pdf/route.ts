import { NextResponse } from "next/server";
import { getAuthUser, isTeamCoach } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderMatchPrepPdf } from "@/lib/export/matchPrepPdf";

export async function POST(req: Request) {
  try {
    console.log("[prep-pdf] ✓ POST received");
    
    const user = await getAuthUser(req);
    if (!user) {
      console.log("[prep-pdf] ✗ Not authenticated");
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    console.log("[prep-pdf] ✓ Authenticated");

    const body = await req.json().catch(() => null);
    const teamId = body?.teamId as string | undefined;
    const eventId = body?.eventId as string | undefined;

    if (!teamId || !eventId) {
      console.log("[prep-pdf] ✗ Missing params");
      return NextResponse.json({ error: "teamId et eventId requis" }, { status: 400 });
    }
    console.log("[prep-pdf] ✓ Params OK:", { teamId, eventId });

    if (!(await isTeamCoach(user.id, teamId))) {
      console.log("[prep-pdf] ✗ Not a coach");
      return NextResponse.json({ error: "Accès réservé au coach" }, { status: 403 });
    }
    console.log("[prep-pdf] ✓ Coach authorized");

    const admin = createAdminClient();
    
    // Minimal PDF data
    console.log("[prep-pdf] ✓ Creating minimal PDF...");
    const minimalPdf = await renderMatchPrepPdf({
      teamName: "Test Team",
      title: "Test Match",
      opponent: null,
      dateLabel: "01/01/2024",
      timeLabel: "14:00",
      meetingTime: null,
      location: null,
      prep: null,
      lineup: null,
      agenda: [],
      checklist: [],
      exportedAt: new Date().toLocaleDateString("fr-FR"),
      temporaryShirtNumbers: {},
    });
    
    console.log("[prep-pdf] ✓ PDF generated, size:", minimalPdf.length);

    return NextResponse.json({
      pdf: `data:application/pdf;base64,${minimalPdf.toString("base64")}`,
    });
    
  } catch (e) {
    console.error("[prep-pdf] ✗ ERREUR:", e);
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[prep-pdf] ✗ Message:", msg);
    if (e instanceof Error) {
      console.error("[prep-pdf] ✗ Stack:", e.stack);
    }
    
    return NextResponse.json(
      { error: msg, type: e?.constructor?.name },
      { status: 500 }
    );
  }
}
