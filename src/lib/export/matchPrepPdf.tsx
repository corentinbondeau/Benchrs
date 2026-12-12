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
  const lines: string[] = [];

  lines.push(data.teamName + " vs " + (data.opponent || "?"));
  lines.push(data.title);
  lines.push("");
  lines.push("--- MATCH ---");
  lines.push("Date: " + data.dateLabel);
  lines.push("Heure: " + data.timeLabel);
  if (data.meetingTime) lines.push("RDV: " + data.meetingTime);
  if (data.location) lines.push("Lieu: " + data.location);
  lines.push("");
  
  lines.push("--- PLANNING ---");
  if (data.agenda.length > 0) {
    data.agenda.forEach((item) => {
      lines.push((item.time || "--") + " : " + item.label);
    });
  } else {
    lines.push("(Aucun planning)");
  }
  lines.push("");
  
  lines.push("--- CHECKLIST ---");
  if (data.checklist.length > 0) {
    data.checklist.forEach((item) => {
      lines.push("[ ] " + item);
    });
  } else {
    lines.push("(Aucun item)");
  }
  lines.push("");
  
  lines.push("Genere le " + data.exportedAt);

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
/F1 11 Tf
50 750 Td
0 -15 Td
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
