import "server-only";
import { Document, Page, Text, View, StyleSheet, Svg, Circle, Rect, Line } from "@react-pdf/renderer";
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
  formationName?: string;
  recentMatches?: { date: string; opponent: string }[];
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

// Helper function to generate pitch SVG with players
function PitchTerrainWithPlayers(lineup: MatchPrepPdfLineup, temporaryShirtNumbers: { [playerId: string]: string }) {
  return (
    <View style={{ width: "100%", backgroundColor: "#1a5a3a", padding: 10, borderRadius: 3 }}>
      {/* Pitch using Svg */}
      <Svg viewBox="0 0 300 450" style={{ width: "100%", height: 180 }}>
        {/* Pitch outline */}
        <Rect x="10" y="10" width="280" height="430" fill="none" stroke="#ffffff" strokeWidth="2" />
        {/* Center line */}
        <Line x1="150" y1="10" x2="150" y2="440" stroke="#ffffff" strokeWidth="1" />
        {/* Center circle */}
        <Circle cx="150" cy="225" r="45" fill="none" stroke="#ffffff" strokeWidth="1" />
        <Circle cx="150" cy="225" r="2" fill="#ffffff" />
      </Svg>
      
      {/* Player positions as list below pitch */}
      <Text style={{ fontSize: 8, marginTop: 6, color: "#ffffff", fontWeight: "bold" }}>
        Positions: {lineup.starters.map((p, i) => {
          const num = temporaryShirtNumbers?.[p.player.id] || p.player.number || "?";
          return `${num}`;
        }).join(" - ")}
      </Text>
    </View>
  );
}


const styles = StyleSheet.create({
  page: {
    padding: 15,
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica",
  },
  header: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    padding: 12,
    marginBottom: 15,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 4,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 11,
    textAlign: "center",
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 7,
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
    borderRadius: 3,
  },
  sectionContent: {
    paddingLeft: 8,
  },
  row: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 4,
    paddingBottom: 4,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
  },
  twoColRow: {
    display: "flex",
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  col: {
    flex: 1,
  },
  label: {
    width: "35%",
    fontSize: 9,
    fontWeight: "bold",
    color: "#1f2937",
  },
  value: {
    width: "65%",
    fontSize: 9,
    color: "#374151",
  },
  listItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 3,
    fontSize: 8.5,
  },
  bulletPoint: {
    width: 12,
    marginRight: 4,
    color: "#2563eb",
  },
  playerItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 3,
    paddingLeft: 6,
    fontSize: 8.5,
  },
  playerNumber: {
    width: 22,
    color: "#2563eb",
    fontWeight: "bold",
    marginRight: 3,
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
    marginBottom: 8,
    gap: 6,
  },
  gridItem: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    padding: 6,
    borderRadius: 3,
    borderLeftColor: "#2563eb",
    borderLeftWidth: 2.5,
  },
  gridLabel: {
    fontSize: 7.5,
    color: "#6b7280",
    fontWeight: "bold",
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 12,
    color: "#2563eb",
    fontWeight: "bold",
  },
  checkItem: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 3,
    fontSize: 8.5,
    paddingLeft: 6,
  },
  checkbox: {
    width: 10,
    height: 10,
    borderColor: "#2563eb",
    borderWidth: 1,
    marginRight: 5,
  },
  setpieceBox: {
    backgroundColor: "#f3f4f6",
    padding: 6,
    marginBottom: 6,
    borderLeftColor: "#2563eb",
    borderLeftWidth: 2.5,
    borderRadius: 2,
  },
  setpieceTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#2563eb",
    marginBottom: 2,
  },
  setpieceText: {
    fontSize: 8,
    color: "#374151",
    marginBottom: 1,
  },
  footer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopColor: "#e5e7eb",
    borderTopWidth: 1,
    fontSize: 7.5,
    color: "#9ca3af",
    textAlign: "center",
  },
  twoCol: {
    display: "flex",
    flexDirection: "row",
    gap: 10,
  },
  col50: {
    width: "50%",
  },
});

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const pdf = (
    <Document>
      {/* PAGE 1 - Header & Match Info & Opponent Stats */}
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{data.teamName}</Text>
          <Text style={styles.headerSubtitle}>vs {data.opponent || "Adversaire"}</Text>
          <Text style={styles.headerSubtitle}>{data.title}</Text>
        </View>

        {/* Match Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 INFOS MATCH</Text>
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
            <Text style={styles.sectionTitle}>⚽ STATS {(data.opponent || "ADVERSAIRE").toUpperCase()}</Text>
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
                <Text style={styles.gridLabel}>Difference</Text>
                <Text style={styles.gridValue}>{data.opponentStats.gf - data.opponentStats.ga}</Text>
              </View>
            </View>
            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Victoires</Text>
                <Text style={styles.gridValue}>{data.opponentStats.wins}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Nuls</Text>
                <Text style={styles.gridValue}>{data.opponentStats.draws}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Defaites</Text>
                <Text style={styles.gridValue}>{data.opponentStats.losses}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Objectives */}
        {data.prep?.objectives && data.prep.objectives.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🎯 OBJECTIFS</Text>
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
            <Text style={styles.sectionTitle}>📋 INSTRUCTIONS</Text>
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

      {/* PAGE 2 - Composition & Terrain */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>👥 COMPOSITION</Text>
          <Text style={styles.headerSubtitle}>{data.lineup?.formationName || data.formationName || "Formation"}</Text>
        </View>

        {/* Starters & Bench side by side */}
        {data.lineup && (
          <View style={styles.twoCol}>
            {/* Starters */}
            {data.lineup.starters && data.lineup.starters.length > 0 && (
              <View style={[styles.col50, styles.section]}>
                <Text style={styles.sectionTitle}>TITULAIRES ({data.lineup.starters.length})</Text>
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
            {data.lineup.bench && data.lineup.bench.length > 0 && (
              <View style={[styles.col50, styles.section]}>
                <Text style={styles.sectionTitle}>REMPLACANTS ({data.lineup.bench.length})</Text>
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
          </View>
        )}

        {/* Terrain SVG */}
        {data.lineup?.starters && data.lineup.starters.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏟️ TERRAIN</Text>
            <View style={{ backgroundColor: "#1f2937", padding: 8, borderRadius: 3, minHeight: 220 }}>
              {PitchTerrainWithPlayers(data.lineup, data.temporaryShirtNumbers)}
            </View>
          </View>
        )}
      </Page>

      {/* PAGE 3 - Tactique & Historique */}
      <Page size="A4" style={styles.page}>
        {/* Tactique - Formation name & strategy */}
        {data.formationName && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚔️ TACTIQUE</Text>
            <View style={styles.sectionContent}>
              <View style={styles.row}>
                <Text style={styles.label}>Formation:</Text>
                <Text style={styles.value}>{data.formationName}</Text>
              </View>
              {data.prep?.opponent_strengths && (
                <View style={[styles.row, { marginTop: 8 }]}>
                  <Text style={[styles.label, { fontWeight: "bold", color: "#dc2626" }]}>Points forts adversaire:</Text>
                  <Text style={styles.value}>{data.prep.opponent_strengths}</Text>
                </View>
              )}
              {data.prep?.opponent_weaknesses && (
                <View style={styles.row}>
                  <Text style={[styles.label, { fontWeight: "bold", color: "#16a34a" }]}>Faiblesses adversaire:</Text>
                  <Text style={styles.value}>{data.prep.opponent_weaknesses}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Historique - Recent matches */}
        {data.recentMatches && data.recentMatches.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📊 HISTORIQUE</Text>
            <View style={styles.sectionContent}>
              <Text style={{ fontSize: 8.5, marginBottom: 4, color: "#6b7280" }}>
                Derniers matchs contre {data.opponent || "cet adversaire"}:
              </Text>
              {data.recentMatches.map((match, idx) => (
                <View key={idx} style={styles.row}>
                  <Text style={[styles.label, { fontSize: 8 }]}>{match.date}</Text>
                  <Text style={[styles.value, { fontSize: 8 }]}>{match.opponent}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Page>

      {/* PAGE 3 - Set Pieces (detailed) */}
      {data.prep?.set_pieces && data.prep.set_pieces.length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🎯 COUPS DE PIED ARRETES</Text>
            <Text style={styles.headerSubtitle}>{data.prep.set_pieces.length} situations</Text>
          </View>

          <View style={styles.sectionContent}>
            {data.prep.set_pieces.map((sp: any, idx: number) => (
              <View key={idx} style={styles.setpieceBox}>
                <Text style={styles.setpieceTitle}>→ {sp.label}</Text>
                {sp.takers && sp.takers.length > 0 && (
                  <Text style={styles.setpieceText}>
                    <Text style={{ fontWeight: "bold" }}>Tireurs:</Text> {sp.takers.join(", ")}
                  </Text>
                )}
                {sp.note && (
                  <Text style={[styles.setpieceText, { fontStyle: "italic", color: "#6b7280" }]}>
                    💡 {sp.note}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </Page>
      )}

      {/* PAGE 4 - Planning & Checklist */}
      <Page size="A4" style={styles.page}>
        {/* Planning */}
        {data.agenda.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⏰ PLANNING</Text>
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
            <Text style={styles.sectionTitle}>✅ CHECKLIST</Text>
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
          <Text>📄 Genere le {data.exportedAt}</Text>
        </View>
      </Page>
    </Document>
  );

  // Convert to buffer
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const buffer = await renderToBuffer(pdf);
  return buffer as Buffer;
}
