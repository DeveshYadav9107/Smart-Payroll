import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Eye, EyeSlash } from 'phosphor-react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/theme';
import { AppIcon } from './AppIcon';

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  editable = true,
  multiline = false,
  numberOfLines = 1,
  error,
  style,
  inputStyle,
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          focused ? styles.fieldFocused : null,
          !editable ? styles.fieldDisabled : null,
          error ? styles.fieldError : null,
          multiline ? styles.fieldMultiline : null,
        ]}
      >
        {icon ? (
          <View style={styles.leftIconBox}>
            <AppIcon
              name={icon}
              size={18}
              color={focused ? COLORS.gold : COLORS.goldDark}
              weight={focused ? 'duotone' : 'regular'}
            />
            <View style={styles.divider} />
          </View>
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSubtle}
          secureTextEntry={secureTextEntry ? hidden : false}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={editable}
          multiline={multiline}
          numberOfLines={numberOfLines}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            inputStyle,
          ]}
        />

        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {hidden ? (
              <Eye size={18} color={COLORS.textMuted} weight="regular" />
            ) : (
              <EyeSlash size={18} color={COLORS.navy} weight="regular" />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SPACING.md,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  fieldFocused: {
    borderColor: COLORS.navy,
    borderWidth: 1.5,
  },
  fieldDisabled: {
    backgroundColor: '#F8FAFC',
    opacity: 0.85,
  },
  fieldError: {
    borderColor: COLORS.dangerText,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 10,
    minHeight: 94,
  },
  leftIconBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
    marginLeft: 10,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.navy,
    paddingVertical: 8,
  },
  inputMultiline: {
    minHeight: 72,
  },
  eyeBtn: {
    paddingLeft: 8,
  },
  errorText: {
    marginTop: 4,
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.dangerText,
  },
});
