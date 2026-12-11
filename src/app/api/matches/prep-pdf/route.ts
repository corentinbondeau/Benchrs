import { NextResponse } from "next/server";
import { getAuthUser, isTeamCoach } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  renderMatchPrepPdf,
  type MatchPrepPdfData,
} from "@/lib/export/matchPrepPdf";
import { ALL_FORMATIONS } from "@/lib/lineup/formations";
import type { ExerciseSchematic } from "@/types";

/**
 * Génère le SVG du terrain avec les joueurs positionnés
 * Retourne un data URI base64 simple (SVG brut)
 */
function generateFieldSvg(
  starters: Array<{ x: number; y: number; player: { id: string; name: string; number: number | null; captain: boolean }; label: string }>,
  temporaryShirtNumbers?: { [playerId: string]: string }
): string {
  const viewBoxWidth = 300;
  const viewBoxHeight = 450;

  // Terrain SVG (même que PitchSVG)
  let svg = `<svg viewBox="0 0 ${viewBoxWidth} ${viewBoxHeight}" xmlns="http://www.w3.org/2000/svg">
    <!-- Fond vert -->
    <rect width="${viewBoxWidth}" height="${viewBoxHeight}" fill="#2F855A"/>
    
    <!-- Terrain lines (from PitchSVG) -->
    <rect x="8" y="8" width="284" height="434" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" rx="2" />
    <line x1="8" y1="225" x2="292" y2="225" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <circle cx="150" cy="225" r="50" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <circle cx="150" cy="225" r="3" fill="rgba(255,255,255,0.5)" />
    <rect x="75" y="8" width="150" height="80" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <rect x="105" y="8" width="90" height="35" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <circle cx="150" cy="55" r="3" fill="rgba(255,255,255,0.5)" />
    <path d="M 115 88 Q 150 72 185 88" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <rect x="120" y="0" width="60" height="8" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2" />
    <rect x="75" y="362" width="150" height="80" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <rect x="105" y="407" width="90" height="35" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <circle cx="150" cy="395" r="3" fill="rgba(255,255,255,0.5)" />
    <path d="M 115 362 Q 150 378 185 362" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" />
    <rect x="120" y="442" width="60" height="8" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2" />
    <path d="M 8 16 A 8 8 0 0 1 16 8" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
    <path d="M 284 8 A 8 8 0 0 1 292 16" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
    <path d="M 8 434 A 8 8 0 0 0 16 442" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
    <path d="M 284 442 A 8 8 0 0 0 292 434" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />`;

  // Joueurs
  starters.forEach((starter) => {
    const x = (starter.x / 100) * viewBoxWidth;
    const y = (starter.y / 100) * viewBoxHeight;
    const displayNumber = temporaryShirtNumbers?.[starter.player.id] || starter.player.number || "?";
    const captainStroke = starter.player.captain ? "#F4C430" : "white";

    svg += `
    <!-- Joueur: ${starter.player.name} -->
    <circle cx="${x}" cy="${y}" r="12" fill="#2563EB" stroke="${captainStroke}" stroke-width="1.5" />
    <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="10" font-weight="bold">${displayNumber}</text>
    <text x="${x}" y="${y + 20}" text-anchor="middle" fill="white" font-size="6">${starter.player.name.split(" ")[0]}</text>`;

    if (starter.player.captain) {
      svg += `<circle cx="${x + 9}" cy="${y - 9}" r="5" fill="#F4C430" />`;
    }
  });

  svg += `\n  </svg>`;
  
  // Encode SVG en base64 directement
  const base64 = Buffer.from(svg).toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * Calcule les x, y manquants en cherchant dans la formation
 */
function getCoordinates(
  formationName: string,
  label: string,
  x?: number,
  y?: number
): { x: number; y: number } {
  // Si x,y déjà présents et non-zéro, les utiliser
  if (x !== undefined && y !== undefined && (x !== 0 || y !== 0)) {
    return { x, y };
  }

  // Chercher dans la formation
  const formation = ALL_FORMATIONS[formationName];
  if (!formation) {
    console.warn(`[prep-pdf] Formation "${formationName}" not found, defaulting to 50,50`);
    return { x: 50, y: 50 };
  }

  const slot = formation.find((s) => s.label === label);
  if (!slot) {
    console.warn(
      `[prep-pdf] No slot found for label "${label}" in formation "${formationName}", defaulting to 50,50`
    );
    return { x: 50, y: 50 };
  }

  return { x: slot.x, y: slot.y };
}

export async function POST(req: Request) {
  console.log("[prep-pdf] POST request received");
  
  const user = await getAuthUser(req);
  console.log("[prep-pdf] Auth check:", user ? "✓" : "✗");
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const teamId = body?.teamId as string | undefined;
  const eventId = body?.eventId as string | undefined;
  const temporaryShirtNumbers = body?.temporaryShirtNumbers as { [playerId: string]: string } | undefined;
  
  console.log("[prep-pdf] Params:", { teamId, eventId, hasTempShirtNumbers: !!temporaryShirtNumbers });
  
  if (!teamId || !eventId) {
    return NextResponse.json({ error: "teamId et eventId requis" }, { status: 400 });
  }

  if (!(await isTeamCoach(user.id, teamId))) {
    return NextResponse.json({ error: "Accès réservé au coach" }, { status: 403 });
  }

  try {
    console.log("[prep-pdf] Starting PDF generation...");
    const admin = createAdminClient();

    console.log("[prep-pdf] Fetching event...");
    const { data: event } = await admin
      .from("events")
      .select("id, team_id, type, title, opponent, event_date, meeting_time, location")
      .eq("id", eventId)
      .eq("team_id", teamId)
      .maybeSingle();

    if (!event) {
      console.log("[prep-pdf] Event not found");
      return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });
    }
    
    console.log("[prep-pdf] Event found:", { id: event.id, title: event.title });

    const [teamRes, attendRes, agendaRes, checklistRes, prepRes, formationRes] = await Promise.all([
      admin.from("teams").select("name").eq("id", teamId).maybeSingle(),
      admin
        .from("attendances")
        .select("user_id, status")
        .eq("event_id", eventId)
        .eq("team_id", teamId),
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
      admin.from("match_prep").select("*").eq("event_id", eventId).maybeSingle(),
      admin
        .from("formations")
        .select("name, formation_data")
        .eq("event_id", eventId)
        .eq("team_id", teamId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const attendances = (attendRes.data || []) as { user_id: string; status: string }[];

    const prepRaw = prepRes.data as
      | {
          objectives?: unknown;
          instructions: string | null;
          instructions_schema: unknown;
          opponent_strengths: string | null;
          opponent_weaknesses: string | null;
          set_pieces_data?: unknown;
        }
      | null;

    const SET_PIECE_LABELS: Record<string, string> = {
      free_kick_left: "Coup franc — côté gauche",
      free_kick_right: "Coup franc — côté droit",
      corner_left: "Corner — côté gauche",
      corner_right: "Corner — côté droit",
    };
    const setPiecesRaw = Array.isArray(prepRaw?.set_pieces_data)
      ? (prepRaw!.set_pieces_data as {
          type?: string;
          taker_id?: string | null; // Ancien format
          taker_ids?: string[]; // Nouveau format
          note?: string;
          schema?: unknown;
        }[])
          .map(sp => ({
            ...sp,
            taker_ids: sp.taker_ids || (sp.taker_id ? [sp.taker_id] : []),
          }))
      : [];

     interface FormationData {
       positions?: { player_id: string | null; label: string; x?: number; y?: number }[];
       bench?: (string | null)[];
       captain_id?: string | null;
     }
    const formation = formationRes.data as
      | { name: string; formation_data: FormationData }
      | null;
    const fd = formation?.formation_data;

    // Tous les profils nécessaires (convocations + composition + tireurs CPA)
    const idSet = new Set<string>();
    for (const a of attendances) if (a.user_id) idSet.add(a.user_id);
    for (const p of fd?.positions || []) if (p.player_id) idSet.add(p.player_id);
    for (const b of fd?.bench || []) if (b) idSet.add(b);
    if (fd?.captain_id) idSet.add(fd.captain_id);
    for (const sp of setPiecesRaw) for (const id of sp.taker_ids || []) if (id) idSet.add(id);

    let profileMap = new Map<string, { name: string; number: number | null }>();
    if (idSet.size > 0) {
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, first_name, last_name, shirt_number")
        .in("id", Array.from(idSet));
      profileMap = new Map(
        (profiles || []).map((p) => {
          const name = `${p.first_name || ""} ${p.last_name || ""}`.trim() || "Joueur";
          return [p.id as string, { name, number: (p.shirt_number as number | null) ?? null }];
        })
      );
    }

    const nameOf = (id: string | null | undefined): string => {
      if (!id) return "";
      const p = profileMap.get(id);
      if (!p) return "Joueur";
      return p.number != null ? `${p.number} - ${p.name}` : p.name;
    };

    const lineup: MatchPrepPdfData["lineup"] = formation
      ? {
          formationName: formation.name || "Composition",
          starters: (fd?.positions || [])
            .filter((p) => p.player_id && profileMap.has(p.player_id))
            .map((p) => {
              const profile = profileMap.get(p.player_id!)!;
              const { x, y } = getCoordinates(
                formation.name,
                p.label || "",
                p.x,
                p.y
              );
              return {
                label: p.label || "",
                player: {
                  id: p.player_id!,
                  name: profile.name,
                  number: profile.number,
                  captain: fd?.captain_id === p.player_id,
                },
                x,
                y,
              };
            }),
          bench: (fd?.bench || [])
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
        }
      : null;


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

    const pdfData: MatchPrepPdfData = {
      teamName: (teamRes.data as { name?: string } | null)?.name || "Équipe",
      title: (event.title as string) || "Match",
      opponent: (event.opponent as string | null) ?? null,
      dateLabel,
      timeLabel,
      meetingTime: event.meeting_time ? String(event.meeting_time).slice(0, 5) : null,
      location: (event.location as string | null) ?? null,
      prep: prepRaw
        ? {
            objectives: Array.isArray(prepRaw.objectives)
              ? (prepRaw.objectives as unknown[]).filter((o): o is string => typeof o === "string")
              : [],
            instructions: prepRaw.instructions,
            instructions_schema: (prepRaw.instructions_schema as ExerciseSchematic | null) ?? null,
            opponent_strengths: prepRaw.opponent_strengths,
            opponent_weaknesses: prepRaw.opponent_weaknesses,
            set_pieces: setPiecesRaw.map((sp) => ({
              label: SET_PIECE_LABELS[sp.type || ""] || "Coup de pied arrêté",
              takers: (sp.taker_ids || []).map(id => nameOf(id)),
              note: sp.note || null,
              schema: (sp.schema as ExerciseSchematic | null) ?? null,
            })),
          }
        : null,
      lineup,
      // DESACTIVÉ TEMPORAIREMENT: le SVG data URI cause un lag énorme
      // lineupFieldSvg: lineup?.starters ? generateFieldSvg(
      //   lineup.starters,
      //   temporaryShirtNumbers
      // ) : undefined,
      lineupFieldSvg: undefined,
      agenda: ((agendaRes.data || []) as { label: string; agenda_time: string | null }[]).map((a) => ({
        time: a.agenda_time,
        label: a.label,
      })),
       checklist: ((checklistRes.data || []) as { label: string }[]).map((c) => c.label),
       exportedAt: new Date().toLocaleDateString("fr-FR"),
       temporaryShirtNumbers: temporaryShirtNumbers || {},
     };

     console.log("[prep-pdf] pdfData prepared:", {
       teamName: pdfData.teamName,
       title: pdfData.title,
       hasPrep: !!pdfData.prep,
       hasLineup: !!pdfData.lineup,
       agendaCount: pdfData.agenda.length,
       checklistCount: pdfData.checklist.length,
     });
     
     console.log("[prep-pdf] Calling renderMatchPrepPdf...");
     const pdfBuffer = await renderMatchPrepPdf(pdfData);
     console.log("[prep-pdf] PDF rendered successfully, size:", pdfBuffer.length);

     return NextResponse.json({
       pdf: `data:application/pdf;base64,${pdfBuffer.toString("base64")}`,
    });
   } catch (e) {
     console.error("[prep-pdf] ❌ ERROR during PDF generation:", e);
     const errorMessage = e instanceof Error ? e.message : String(e);
     const errorStack = e instanceof Error ? e.stack : "";
     console.error("[prep-pdf] Error message:", errorMessage);
     console.error("[prep-pdf] Error stack:", errorStack);
     return NextResponse.json(
       { error: "Erreur lors de la génération du PDF", details: errorMessage, stack: errorStack },
       { status: 500 }
     );
  }
}
