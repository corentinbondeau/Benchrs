import "server-only";
import React from "react";
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import type { ExerciseSchematic } from "@/types";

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
  schema: ExerciseSchematic | null;
}

export interface MatchPrepPdfData {
  teamName: string;
  title: string;
  opponent: string | null;
  dateLabel: string;
  timeLabel: string;
  meetingTime: string | null;
  location: string | null;
  prep: {
    objectives: string[];
    instructions: string | null;
    instructions_schema: ExerciseSchematic | null;
    opponent_strengths: string | null;
    opponent_weaknesses: string | null;
    set_pieces: MatchPrepPdfSetPiece[];
  } | null;
  lineup: MatchPrepPdfLineup | null;
  lineupFieldSvg?: string;
  agenda: { time: string | null; label: string }[];
  checklist: string[];
  exportedAt: string;
  temporaryShirtNumbers: { [playerId: string]: string };
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: "#fff",
  },
  header: {
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: "#2F855A",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#2F855A",
  },
  row: {
    marginBottom: 5,
    fontSize: 11,
  },
  footer: {
    fontSize: 9,
    color: "#999",
    marginTop: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
  },
});

export async function renderMatchPrepPdf(
  data: MatchPrepPdfData
): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            {data.teamName} vs {data.opponent || "?"}
          </Text>
          <Text style={styles.subtitle}>{data.title}</Text>
        </View>

        {/* Match info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Infos du match</Text>
          <Text style={styles.row}>Date: {data.dateLabel}</Text>
          <Text style={styles.row}>Coup d'envoi: {data.timeLabel}</Text>
          {data.meetingTime && (
            <Text style={styles.row}>RDV: {data.meetingTime}</Text>
          )}
          {data.location && (
            <Text style={styles.row}>Lieu: {data.location}</Text>
          )}
        </View>

        {/* Composition */}
        {data.lineup && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📋 Composition — {data.lineup.formationName}</Text>
            
            {data.lineup.starters.length > 0 && (
              <View>
                <Text style={{ fontWeight: "bold", marginBottom: 5 }}>Titulaires:</Text>
                {data.lineup.starters.map((p, i) => {
                  const displayNumber = data.temporaryShirtNumbers?.[p.player.id] !== undefined 
                    ? data.temporaryShirtNumbers[p.player.id]
                    : (p.player.number !== null ? String(p.player.number) : "-");
                  return (
                    <Text key={i} style={styles.row}>
                      {displayNumber}. {p.player.name}
                      {p.player.captain ? " (C)" : ""}
                    </Text>
                  );
                })}
              </View>
            )}

            {data.lineup.bench.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={{ fontWeight: "bold", marginBottom: 5 }}>Remplaçants:</Text>
                {data.lineup.bench.map((p, i) => {
                  const displayNumber = data.temporaryShirtNumbers?.[p.id] !== undefined
                    ? data.temporaryShirtNumbers[p.id]
                    : (p.number !== null ? String(p.number) : "-");
                  return (
                    <Text key={i} style={styles.row}>
                      {displayNumber}. {p.name}
                      {p.captain ? " (C)" : ""}
                    </Text>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Agenda */}
        {data.agenda.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⏱️ Planning</Text>
            {data.agenda.map((item, i) => (
              <Text key={i} style={styles.row}>
                {item.time || "—"} : {item.label}
              </Text>
            ))}
          </View>
        )}

        {/* Checklist */}
        {data.checklist.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>✓ Checklist</Text>
            {data.checklist.map((item, i) => (
              <Text key={i} style={styles.row}>
                ☐ {item}
              </Text>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Généré le {data.exportedAt}</Text>
        </View>
      </Page>
    </Document>
  );

  const { renderToBuffer } = await import("@react-pdf/renderer");
  return renderToBuffer(doc);
}
