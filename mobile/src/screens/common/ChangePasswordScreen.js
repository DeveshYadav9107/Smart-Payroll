import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Key } from 'phosphor-react-native';
import { authApi, extractApiError } from '../../api/authApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { COLORS, FONTS, RADIUS, SPACING } from '../../theme/theme';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';

export function ChangePasswordScreen() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      triggerWarning();
      setError('All password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      triggerWarning();
      setError('New password and confirm password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await authApi.changePassword({
        oldPassword,
        newPassword,
        confirmPassword,
      });
      triggerSuccess();
      setSuccess(
        res.message ||
          'Password changed successfully. Other active sessions were signed out.'
      );
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Failed to change password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      <Card accentColor={COLORS.gold}>
        <View style={styles.headerRow}>
          <View style={styles.iconWrap}>
            <Key size={20} color={COLORS.goldDark} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Update Account Password</Text>
            <Text style={styles.subtitle}>
              Use at least 8 characters with uppercase, lowercase, number, and special
              character.
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}

        <Input
          label="Current Password"
          value={oldPassword}
          onChangeText={setOldPassword}
          placeholder="Enter current password"
          icon="lock-open-outline"
          secureTextEntry
          autoCapitalize="none"
        />

        <Input
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Enter strong new password"
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
        />

        <Input
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter new password"
          icon="checkmark-circle-outline"
          secureTextEntry
          autoCapitalize="none"
        />

        <Button
          title={saving ? 'Updating Password...' : 'Change Password'}
          onPress={handleSubmit}
          loading={saving}
          icon="shield-checkmark-outline"
          iconWeight="duotone"
          variant="navy"
          style={{ marginTop: 4 }}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  content: {
    padding: SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: SPACING.lg,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textMuted,
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  errorText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  successBox: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
});
