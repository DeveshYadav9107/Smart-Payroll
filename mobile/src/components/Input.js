import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../theme/theme';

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
            <Ionicons name={icon} size={18} color={COLORS.gold} />
            <View style={styles.divider} />
          </View>
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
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
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={18}
              color={COLORS.textMuted}
            />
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
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navy,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  fieldFocused: {
    borderColor: COLORS.gold,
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
    minHeight: 92,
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
    fontSize: 11,
    color: COLORS.dangerText,
    fontWeight: '500',
  },
});
