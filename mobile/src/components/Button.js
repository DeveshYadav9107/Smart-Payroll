import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme/theme';

export function Button({
  title,
  onPress,
  variant = 'navy',
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;

  const variantStyles = {
    navy: {
      container: styles.navyContainer,
      text: styles.navyText,
      iconColor: COLORS.goldLight,
    },
    gold: {
      container: styles.goldContainer,
      text: styles.goldText,
      iconColor: COLORS.navy,
    },
    outline: {
      container: styles.outlineContainer,
      text: styles.outlineText,
      iconColor: COLORS.navy,
    },
    danger: {
      container: styles.dangerContainer,
      text: styles.dangerText,
      iconColor: COLORS.dangerText,
    },
  };

  const active = variantStyles[variant] || variantStyles.navy;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        active.container,
        isDisabled ? styles.disabled : null,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.82}
    >
      {loading ? (
        <ActivityIndicator size="small" color={active.iconColor} />
      ) : icon ? (
        <Ionicons name={icon} size={16} color={active.iconColor} />
      ) : null}
      <Text style={[styles.baseText, active.text, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  baseText: {
    fontSize: 13,
    fontWeight: '700',
  },
  navyContainer: {
    backgroundColor: COLORS.navy,
  },
  navyText: {
    color: COLORS.white,
  },
  goldContainer: {
    backgroundColor: COLORS.gold,
  },
  goldText: {
    color: COLORS.navy,
  },
  outlineContainer: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  outlineText: {
    color: COLORS.navy,
  },
  dangerContainer: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  dangerText: {
    color: COLORS.dangerText,
  },
  disabled: {
    opacity: 0.55,
  },
});
