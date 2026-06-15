import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

export const MessageTick = ({ status }) => {
  if (status === 'read') {
    return (
      <View style={styles.wrap}>
        <Ionicons name="checkmark" size={12} color={Colors.primary600} style={styles.tick1} />
        <Ionicons name="checkmark" size={12} color={Colors.primary600} style={styles.tick2} />
      </View>
    );
  }
  if (status === 'delivered') {
    return (
      <View style={styles.wrap}>
        <Ionicons name="checkmark" size={12} color={Colors.textMuted} style={styles.tick1} />
        <Ionicons name="checkmark" size={12} color={Colors.textMuted} style={styles.tick2} />
      </View>
    );
  }
  // sent
  return <Ionicons name="checkmark" size={12} color={Colors.textMuted} />;
};

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row' },
  tick1: { marginRight: -6 },
  tick2: {},
});
