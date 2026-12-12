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

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  // PAGE 1 - Match info, prep, stats
  const page1: string[] = [];

  page1.push("=====================================");
  page1.push(data.teamName + " vs " + (data.opponent || "?"));
  page1.push("=====================================");
  page1.push("");
  page1.push(data.title);
  page1.push("");

  // Match info
  page1.push("MATCH");
  page1.push("-----");
  page1.push("Date: " + data.dateLabel);
  page1.push("Heure: " + data.timeLabel);
  if (data.meetingTime) page1.push("RDV: " + data.meetingTime);
  if (data.location) page1.push("Lieu: " + data.location);
  page1.push("");

  // Opponent stats
  if (data.opponentStats) {
    page1.push("STATS - " + (data.opponent || "Adversaire"));
    page1.push("-----");
    page1.push("Buts marques: " + data.opponentStats.gf);
    page1.push("Buts encaisses: " + data.opponentStats.ga);
    page1.push("Victoires: " + data.opponentStats.wins + " | Nuls: " + data.opponentStats.draws + " | Defaites: " + data.opponentStats.losses);
    page1.push("");
  }

  // Prep - Objectives
  if (data.prep && data.prep.objectives && data.prep.objectives.length > 0) {
    page1.push("OBJECTIFS");
    page1.push("-----");
    data.prep.objectives.forEach((obj: string) => {
      page1.push("* " + obj);
    });
    page1.push("");
  }

  // Prep - Instructions
  if (data.prep && data.prep.instructions && data.prep.instructions.length > 0) {
    page1.push("INSTRUCTIONS");
    page1.push("-----");
    data.prep.instructions.forEach((instr: string) => {
      page1.push("* " + instr);
    });
    page1.push("");
  }

  page1.push("=====================================");
  page1.push("PAGE 1");
  page1.push("=====================================");

  // PAGE 2 - Composition, terrain, coups de pied
  const page2: string[] = [];

  page2.push("");
  page2.push("PAGE 2");
  page2.push("=====================================");
  page2.push("");

  // Composition
  if (data.lineup) {
    page2.push("COMPOSITION - " + data.lineup.formationName);
    page2.push("-----");
    
    if (data.lineup.starters.length > 0) {
      page2.push("Titulaires:");
      data.lineup.starters.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.player.id] !== undefined
          ? data.temporaryShirtNumbers[p.player.id]
          : (p.player.number !== null ? String(p.player.number) : "-");
        const captain = p.player.captain ? " (C)" : "";
        page2.push("  " + num.padStart(2) + ". " + p.player.name + captain);
      });
      page2.push("");
    }

    if (data.lineup.bench.length > 0) {
      page2.push("Remplacants:");
      data.lineup.bench.forEach((p) => {
        const num = data.temporaryShirtNumbers?.[p.id] !== undefined
          ? data.temporaryShirtNumbers[p.id]
          : (p.number !== null ? String(p.number) : "-");
        const captain = p.captain ? " (C)" : "";
        page2.push("  " + num.padStart(2) + ". " + p.name + captain);
      });
      page2.push("");
    }
  }

  // Prep - Set pieces and takers
  if (data.prep && data.prep.set_pieces && data.prep.set_pieces.length > 0) {
    page2.push("COUPS DE PIED ARRETES");
    page2.push("-----");
    data.prep.set_pieces.forEach((sp: any) => {
      page2.push("[" + sp.label + "]");
      if (sp.takers && sp.takers.length > 0) {
        const takerList = sp.takers.join(", ");
        page2.push("Tireurs: " + takerList);
      }
      if (sp.note) {
        page2.push("Note: " + sp.note);
      }
      page2.push("");
    });
  }

  page2.push("=====================================");
  page2.push("PAGE 2");
  page2.push("=====================================");

  // PAGE 3 - Planning et Checklist
  const page3: string[] = [];

  page3.push("");
  page3.push("PAGE 3");
  page3.push("=====================================");
  page3.push("");

  // Planning
  if (data.agenda.length > 0) {
    page3.push("PLANNING");
    page3.push("-----");
    data.agenda.forEach((item) => {
      const time = (item.time || "--").padEnd(5);
      page3.push(time + " | " + item.label);
    });
    page3.push("");
  }

  // Checklist
  if (data.checklist.length > 0) {
    page3.push("CHECKLIST");
    page3.push("-----");
    data.checklist.forEach((item) => {
      page3.push("[ ] " + item);
    });
    page3.push("");
  }

  page3.push("Genere le " + data.exportedAt);
  page3.push("=====================================");

  // Combine all pages
  const fullText = page1.join("\r\n") + "\r\n\r\n" + page2.join("\r\n") + "\r\n\r\n" + page3.join("\r\n");
  const textLength = Buffer.byteLength(fullText, "utf-8");

  // Create PDF with 3 pages
  const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources 6 0 R /MediaBox [0 0 612 792] /Contents 7 0 R >>
endobj
4 0 obj
<< /Type /Page /Parent 2 0 R /Resources 6 0 R /MediaBox [0 0 612 792] /Contents 8 0 R >>
endobj
5 0 obj
<< /Type /Page /Parent 2 0 R /Resources 6 0 R /MediaBox [0 0 612 792] /Contents 9 0 R >>
endobj
6 0 obj
<< /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >> >> >>
endobj
7 0 obj
<< /Length 500 >>
stream
BT
/F1 9 Tf
35 760 Td
0 -11 Td
(${escapeText(page1.join("\r\n"))}) Tj
ET
endstream
endobj
8 0 obj
<< /Length 500 >>
stream
BT
/F1 9 Tf
35 760 Td
0 -11 Td
(${escapeText(page2.join("\r\n"))}) Tj
ET
endstream
endobj
9 0 obj
<< /Length 500 >>
stream
BT
/F1 9 Tf
35 760 Td
0 -11 Td
(${escapeText(page3.join("\r\n"))}) Tj
ET
endstream
endobj
xref
0 10
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000131 00000 n 
0000000232 00000 n 
0000000334 00000 n 
0000000436 00000 n 
0000000548 00000 n 
0000001101 00000 n 
0000001654 00000 n 
trailer
<< /Size 10 /Root 1 0 R >>
startxref
2207
%%EOF`;

  return Buffer.from(pdfContent, "utf-8");
}
