/**
 * @benchrs/web-rn - Stats Screen (Player & Team Statistics)
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, ScrollView } from 'react-native';
import { Button, Text, StatCard, MatchStatsRow } from '@benchrs/ui';
import { useEventStore, useTeamStore } from '@benchrs/core';

export function StatsScreen() {
  const { team } = useTeamStore();
  const { events } = useEventStore();

  const teamStats = {
    totalMatches: events.filter((e) => e.type === 'match').length,
    wins: events.filter((e) => e.type === 'match' && e.score_us! > e.score_them!).length,
    losses: events.filter((e) => e.type === 'match' && e.score_us! < e.score_them!).length,
  };

  const winRate = teamStats.totalMatches
    ? Math.round((teamStats.wins / teamStats.totalMatches) * 100)
    : 0;

  return (
    <ScrollView style={styles.container}>
      <Text variant="h2" style={{ marginHorizontal: 16, marginTop: 16, marginBottom: 12 }}>
        Team Stats
      </Text>

      <View style={styles.statRow}>
        <StatCard label="Total Matches" value={teamStats.totalMatches} icon="⚽" />
        <StatCard label="Wins" value={teamStats.wins} icon="🏆" trend="up" />
      </View>

      <View style={styles.statRow}>
        <StatCard label="Losses" value={teamStats.losses} icon="📉" trend="down" />
        <StatCard label="Win Rate" value={`${winRate}%`} icon="📊" />
      </View>

      <Text variant="h3" style={{ marginHorizontal: 16, marginTop: 24, marginBottom: 12 }}>
        Player Stats (Last Match)
      </Text>

      <FlatList
        data={team?.members || []}
        renderItem={({ item }) => (
          <MatchStatsRow
            playerName={item.user_id}
            stats={{
              minutes_played: 90,
              rating: 7.5,
              goals: Math.floor(Math.random() * 3),
              assists: Math.floor(Math.random() * 2),
            }}
          />
        )}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  statRow: { flexDirection: 'row', paddingHorizontal: 8, marginBottom: 12 },
});
