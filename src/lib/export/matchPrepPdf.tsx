import "server-only";
import { Document, Page, Text, View, StyleSheet, Svg, Circle, Rect, Line, Image } from "@react-pdf/renderer";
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

// Styles de base
const baseStyles = {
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
    fontWeight: "bold" as const,
    marginBottom: 4,
    textAlign: "center" as const,
  },
  headerSubtitle: {
    fontSize: 11,
    textAlign: "center" as const,
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 7,
    fontSize: 11,
    fontWeight: "bold" as const,
    marginBottom: 8,
    borderRadius: 3,
  },
  sectionContent: {
    paddingLeft: 8,
  },
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 4,
    paddingBottom: 4,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
  },
  twoColRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
    marginBottom: 10,
  },
  col: {
    flex: 1,
  },
  col50: {
    width: "50%",
  },
  label: {
    width: "35%",
    fontSize: 9,
    fontWeight: "bold" as const,
    color: "#1f2937",
  },
  value: {
    width: "65%",
    fontSize: 9,
    color: "#374151",
  },
  listItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 3,
    fontSize: 8.5,
  },
  bulletPoint: {
    width: 12,
    marginRight: 4,
    color: "#2563eb",
  },
  playerItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 3,
    paddingLeft: 6,
    fontSize: 8.5,
  },
  playerNumber: {
    width: 22,
    color: "#2563eb",
    fontWeight: "bold" as const,
    marginRight: 3,
  },
  playerName: {
    flex: 1,
    color: "#374151",
  },
  captain: {
    color: "#dc2626",
    fontWeight: "bold" as const,
  },
  grid: {
    display: "flex" as const,
    flexDirection: "row" as const,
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
    fontWeight: "bold" as const,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 12,
    color: "#2563eb",
    fontWeight: "bold" as const,
  },
  checkItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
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
    fontWeight: "bold" as const,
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
    textAlign: "center" as const,
  },
  tableHeader: {
    display: "flex" as const,
    flexDirection: "row" as const,
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 5,
    marginBottom: 4,
    borderRadius: 2,
  },
  tableRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    paddingBottom: 3,
    marginBottom: 3,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
    fontSize: 8,
  },
  tableCell: {
    flex: 1,
    paddingLeft: 4,
  },
};

const styles = StyleSheet.create(baseStyles as any);

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const pdf = (
    <Document>
      {/* PAGE 1 - Match Info & Objectifs */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{data.teamName}</Text>
          <Text style={styles.headerSubtitle}>vs {data.opponent || "Adversaire"}</Text>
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

        {/* Objectifs */}
        {data.prep?.objectives && data.prep.objectives.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PLAN OBJECTIFS</Text>
            <View style={styles.sectionContent}>
              {(data.prep.objectives as string[]).map((obj, idx) => (
                <View key={idx} style={styles.listItem}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text>{obj}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Instructions */}
        {data.prep?.instructions && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>DETAILS INSTRUCTIONS</Text>
            <View style={styles.sectionContent}>
              <Text style={{ fontSize: 8.5, color: "#374151", lineHeight: 1.3 }}>
                {data.prep.instructions}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text>📄 Généré le {data.exportedAt}</Text>
        </View>
      </Page>

      {/* PAGE 2 - Composition */}
      {data.lineup && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>COMPOSITION</Text>
            <Text style={styles.headerSubtitle}>{data.lineup.formationName}</Text>
          </View>

          <View style={styles.twoColRow}>
            {/* Titulaires */}
            {data.lineup.starters && data.lineup.starters.length > 0 && (
              <View style={[styles.col50, styles.section]}>
                <Text style={styles.sectionTitle}>TITULAIRES ({data.lineup.starters.length})</Text>
                <View style={styles.sectionContent}>
                  {data.lineup.starters.map((starter, idx) => {
                    const num = data.temporaryShirtNumbers?.[starter.player.id] !== undefined
                      ? data.temporaryShirtNumbers[starter.player.id]
                      : (starter.player.number !== null ? String(starter.player.number) : "-");
                    const captain = starter.player.captain ? " (C)" : "";
                    return (
                      <View key={idx} style={styles.playerItem}>
                        <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                        <Text style={starter.player.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                          {starter.player.name}{captain}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Remplaçants */}
            {data.lineup.bench && data.lineup.bench.length > 0 && (
              <View style={[styles.col50, styles.section]}>
                <Text style={styles.sectionTitle}>REMPLAÇANTS ({data.lineup.bench.length})</Text>
                <View style={styles.sectionContent}>
                  {data.lineup.bench.map((player, idx) => {
                    const num = data.temporaryShirtNumbers?.[player.id] !== undefined
                      ? data.temporaryShirtNumbers[player.id]
                      : (player.number !== null ? String(player.number) : "-");
                    const captain = player.captain ? " (C)" : "";
                    return (
                      <View key={idx} style={styles.playerItem}>
                        <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                        <Text style={player.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                          {player.name}{captain}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          <View style={styles.footer}>
            <Text>📄 Généré le {data.exportedAt}</Text>
          </View>
        </Page>
      )}

      {/* PAGE 3 - Terrain & Stats Adversaire */}
      {data.lineup && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>TERRAIN</Text>
            <Text style={styles.headerSubtitle}>Positionnement des titulaires</Text>
          </View>

          {/* Terrain SVG */}
          <View style={{ marginBottom: 15 }}>
            <Svg viewBox="0 0 300 450" style={{ width: "100%", height: 220 }}>
              {/* Pitch */}
              <Rect x="10" y="10" width="280" height="430" fill="none" stroke="#ffffff" strokeWidth="2" />
              <Rect x="10" y="10" width="280" height="430" fill="#1a5a3a" />
              {/* Center line */}
              <Line x1="150" y1="10" x2="150" y2="440" stroke="#ffffff" strokeWidth="1" />
              {/* Center circle */}
              <Circle cx="150" cy="225" r="45" fill="none" stroke="#ffffff" strokeWidth="1" />
              <Circle cx="150" cy="225" r="2" fill="#ffffff" />
            </Svg>
          </View>

          {/* Numéros positionnés */}
          <View style={styles.section}>
            <Text style={{ fontSize: 8, fontWeight: "bold" as const, marginBottom: 4 }}>Numéros: </Text>
            <Text style={{ fontSize: 8, color: "#374151", lineHeight: 1.4 }}>
              {data.lineup.starters
                .map((p) => {
                  const num = data.temporaryShirtNumbers?.[p.player.id] || p.player.number || "?";
                  return `${num}`;
                })
                .join(" - ")}
            </Text>
          </View>

          {/* Stats Adversaire */}
          {data.opponentStats && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>STATISTIQUES {(data.opponent || "ADVERSAIRE").toUpperCase()}</Text>
              <View style={styles.grid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Buts marqués</Text>
                  <Text style={styles.gridValue}>{data.opponentStats.gf}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Buts encaissés</Text>
                  <Text style={styles.gridValue}>{data.opponentStats.ga}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Différence</Text>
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
                  <Text style={styles.gridLabel}>Défaites</Text>
                  <Text style={styles.gridValue}>{data.opponentStats.losses}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.footer}>
            <Text>📄 Généré le {data.exportedAt}</Text>
          </View>
        </Page>
      )}

      {/* PAGE 4 - Tactique & Historique */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>TACTIQUE & HISTORIQUE</Text>
        </View>

        {/* Instructions avec schéma */}
        {data.prep?.instructions && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>INSTRUCTIONS</Text>
            <View style={styles.sectionContent}>
              <Text style={{ fontSize: 8.5, color: "#374151", lineHeight: 1.3 }}>
                {data.prep.instructions}
              </Text>
              {data.prep.instructions_schema_base64 && (
                <View style={{ marginTop: 8 }}>
                  <Image
                    src={data.prep.instructions_schema_base64}
                    style={{ width: "100%", height: 200 }}
                  />
                </View>
              )}
            </View>
          </View>
        )}

        {/* Tactique - Formation */}
        {data.formationName && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PLAN FORMATION</Text>
            <View style={styles.sectionContent}>
              <View style={styles.row}>
                <Text style={styles.label}>Dispositif:</Text>
                <Text style={styles.value}>{data.formationName}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Points forts adversaire */}
        {data.prep?.opponent_strengths && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>FORCES FORCES ADVERSAIRE</Text>
            <View style={styles.sectionContent}>
              <Text style={{ fontSize: 8.5, color: "#dc2626", lineHeight: 1.3 }}>
                {data.prep.opponent_strengths}
              </Text>
            </View>
          </View>
        )}

        {/* Faiblesses adversaire */}
        {data.prep?.opponent_weaknesses && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>FAIBLESSES FAIBLESSES ADVERSAIRE</Text>
            <View style={styles.sectionContent}>
              <Text style={{ fontSize: 8.5, color: "#059669", lineHeight: 1.3 }}>
                {data.prep.opponent_weaknesses}
              </Text>
            </View>
          </View>
        )}

        {/* Historique */}
        {data.recentMatches && data.recentMatches.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>HISTORIQUE DERNIERS MATCHS vs {(data.opponent || "ADVERSAIRE").toUpperCase()}</Text>
            <View style={styles.sectionContent}>
              {data.recentMatches.map((match, idx) => (
                <View key={idx} style={styles.row}>
                  <Text style={styles.label}>{match.date}</Text>
                  <Text style={styles.value}>{match.opponent}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text>📄 Généré le {data.exportedAt}</Text>
        </View>
      </Page>

      {/* PAGE 5 - Coups de Pied Arrêtés */}
      {data.prep?.set_pieces && data.prep.set_pieces.length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>PLAN COUPS DE PIED ARRÊTÉS</Text>
          </View>

          <View style={styles.sectionContent}>
            {(data.prep.set_pieces as any[]).map((piece, idx) => (
              <View key={idx} style={styles.setpieceBox}>
                <Text style={styles.setpieceTitle}>{piece.label}</Text>
                {piece.takers && piece.takers.length > 0 && (
                  <Text style={styles.setpieceText}>Tireurs: {piece.takers.join(", ")}</Text>
                )}
                {piece.note && (
                  <Text style={styles.setpieceText}>Note: {piece.note}</Text>
                )}
                {piece.schema_base64 && (
                  <View style={{ marginTop: 6 }}>
                    <Image
                      src={piece.schema_base64}
                      style={{ width: "100%", height: 150 }}
                    />
                  </View>
                )}
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <Text>📄 Généré le {data.exportedAt}</Text>
          </View>
        </Page>
      )}

      {/* PAGE 6 - Planning & Checklist */}
      <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>PLANNING & CHECKLIST</Text>
          </View>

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
                  <Text style={{ flex: 1, fontSize: 8.5 }}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text>📄 Généré le {data.exportedAt}</Text>
        </View>
      </Page>
    </Document>
  );

  // Convert to buffer
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const buffer = await renderToBuffer(pdf);
  return buffer as Buffer;
}
