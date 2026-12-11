import "server-only";

// Type definitions
export interface MatchPrepPdfLineupPlayer {
  id: string;
  number: number | null;
  name: string;
  captain: boolean;
}

export interface MatchPrepPdfLineup {
  formationName: string;
  starters: { label: string; player: MatchPrepPdfLineupPlayer; x: number; y: number }[];
  bench: MatchPrepPdfLineupPlayer[];
}

export interface MatchPrepPdfSetPiece {
  label: string;
  takers: string[];
  note: string | null;
  schema: any | null;
}

export interface MatchPrepPdfData {
  teamName: string;
  title: string;
  opponent: string | null;
  dateLabel: string;
  timeLabel: string;
  meetingTime: string | null;
  location: string | null;
  prep: any | null;
  lineup: MatchPrepPdfLineup | null;
  lineupFieldSvg?: string;
  agenda: { time: string | null; label: string }[];
  checklist: string[];
  exportedAt: string;
  temporaryShirtNumbers: { [playerId: string]: string };
}

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  // Build text content
  let lines: string[] = [];

  // Header
  lines.push(`${data.teamName} vs ${data.opponent || "?"}`);
  lines.push(data.title);
  lines.push("");

  // Match info
  lines.push("=== MATCH ===");
  lines.push(`Date: ${data.dateLabel}`);
  lines.push(`Heure: ${data.timeLabel}`);
  if (data.meetingTime) lines.push(`RDV: ${data.meetingTime}`);
  if (data.location) lines.push(`Lieu: ${data.location}`);
  lines.push("");

  // Composition
  if (data.lineup) {
    lines.push("=== COMPOSITION ===");
    lines.push(`Formation: ${data.lineup.formationName}`);
    lines.push("");
    
    if (data.lineup.starters.length > 0) {
      lines.push("Titulaires:");
      data.lineup.starters.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.player.id] !== undefined
          ? data.temporaryShirtNumbers[p.player.id]
          : (p.player.number !== null ? String(p.player.number) : "-");
        const captain = p.player.captain ? " (C)" : "";
        lines.push(`  ${num}. ${p.player.name}${captain}`);
      });
      lines.push("");
    }

    if (data.lineup.bench.length > 0) {
      lines.push("Remplaçants:");
      data.lineup.bench.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.id] !== undefined
          ? data.temporaryShirtNumbers[p.id]
          : (p.number !== null ? String(p.number) : "-");
        const captain = p.captain ? " (C)" : "";
        lines.push(`  ${num}. ${p.name}${captain}`);
      });
      lines.push("");
    }
  }

  // Prep
  if (data.prep) {
    lines.push("=== PRÉPARATION ===");

    if (data.prep.objectives.length > 0) {
      lines.push("Objectifs:");
      data.prep.objectives.forEach((obj: string) => {
        lines.push(`  • ${obj}`);
      });
      lines.push("");
    }

    if (data.prep.instructions) {
      lines.push("Consignes tactiques:");
      lines.push(data.prep.instructions);
      lines.push("");
    }

    if (data.prep.opponent_strengths || data.prep.opponent_weaknesses) {
      lines.push("Analyse adversaire:");
      if (data.prep.opponent_strengths) {
        lines.push(`Points forts: ${data.prep.opponent_strengths}`);
      }
      if (data.prep.opponent_weaknesses) {
        lines.push(`Points faibles: ${data.prep.opponent_weaknesses}`);
      }
      lines.push("");
    }

    if (data.prep.set_pieces.length > 0) {
      lines.push("Coups de pied arrêtés:");
      data.prep.set_pieces.forEach((sp: MatchPrepPdfSetPiece) => {
        lines.push(`  ${sp.label}`);
        if (sp.takers.length > 0) {
          lines.push(`    Tireurs: ${sp.takers.join(", ")}`);
        }
        if (sp.note) {
          lines.push(`    Note: ${sp.note}`);
        }
      });
      lines.push("");
    }
  }

  // Agenda
  if (data.agenda.length > 0) {
    lines.push("=== PLANNING ===");
    data.agenda.forEach((item) => {
      lines.push(`${item.time || "—"} : ${item.label}`);
    });
    lines.push("");
  }

  // Checklist
  if (data.checklist.length > 0) {
    lines.push("=== CHECKLIST ===");
    data.checklist.forEach((item) => {
      lines.push(`☐ ${item}`);
    });
    lines.push("");
  }

  lines.push(`Généré le ${data.exportedAt}`);

  const text = lines.join("\n");

  // Create minimal PDF buffer
  const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources 4 0 R /MediaBox [0 0 612 792] /Contents 5 0 R >>
endobj
4 0 obj
<< /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >>
endobj
5 0 obj
<< /Length ${text.length + 50} >>
stream
BT
/F1 10 Tf
50 750 Td
(${text.replace(/\(/g, "\\(").replace(/\)/g, "\\)")}) Tj
ET
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000214 00000 n 
0000000314 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${text.length + 400}
%%EOF`;

  return Buffer.from(pdfContent, "utf-8");
}
