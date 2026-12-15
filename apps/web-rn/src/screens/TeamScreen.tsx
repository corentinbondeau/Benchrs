/**
 * @benchrs/web-rn - Team Screen (Roster, Lineup, Management)
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Button, Text, Card, PlayerRow } from '@benchrs/ui';
import { useTeamStore } from '@benchrs/core';

type TabType = 'roster' | 'lineup' | 'stats';

export function TeamScreen() {
  const { team, members, fetchTeam } = useTeamStore();
  const [tab, setTab] = useState<TabType>('roster');

  useEffect(() => {
    fetchTeam();
  }, []);

  return (
    <View style={styles.container}>
      {/* Header with team name */}
      <Card style={{ marginHorizontal: 16, marginTop: 16 }}>
        <Text variant="h2">{team?.name || 'Team'}</Text>
        <Text variant="caption" color="#666666">
          {members.length} players
        </Text>
      </Card>

      {/* Tab buttons */}
      <View style={styles.tabs}>
        {(['roster', 'lineup', 'stats'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text variant="label" color={tab === t ? '#007AFF' : '#666666'}>
              {t.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      <FlatList
        data={members}
        renderItem={({ item }) => <PlayerRow player={item} showStats={tab === 'stats'} />}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
      />

      <Button fullWidth style={styles.addButton}>
        + Add Player
      </Button>
    </View>
  );
}

import { Pressable } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#007AFF' },
  addButton: { marginHorizontal: 16, marginBottom: 16, marginTop: 12 },
});
