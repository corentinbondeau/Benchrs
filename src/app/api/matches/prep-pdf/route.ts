import { NextResponse } from "next/server";
import { getAuthUser, isTeamCoach } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderMatchPrepPdf, type MatchPrepPdfData } from "@/lib/export/matchPrepPdf";

export async function POST(req: Request) {
  try {
    console.log("[prep-pdf] ✓ POST received");
    
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    console.log("[prep-pdf] ✓ Authenticated");

    const body = await req.json().catch(() => null);
    const teamId = body?.teamId as string | undefined;
    const eventId = body?.eventId as string | undefined;

    if (!teamId || !eventId) {
      return NextResponse.json({ error: "teamId et eventId requis" }, { status: 400 });
    }
    console.log("[prep-pdf] ✓ Params:", { teamId, eventId });

    if (!(await isTeamCoach(user.id, teamId))) {
      return NextResponse.json({ error: "Accès réservé au coach" }, { status: 403 });
    }

    const admin = createAdminClient();

    // Fetch event
    console.log("[prep-pdf] ✓ Fetching event...");
    const { data: event } = await admin
      .from("events")
      .select("id, team_id, type, title, opponent, event_date, meeting_time, location")
      .eq("id", eventId)
      .eq("team_id", teamId)
      .maybeSingle();

    if (!event) {
      return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });
    }
    console.log("[prep-pdf] ✓ Event found:", event.title);

    // Fetch team name
    console.log("[prep-pdf] ✓ Fetching team name...");
    const { data: team } = await admin
      .from("teams")
      .select("name")
      .eq("id", teamId)
      .maybeSingle();

    console.log("[prep-pdf] ✓ Team found:", team?.name);

    // Format dates
    const eventDate = new Date(event.event_date as string);
    const dateLabel = eventDate.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const timeLabel = eventDate.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Build PDF data
    console.log("[prep-pdf] ✓ Building PDF data...");
    const pdfData: MatchPrepPdfData = {
      teamName: team?.name || "Équipe",
      title: (event.title as string) || "Match",
      opponent: (event.opponent as string | null) ?? null,
      dateLabel,
      timeLabel,
      meetingTime: event.meeting_time ? String(event.meeting_time).slice(0, 5) : null,
      location: (event.location as string | null) ?? null,
      prep: null,
      lineup: null,
      agenda: [],
      checklist: [],
      exportedAt: new Date().toLocaleDateString("fr-FR"),
      temporaryShirtNumbers: {},
    };

    console.log("[prep-pdf] ✓ Rendering PDF...");
    const pdfBuffer = await renderMatchPrepPdf(pdfData);
    console.log("[prep-pdf] ✓ PDF generated, size:", pdfBuffer.length);

    return NextResponse.json({
      pdf: `data:application/pdf;base64,${pdfBuffer.toString("base64")}`,
    });
    
  } catch (e) {
    console.error("[prep-pdf] ✗ ERREUR:", e);
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[prep-pdf] ✗ Message:", msg);
    
    return NextResponse.json(
      { error: msg, type: e?.constructor?.name },
      { status: 500 }
    );
  }
}
