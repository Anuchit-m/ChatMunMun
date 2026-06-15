import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

const Button = ({ 
  title, 
  onPress, 
  loading = false, 
  disabled = false, 
  type = 'primary', // 'primary' | 'secondary' | 'danger'
  style, 
  textStyle 
}) => {
  const getBackgroundColor = () => {
    if (disabled && !loading) return Colors.muted;
    switch (type) {
      case 'secondary': return Colors.surface;
      case 'danger': return Colors.danger;
      case 'primary':
      default: return Colors.primary400;
    }
  };

  const getTextColor = () => {
    switch (type) {
      case 'secondary': return Colors.textPrimary;
      case 'danger':
      case 'primary':
      default: return Colors.white;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.button, 
        { backgroundColor: getBackgroundColor() },
        style
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} />
      ) : (
        <Text style={[styles.text, { color: getTextColor() }, textStyle]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  text: {
    fontSize: Typography.md,
    fontWeight: '600',
  },
});

export default Button;
