import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius } from '../constants/theme';

const SkeletonBox = ({ width, height, style }) => {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 750, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[{ width, height, borderRadius: Radius.sm, backgroundColor: Colors.border, opacity }, style]}
    />
  );
};

export const ChatItemSkeleton = () => (
  <View style={styles.row}>
    <SkeletonBox width={50} height={50} style={{ borderRadius: 25 }} />
    <View style={styles.lines}>
      <View style={styles.lineRow}>
        <SkeletonBox width={120} height={14} />
        <SkeletonBox width={32} height={10} />
      </View>
      <SkeletonBox width={200} height={12} style={{ marginTop: 8 }} />
    </View>
  </View>
);

export const ChatListSkeleton = () => (
  <>
    {Array.from({ length: 6 }).map((_, i) => (
      <ChatItemSkeleton key={i} />
    ))}
  </>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  lines: { flex: 1, gap: 0 },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
