import "server-only";
// @ts-ignore
import PDFDocument from "pdfkit";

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
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Header
      doc.fontSize(18).text(data.teamName + " vs " + (data.opponent || "?"), { align: "left" });
      doc.fontSize(12).text(data.title, { align: "left" });
      doc.moveDown(0.5);

      // Match info
      doc.fontSize(11).text("MATCH", { underline: true });
      doc.fontSize(10);
      doc.text("Date: " + data.dateLabel);
      doc.text("Heure: " + data.timeLabel);
      if (data.meetingTime) doc.text("RDV: " + data.meetingTime);
      if (data.location) doc.text("Lieu: " + data.location);
      doc.moveDown();

      // Planning
      doc.fontSize(11).text("PLANNING", { underline: true });
      doc.fontSize(10);
      if (data.agenda.length > 0) {
        data.agenda.forEach((item) => {
          doc.text((item.time || "--") + " : " + item.label);
        });
      } else {
        doc.text("(Aucun planning)");
      }
      doc.moveDown();

      // Checklist
      doc.fontSize(11).text("CHECKLIST", { underline: true });
      doc.fontSize(10);
      if (data.checklist.length > 0) {
        data.checklist.forEach((item) => {
          doc.text("[ ] " + item);
        });
      } else {
        doc.text("(Aucun item)");
      }
      doc.moveDown();

      // Footer
      doc.fontSize(8).fillColor("#999").text("Genere le " + data.exportedAt, { align: "center" });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
