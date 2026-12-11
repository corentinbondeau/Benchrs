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
  // PDF minimaliste: juste du texte brut encodé en PDF
  const text = `
${data.teamName} vs ${data.opponent}
${data.title}

Match
Date: ${data.dateLabel}
Heure: ${data.timeLabel}
${data.meetingTime ? `RDV: ${data.meetingTime}` : ""}
${data.location ? `Lieu: ${data.location}` : ""}

${
  data.agenda.length > 0
    ? `Planning\n${data.agenda.map((item) => `${item.time || "—"} : ${item.label}`).join("\n")}`
    : ""
}

${
  data.checklist.length > 0
    ? `Checklist\n${data.checklist.map((item) => `☐ ${item}`).join("\n")}`
    : ""
}

Généré le ${data.exportedAt}
  `.trim();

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
/F1 12 Tf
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
