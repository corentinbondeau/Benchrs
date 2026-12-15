/**
 * @benchrs/web-rn - Chat Screen (Team Communication)
 */

import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TextInput, Pressable } from 'react-native';
import { Text, Button } from '@benchrs/ui';
import { useChatStore } from '@benchrs/core';

export function ChatScreen() {
  const { messages, sendMessage } = useChatStore();
  const [input, setInput] = useState('');

  const handleSend = async () => {
    if (!input.trim()) return;
    await sendMessage({
      id: Date.now().toString(),
      user_id: 'current-user',
      message: input,
      timestamp: new Date(),
      team_id: 'current-team',
    });
    setInput('');
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={messages}
        renderItem={({ item }) => (
          <View
            style={[
              styles.messageBubble,
              item.user_id === 'current-user' ? styles.messageSent : styles.messageReceived,
            ]}
          >
            <Text variant="body">{item.message}</Text>
            <Text variant="caption" color="#999999" style={{ marginTop: 4 }}>
              {new Date(item.timestamp).toLocaleTimeString()}
            </Text>
          </View>
        )}
        keyExtractor={(item) => item.id}
        inverted
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={input}
          onChangeText={setInput}
          multiline
        />
        <Pressable onPress={handleSend} style={styles.sendButton}>
          <Text variant="label" color="#FFFFFF">
            Send
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  messageBubble: {
    marginVertical: 4,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    maxWidth: '80%',
  },
  messageSent: { backgroundColor: '#007AFF', alignSelf: 'flex-end' },
  messageReceived: { backgroundColor: '#E0E0E0', alignSelf: 'flex-start' },
  inputContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  sendButton: { backgroundColor: '#007AFF', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, justifyContent: 'center' },
});
