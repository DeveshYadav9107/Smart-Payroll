import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { COLORS, FONTS, RADIUS } from '../theme/theme';
import { triggerLight } from '../utils/haptics';
import { AppIcon } from './AppIcon';

export function Button({
  title,
  onPress,
  variant = 'navy',
  icon,
  iconWeight = 'regular',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const normalizedVariant = variant === 'primary' ? 'navy' : variant;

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

  const active = variantStyles[normalizedVariant] || variantStyles.navy;

  const animateTo = (toValue) => {
    Animated.spring(scaleAnim, {
      toValue,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  };

  const handlePress = () => {
    if (isDisabled) return;
    triggerLight();
    if (onPress) onPress();
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        style={({ pressed }) => [
          styles.base,
          active.container,
          pressed && !isDisabled ? styles.pressed : null,
          isDisabled ? styles.disabled : null,
        ]}
        onPressIn={() => !isDisabled && animateTo(0.98)}
        onPressOut={() => animateTo(1)}
        onPress={handlePress}
        disabled={isDisabled}
      >
        {loading ? (
          <ActivityIndicator size="small" color={active.iconColor} />
        ) : icon ? (
          <AppIcon
            name={icon}
            size={16}
            color={active.iconColor}
            weight={iconWeight}
          />
        ) : null}
        <Text style={[styles.baseText, active.text, textStyle]}>{title}</Text>
      </Pressable>
    </Animated.View>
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
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    letterSpacing: -0.1,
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
    fontFamily: FONTS.headingSemi,
    color: COLORS.navy,
  },
  outlineContainer: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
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
  pressed: {
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.55,
  },
});
