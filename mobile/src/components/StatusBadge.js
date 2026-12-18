import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, RADIUS, STATUS_TONES } from '../theme/theme';

export function StatusBadge({ label, tone = 'neutral', style }) {
  const palette = STATUS_TONES[tone] || STATUS_TONES.neutral;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  text: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
});
