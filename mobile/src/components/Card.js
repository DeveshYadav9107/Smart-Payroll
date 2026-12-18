import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../theme/theme';
import { AppIcon } from './AppIcon';

export function Card({
  children,
  style,
  contentStyle,
  accentColor,
  title,
  subtitle,
  headerIcon,
  rightAction,
}) {
  const hasHeader = Boolean(title);

  return (
    <View
      style={[
        styles.card,
        hasHeader ? styles.cardNoPad : null,
        accentColor ? { borderLeftWidth: 3.5, borderLeftColor: accentColor } : null,
        style,
      ]}
    >
      {hasHeader ? (
        <View style={styles.headerBar}>
          <View style={styles.headerLeft}>
            {headerIcon ? (
              <View style={styles.headerIconBox}>
                <AppIcon name={headerIcon} size={17} color={COLORS.navy} weight="duotone" />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.headerSub} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {rightAction ? <View>{rightAction}</View> : null}
        </View>
      ) : null}

      {hasHeader ? (
        <View style={[styles.bodyPad, contentStyle]}>{children}</View>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  cardNoPad: {
    padding: 0,
    overflow: 'hidden',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderHairline,
    backgroundColor: COLORS.surface,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONTS.headingSemi,
    fontSize: 14,
    letterSpacing: -0.2,
    color: COLORS.navy,
  },
  headerSub: {
    marginTop: 1,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  bodyPad: {
    padding: SPACING.lg,
  },
});
