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
  const replacements: { [key: string]: string } = {
    é: "e", è: "e", ê: "e", ë: "e",
    à: "a", â: "a", ä: "a",
    ù: "u", û: "u", ü: "u",
    ô: "o", ö: "o",
    î: "i", ï: "i",
    ç: "c", œ: "oe", æ: "ae",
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

function buildPdfContent(lines: string[], pageNum: number): string {
  let content = "BT\n";
  content += "/F1 9 Tf\n";
  content += "35 760 Td\n";

  lines.forEach((line, idx) => {
    if (idx > 0) {
      content += "0 -12 Td\n";
    }
    content += `(${escapeText(line)}) Tj\n`;
  });

  content += "ET\n";
  
  // Add decorative lines (rectangles)
  content += "q\n"; // Save graphics state
  content += "0.5 w\n"; // Line width
  content += "0 0 0 RG\n"; // Black stroke
  
  if (pageNum === 1) {
    // Top banner rectangle
    content += "35 745 540 30 re\n"; // Rectangle at top
    content += "s\n"; // Stroke
  }
  
  content += "Q\n"; // Restore graphics state
  
  return content;
}

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  // PAGE 1 - Match info, prep, stats
  const page1: string[] = [];
  page1.push("            FEUILLE DE MATCH");
  page1.push("");
  page1.push(data.teamName + " ========== vs ========== " + (data.opponent || "?"));
  page1.push("");
  page1.push("             " + data.title);
  page1.push("");
  page1.push("== INFOS MATCH ==");
  page1.push("Date:        " + data.dateLabel);
  page1.push("Heure:       " + data.timeLabel);
  if (data.meetingTime) page1.push("RDV:         " + data.meetingTime);
  if (data.location) page1.push("Lieu:        " + data.location);
  page1.push("");

  if (data.opponentStats) {
    page1.push("== STATS ADVERSAIRE ==");
    page1.push("Buts marques:     " + data.opponentStats.gf);
    page1.push("Buts encaisses:   " + data.opponentStats.ga);
    page1.push("Record:  V:" + data.opponentStats.wins + "  N:" + data.opponentStats.draws + "  D:" + data.opponentStats.losses);
    page1.push("");
  }

  if (data.prep && data.prep.objectives && data.prep.objectives.length > 0) {
    page1.push("== OBJECTIFS ==");
    data.prep.objectives.forEach((obj: string) => {
      page1.push("  > " + obj);
    });
    page1.push("");
  }

  if (data.prep && data.prep.instructions && data.prep.instructions.length > 0) {
    page1.push("== INSTRUCTIONS ==");
    data.prep.instructions.forEach((instr: string) => {
      page1.push("  > " + instr);
    });
  }

  // PAGE 2 - Composition
  const page2: string[] = [];
  page2.push("            COMPOSITION");
  page2.push("");
  page2.push("Formation: " + (data.lineup?.formationName || "?"));
  page2.push("");

  if (data.lineup?.starters && data.lineup.starters.length > 0) {
    page2.push("__ TITULAIRES __");
    page2.push("");
    data.lineup.starters.forEach((p) => {
      const num = data.temporaryShirtNumbers?.[p.player.id] !== undefined
        ? data.temporaryShirtNumbers[p.player.id]
        : (p.player.number !== null ? String(p.player.number) : "-");
      const captain = p.player.captain ? " (C)" : "";
      page2.push("    [" + num.padStart(2) + "]  " + p.player.name + captain);
    });
    page2.push("");
  }

  if (data.lineup?.bench && data.lineup.bench.length > 0) {
    page2.push("__ REMPLACANTS __");
    page2.push("");
    data.lineup.bench.forEach((p) => {
      const num = data.temporaryShirtNumbers?.[p.id] !== undefined
        ? data.temporaryShirtNumbers[p.id]
        : (p.number !== null ? String(p.number) : "-");
      const captain = p.captain ? " (C)" : "";
      page2.push("    [" + num.padStart(2) + "]  " + p.name + captain);
    });
  }

  // PAGE 3 - Coups de pied + Planning + Checklist
  const page3: string[] = [];

  if (data.prep && data.prep.set_pieces && data.prep.set_pieces.length > 0) {
    page3.push("== COUPS DE PIED ARRETES ==");
    page3.push("");
    data.prep.set_pieces.forEach((sp: any) => {
      page3.push("  * " + sp.label);
      if (sp.takers && sp.takers.length > 0) {
        page3.push("    Tireurs: " + sp.takers.join(", "));
      }
      if (sp.note) {
        page3.push("    Note: " + sp.note);
      }
      page3.push("");
    });
  }

  if (data.agenda.length > 0) {
    page3.push("== PLANNING ==");
    page3.push("");
    data.agenda.forEach((item) => {
      const time = (item.time || "--").padEnd(5);
      page3.push("  " + time + "  >  " + item.label);
    });
    page3.push("");
  }

  if (data.checklist.length > 0) {
    page3.push("== CHECKLIST ==");
    page3.push("");
    data.checklist.forEach((item) => {
      page3.push("  [ ]  " + item);
    });
  }

  page3.push("");
  page3.push("Genere le " + data.exportedAt);

  // Build PDF
  const page1Content = buildPdfContent(page1, 1);
  const page2Content = buildPdfContent(page2, 2);
  const page3Content = buildPdfContent(page3, 3);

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
<< /Length ${page1Content.length + 50} >>
stream
${page1Content}
endstream
endobj
8 0 obj
<< /Length ${page2Content.length + 50} >>
stream
${page2Content}
endstream
endobj
9 0 obj
<< /Length ${page3Content.length + 50} >>
stream
${page3Content}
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
${(548 + page1Content.length + 100).toString().padStart(10, "0")} 00000 n 
${(548 + page1Content.length + 100 + page2Content.length + 100).toString().padStart(10, "0")} 00000 n 
trailer
<< /Size 10 /Root 1 0 R >>
startxref
${548 + page1Content.length + page2Content.length + page3Content.length + 300}
%%EOF`;

  return Buffer.from(pdfContent, "utf-8");
}
