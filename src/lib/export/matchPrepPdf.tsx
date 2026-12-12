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
  opponentStats?: { gf: number; ga: number; wins: number; draws: number; losses: number } | null;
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

function escapeText(text: string): string {
  // Remplace les caractères accentués par leurs équivalents simples
  const replacements: { [key: string]: string } = {
    é: "e",
    è: "e",
    ê: "e",
    ë: "e",
    à: "a",
    â: "a",
    ä: "a",
    ù: "u",
    û: "u",
    ü: "u",
    ô: "o",
    ö: "o",
    î: "i",
    ï: "i",
    ç: "c",
    œ: "oe",
    æ: "ae",
  };

  let result = text;
  for (const [char, replacement] of Object.entries(replacements)) {
    result = result.replace(new RegExp(char, "g"), replacement);
    result = result.replace(new RegExp(char.toUpperCase(), "g"), replacement.toUpperCase());
  }

  return result
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function buildTerrainASCII(lineup: MatchPrepPdfLineup | null | undefined): string[] {
  if (!lineup || !lineup.starters || lineup.starters.length === 0) {
    return [];
  }

  const lines: string[] = [];
  lines.push("TERRAIN");
  lines.push("-----");
  lines.push("          ADVERSAIRE");
  lines.push("|--------|--------|--------|");
  lines.push("|                        |");
  lines.push("|                        |");
  
  // Simple representation avec les 11 joueurs
  const starters = lineup.starters;
  let startLine = "|";
  starters.slice(0, 11).forEach((p, idx) => {
    const num = String(p.player.number || "?").padStart(2);
    if (idx % 3 === 0 && idx > 0) startLine += " |";
    startLine += " " + num + " ";
  });
  startLine += " |";
  lines.push(startLine);
  
  lines.push("|                        |");
  lines.push("|                        |");
  lines.push("|--------|--------|--------|");
  lines.push("            NOUS");
  lines.push("");

  return lines;
}

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const lines: string[] = [];

  // Header
  lines.push("=====================================");
  lines.push(data.teamName + " vs " + (data.opponent || "?"));
  lines.push("=====================================");
  lines.push("");

  // Title
  lines.push(data.title);
  lines.push("");

  // Match info
  lines.push("MATCH");
  lines.push("-----");
  lines.push("Date: " + data.dateLabel);
  lines.push("Heure: " + data.timeLabel);
  if (data.meetingTime) lines.push("RDV: " + data.meetingTime);
  if (data.location) lines.push("Lieu: " + data.location);
  lines.push("");

  // Opponent stats
  if (data.opponentStats) {
    lines.push("STATS - " + (data.opponent || "Adversaire"));
    lines.push("-----");
    lines.push("Buts marques: " + data.opponentStats.gf);
    lines.push("Buts encaisses: " + data.opponentStats.ga);
    lines.push("Victoires: " + data.opponentStats.wins + " | Nuls: " + data.opponentStats.draws + " | Defaites: " + data.opponentStats.losses);
    lines.push("");
  }

  // Prep - Objectives
  if (data.prep && data.prep.objectives && data.prep.objectives.length > 0) {
    lines.push("OBJECTIFS");
    lines.push("-----");
    data.prep.objectives.forEach((obj: string) => {
      lines.push("* " + obj);
    });
    lines.push("");
  }

  // Prep - Instructions
  if (data.prep && data.prep.instructions && data.prep.instructions.length > 0) {
    lines.push("INSTRUCTIONS");
    lines.push("-----");
    data.prep.instructions.forEach((instr: string) => {
      lines.push("* " + instr);
    });
    lines.push("");
  }

  // Composition
  if (data.lineup) {
    lines.push("COMPOSITION - " + data.lineup.formationName);
    lines.push("-----");
    
    if (data.lineup.starters.length > 0) {
      lines.push("Titulaires:");
      data.lineup.starters.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.player.id] !== undefined
          ? data.temporaryShirtNumbers[p.player.id]
          : (p.player.number !== null ? String(p.player.number) : "-");
        const captain = p.player.captain ? " (C)" : "";
        lines.push("  " + num.padStart(2) + ". " + p.player.name + captain);
      });
      lines.push("");
    }

    if (data.lineup.bench.length > 0) {
      lines.push("Remplacants:");
      data.lineup.bench.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.id] !== undefined
          ? data.temporaryShirtNumbers[p.id]
          : (p.number !== null ? String(p.number) : "-");
        const captain = p.captain ? " (C)" : "";
        lines.push("  " + num.padStart(2) + ". " + p.name + captain);
      });
      lines.push("");
    }

    // Add terrain ASCII
    lines.push(...buildTerrainASCII(data.lineup));
  }

  // Prep - Set pieces and takers (improved layout)
  if (data.prep && data.prep.set_pieces && data.prep.set_pieces.length > 0) {
    lines.push("COUPS DE PIED ARRETES");
    lines.push("-----");
    data.prep.set_pieces.forEach((sp: any) => {
      lines.push("[" + sp.label + "]");
      if (sp.takers && sp.takers.length > 0) {
        const takerList = sp.takers
          .map((t: string) => {
            // Format: "Num - Name" or just "Name"
            return t;
          })
          .join(", ");
        lines.push("Tireurs: " + takerList);
      }
      if (sp.note) {
        lines.push("Note: " + sp.note);
      }
      lines.push("");
    });
  }

  // Planning
  if (data.agenda.length > 0) {
    lines.push("PLANNING");
    lines.push("-----");
    data.agenda.forEach((item) => {
      const time = (item.time || "--").padEnd(5);
      lines.push(time + " | " + item.label);
    });
    lines.push("");
  }

  // Checklist
  if (data.checklist.length > 0) {
    lines.push("CHECKLIST");
    lines.push("-----");
    data.checklist.forEach((item) => {
      lines.push("[ ] " + item);
    });
    lines.push("");
  }

  lines.push("=====================================");
  lines.push("Genere le " + data.exportedAt);
  lines.push("=====================================");

  const text = lines.join("\r\n");
  const textLength = Buffer.byteLength(text, "utf-8");

  // Create PDF with UTF-8 encoding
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
<< /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >> >> >>
endobj
5 0 obj
<< /Length ${textLength + 100} >>
stream
BT
/F1 9 Tf
35 760 Td
0 -11 Td
(${escapeText(text)}) Tj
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
${textLength + 450}
%%EOF`;

  return Buffer.from(pdfContent, "utf-8");
}
