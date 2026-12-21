import { NextResponse } from "next/server";
import { getAuthUser, isTeamCoach } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderMatchPrepPdf, type MatchPrepPdfData } from "@/lib/export/matchPrepPdf";
import { schematicToBase64, lineupToBase64 } from "@/lib/export/schematicToSvg";
import { ALL_FORMATIONS } from "@/lib/lineup/formations";
import type { ExerciseSchematic } from "@/types";

export async function POST(req: Request) {
  try {
    console.log("[prep-pdf] ✓ POST received");
    
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    console.log("[prep-pdf] ✓ Authenticated");

    const body = await req.json().catch(() => null);
    const teamId = body?.teamId as string | undefined;
    const eventId = body?.eventId as string | undefined;
    const temporaryShirtNumbers = body?.temporaryShirtNumbers as { [playerId: string]: string } | undefined;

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

    // Fetch team, formation, attendances, prep, agenda, checklist
    console.log("[prep-pdf] ✓ Fetching related data...");
    const [teamRes, formationRes, attendRes, prepRes, agendaRes, checklistRes] = await Promise.all([
      admin.from("teams").select("name").eq("id", teamId).maybeSingle(),
      admin
        .from("formations")
        .select("name, formation_data")
        .eq("event_id", eventId)
        .eq("team_id", teamId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("attendances")
        .select("user_id, status")
        .eq("event_id", eventId)
        .eq("team_id", teamId),
      admin.from("match_prep").select("*").eq("event_id", eventId).maybeSingle(),
      admin
        .from("match_agenda_items")
        .select("label, agenda_time, sort_order")
        .eq("event_id", eventId)
        .order("sort_order", { ascending: true }),
      admin
        .from("match_checklist_items")
        .select("label, sort_order")
        .eq("event_id", eventId)
        .order("sort_order", { ascending: true }),
    ]);

    console.log("[prep-pdf] ✓ Data fetched");

    // Extract formation data
    interface FormationData {
      positions?: { player_id: string | null; label: string; x?: number; y?: number }[];
      bench?: (string | null)[];
      captain_id?: string | null;
    }
    const formation = formationRes.data as { name: string; formation_data: FormationData } | null;
    const fd = formation?.formation_data;

    // Collect all player IDs
    const idSet = new Set<string>();
    for (const a of (attendRes.data || []) as { user_id: string }[]) {
      if (a.user_id) idSet.add(a.user_id);
    }
    for (const p of fd?.positions || []) {
      if (p.player_id) idSet.add(p.player_id);
    }
    for (const b of fd?.bench || []) {
      if (b) idSet.add(b);
    }
    if (fd?.captain_id) idSet.add(fd.captain_id);

    // Fetch profiles
    console.log("[prep-pdf] ✓ Fetching profiles...");
    let profileMap = new Map<string, { name: string; number: number | null }>();
    if (idSet.size > 0) {
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, first_name, last_name, shirt_number")
        .in("id", Array.from(idSet));
      profileMap = new Map(
        (profiles || []).map((p: any) => {
          const name = `${p.first_name || ""} ${p.last_name || ""}`.trim() || "Joueur";
          return [p.id, { name, number: (p.shirt_number as number | null) ?? null }];
        })
      );
    }
    console.log("[prep-pdf] ✓ Profiles loaded:", profileMap.size);

    // Build lineup
    let lineup: MatchPrepPdfData["lineup"] | null = null;
    if (formation && fd?.positions) {
      console.log("[prep-pdf] ✓ Building lineup...");
      lineup = {
        formationName: formation.name || "Composition",
        starters: (fd.positions || [])
          .filter((p) => p.player_id && profileMap.has(p.player_id))
          .map((p) => {
            const profile = profileMap.get(p.player_id!)!;
            return {
              label: p.label || "",
              player: {
                id: p.player_id!,
                name: profile.name,
                number: profile.number,
                captain: fd?.captain_id === p.player_id,
              },
              x: p.x || 50,
              y: p.y || 50,
            };
          }),
        bench: (fd.bench || [])
          .filter((id): id is string => !!id && profileMap.has(id))
          .map((id) => {
            const profile = profileMap.get(id)!;
            return {
              id,
              name: profile.name,
              number: profile.number,
              captain: fd?.captain_id === id,
            };
          }),
      };
      console.log("[prep-pdf] ✓ Lineup built:", {
        starters: lineup.starters.length,
        bench: lineup.bench.length,
      });
    }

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

    // Build prep object
    const SET_PIECE_LABELS: Record<string, string> = {
      free_kick_left: "Coup franc — côté gauche",
      free_kick_right: "Coup franc — côté droit",
      corner_left: "Corner — côté gauche",
      corner_right: "Corner — côté droit",
    };

    const prepRaw = prepRes.data as any;
    console.log("[prep-pdf] ✓ prepRaw fetched:", !!prepRaw);
    if (prepRaw) {
      console.log("[prep-pdf]   - objectives:", prepRaw.objectives?.length || 0);
      console.log("[prep-pdf]   - instructions:", !!prepRaw.instructions);
      console.log("[prep-pdf]   - instructions_schema:", !!prepRaw.instructions_schema);
      console.log("[prep-pdf]   - set_pieces_data:", prepRaw.set_pieces_data?.length || 0);
    }
    let prep: MatchPrepPdfData["prep"] = null;

    if (prepRaw) {
      const setPiecesRaw = Array.isArray(prepRaw.set_pieces_data)
        ? (prepRaw.set_pieces_data as any[])
            .map((sp) => ({
              ...sp,
              taker_ids: sp.taker_ids || (sp.taker_id ? [sp.taker_id] : []),
            }))
        : [];

      const nameOf = (id: string | null | undefined): string => {
        if (!id) return "";
        const p = profileMap.get(id);
        if (!p) return "Joueur";
        return p.number != null ? `${p.number} - ${p.name}` : p.name;
      };

      prep = {
        objectives: Array.isArray(prepRaw.objectives)
          ? (prepRaw.objectives as unknown[]).filter((o): o is string => typeof o === "string")
          : [],
        instructions: prepRaw.instructions || null,
        instructions_schema: prepRaw.instructions_schema || null,
        set_pieces: setPiecesRaw.map((sp) => ({
          label: SET_PIECE_LABELS[sp.type || ""] || "Coup de pied arrêté",
          takers: (sp.taker_ids || []).map((id: string) => nameOf(id)),
          note: sp.note || null,
          schema: sp.schema || null,
        })),
      };
      console.log("[prep-pdf] ✓ prep constructed:", {
        objectives: prep.objectives.length,
        hasInstructions: !!prep.instructions,
        hasInstructionsSchema: !!prep.instructions_schema,
        setPieces: prep.set_pieces.length,
      });
    }

    // Build PDF data
    console.log("[prep-pdf] ✓ Building PDF data...");

    // Convert schemas to base64 for PDF rendering
    if (prep && prep.instructions_schema) {
      console.log("[prep-pdf] instructions_schema to convert:", JSON.stringify(prep.instructions_schema).substring(0, 200));
      const base64 = schematicToBase64(prep.instructions_schema);
      if (base64) {
        (prep as any).instructions_schema_base64 = base64;
        console.log("[prep-pdf] ✓ Instructions schema converted to base64");
      } else {
        console.log("[prep-pdf] ⚠️ Failed to convert instructions schema");
      }
    }
    
    if (prep && prep.set_pieces.length > 0) {
      console.log("[prep-pdf] Converting", prep.set_pieces.length, "set pieces schemas");
      for (let i = 0; i < prep.set_pieces.length; i++) {
        const sp = prep.set_pieces[i];
        if ((sp as any).schema) {
          console.log(`[prep-pdf] set_piece[${i}].schema:`, JSON.stringify((sp as any).schema).substring(0, 200));
          const base64 = schematicToBase64((sp as any).schema);
          if (base64) {
            (sp as any).schema_base64 = base64;
            console.log(`[prep-pdf] ✓ Set piece [${i}] schema converted`);
          } else {
            console.log(`[prep-pdf] ⚠️ Failed to convert set piece [${i}] schema`);
          }
        }
      }
    }

    // Generate lineup base64
    let lineupBase64: string | null = null;
    if (lineup && lineup.starters.length > 0) {
      lineupBase64 = lineupToBase64(lineup.starters, temporaryShirtNumbers || {});
      if (lineupBase64) {
        console.log("[prep-pdf] ✓ Lineup converted to base64");
      } else {
        console.log("[prep-pdf] ⚠️ Failed to convert lineup to base64");
      }
    }

    const pdfData: MatchPrepPdfData = {
      teamName: (teamRes.data as any)?.name || "Équipe",
      title: (event.title as string) || "Match",
      opponent: (event.opponent as string | null) ?? null,
      formationName: (formationRes.data as any)?.name || "Formation",
      dateLabel,
      timeLabel,
      meetingTime: event.meeting_time ? String(event.meeting_time).slice(0, 5) : null,
      location: (event.location as string | null) ?? null,
      prep: prep,
      lineup: lineup,
      lineup_base64: lineupBase64,
      agenda: ((agendaRes.data || []) as any[]).map((a) => ({
        time: a.agenda_time,
        label: a.label,
      })),
      checklist: ((checklistRes.data || []) as any[]).map((c) => c.label),
      exportedAt: new Date().toLocaleDateString("fr-FR"),
      temporaryShirtNumbers: temporaryShirtNumbers || {},
    };
    
    console.log("[prep-pdf] pdfData summary:", {
      opponent: pdfData.opponent,
      hasPrep: !!pdfData.prep,
      prepObjectives: pdfData.prep?.objectives?.length || 0,
      hasLineup: !!pdfData.lineup,
      hasLineupBase64: !!pdfData.lineup_base64,
    });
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
