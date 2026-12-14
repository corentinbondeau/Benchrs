import "server-only";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import React from "react";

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

const styles = StyleSheet.create({
  page: {
    padding: 20,
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica",
  },
  header: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    padding: 15,
    marginBottom: 20,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 5,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 12,
    textAlign: "center",
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 8,
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 10,
    borderRadius: 3,
  },
  sectionContent: {
    paddingLeft: 10,
  },
  row: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 5,
    paddingBottom: 5,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
  },
  label: {
    width: "30%",
    fontSize: 10,
    fontWeight: "bold",
    color: "#1f2937",
  },
  value: {
    width: "70%",
    fontSize: 10,
    color: "#374151",
  },
  listItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 4,
    fontSize: 9,
  },
  bulletPoint: {
    width: 15,
    marginRight: 5,
    color: "#2563eb",
  },
  playerItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 4,
    paddingLeft: 10,
    fontSize: 9,
  },
  playerNumber: {
    width: 25,
    color: "#2563eb",
    fontWeight: "bold",
    marginRight: 5,
  },
  playerName: {
    flex: 1,
    color: "#374151",
  },
  captain: {
    color: "#dc2626",
    fontWeight: "bold",
  },
  grid: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 10,
    gap: 10,
  },
  gridItem: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    padding: 8,
    borderRadius: 3,
    borderLeftColor: "#2563eb",
    borderLeftWidth: 3,
  },
  gridLabel: {
    fontSize: 8,
    color: "#6b7280",
    fontWeight: "bold",
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 14,
    color: "#2563eb",
    fontWeight: "bold",
  },
  checkItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 4,
    fontSize: 9,
    paddingLeft: 10,
  },
  checkbox: {
    width: 12,
    height: 12,
    borderColor: "#2563eb",
    borderWidth: 1,
    marginRight: 6,
  },
  footer: {
    marginTop: 20,
    paddingTop: 10,
    borderTopColor: "#e5e7eb",
    borderTopWidth: 1,
    fontSize: 8,
    color: "#9ca3af",
    textAlign: "center",
  },
});

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const pdf = (
    <Document>
      {/* PAGE 1 - Match Info & Prep */}
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{data.teamName} vs {data.opponent || "?"}</Text>
          <Text style={styles.headerSubtitle}>{data.title}</Text>
        </View>

        {/* Match Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>INFOS MATCH</Text>
          <View style={styles.sectionContent}>
            <View style={styles.row}>
              <Text style={styles.label}>Date:</Text>
              <Text style={styles.value}>{data.dateLabel}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Heure:</Text>
              <Text style={styles.value}>{data.timeLabel}</Text>
            </View>
            {data.meetingTime && (
              <View style={styles.row}>
                <Text style={styles.label}>RDV:</Text>
                <Text style={styles.value}>{data.meetingTime}</Text>
              </View>
            )}
            {data.location && (
              <View style={styles.row}>
                <Text style={styles.label}>Lieu:</Text>
                <Text style={styles.value}>{data.location}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Opponent Stats */}
        {data.opponentStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>STATS ADVERSAIRE - {data.opponent || "Adversaire"}</Text>
            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Buts marques</Text>
                <Text style={styles.gridValue}>{data.opponentStats.gf}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Buts encaisses</Text>
                <Text style={styles.gridValue}>{data.opponentStats.ga}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>V/N/D</Text>
                <Text style={styles.gridValue}>{data.opponentStats.wins}/{data.opponentStats.draws}/{data.opponentStats.losses}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Objectives */}
        {data.prep?.objectives && data.prep.objectives.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>OBJECTIFS</Text>
            <View style={styles.sectionContent}>
              {data.prep.objectives.map((obj: string, idx: number) => (
                <View key={idx} style={styles.listItem}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text>{obj}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Instructions */}
        {data.prep?.instructions && data.prep.instructions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>INSTRUCTIONS</Text>
            <View style={styles.sectionContent}>
              {data.prep.instructions.map((instr: string, idx: number) => (
                <View key={idx} style={styles.listItem}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text>{instr}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Page>

      {/* PAGE 2 - Composition */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>COMPOSITION</Text>
          <Text style={styles.headerSubtitle}>{data.lineup?.formationName || "Formation"}</Text>
        </View>

        {/* Starters */}
        {data.lineup?.starters && data.lineup.starters.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>TITULAIRES</Text>
            <View style={styles.sectionContent}>
              {data.lineup.starters.map((p, idx) => {
                const num = data.temporaryShirtNumbers?.[p.player.id] !== undefined
                  ? data.temporaryShirtNumbers[p.player.id]
                  : (p.player.number !== null ? String(p.player.number) : "-");
                const captain = p.player.captain ? " (C)" : "";
                return (
                  <View key={idx} style={styles.playerItem}>
                    <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                    <Text style={p.player.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                      {p.player.name}{captain}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Bench */}
        {data.lineup?.bench && data.lineup.bench.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>REMPLACANTS</Text>
            <View style={styles.sectionContent}>
              {data.lineup.bench.map((p, idx) => {
                const num = data.temporaryShirtNumbers?.[p.id] !== undefined
                  ? data.temporaryShirtNumbers[p.id]
                  : (p.number !== null ? String(p.number) : "-");
                const captain = p.captain ? " (C)" : "";
                return (
                  <View key={idx} style={styles.playerItem}>
                    <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                    <Text style={p.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                      {p.name}{captain}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Page>

      {/* PAGE 3 - Set Pieces & Planning */}
      <Page size="A4" style={styles.page}>
        {/* Set Pieces */}
        {data.prep?.set_pieces && data.prep.set_pieces.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>COUPS DE PIED ARRETES</Text>
            <View style={styles.sectionContent}>
              {data.prep.set_pieces.map((sp: any, idx: number) => (
                <View key={idx} style={{ marginBottom: 10, paddingBottom: 10, borderBottomColor: "#e5e7eb", borderBottomWidth: 0.5 }}>
                  <Text style={{ fontWeight: "bold", fontSize: 10, color: "#2563eb", marginBottom: 3 }}>
                    {sp.label}
                  </Text>
                  {sp.takers && sp.takers.length > 0 && (
                    <Text style={{ fontSize: 9, color: "#374151" }}>
                      Tireurs: {sp.takers.join(", ")}
                    </Text>
                  )}
                  {sp.note && (
                    <Text style={{ fontSize: 9, color: "#6b7280", fontStyle: "italic" }}>
                      Note: {sp.note}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Planning */}
        {data.agenda.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PLANNING</Text>
            <View style={styles.sectionContent}>
              {data.agenda.map((item, idx) => (
                <View key={idx} style={styles.row}>
                  <Text style={styles.label}>{item.time || "--"}</Text>
                  <Text style={styles.value}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Checklist */}
        {data.checklist.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CHECKLIST</Text>
            <View style={styles.sectionContent}>
              {data.checklist.map((item, idx) => (
                <View key={idx} style={styles.checkItem}>
                  <View style={styles.checkbox} />
                  <Text>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text>Genere le {data.exportedAt}</Text>
        </View>
      </Page>
    </Document>
  );

  // Convert to buffer
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const buffer = await renderToBuffer(pdf);
  return buffer as Buffer;
}
