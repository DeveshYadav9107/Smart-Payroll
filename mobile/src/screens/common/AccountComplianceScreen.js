import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { ShieldCheck, Trash } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING } from '../../theme/theme';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';

export function AccountComplianceScreen() {
  const { user, role } = useAuth();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [showPolicyModalText, setShowPolicyModalText] = useState(false);

  const policyUrl = (process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || '').trim();

  const handleOpenPrivacyPolicy = async () => {
    if (policyUrl) {
      try {
        await WebBrowser.openBrowserAsync(policyUrl);
        return;
      } catch {
        // Fallback below
      }
    }
    setShowPolicyModalText((prev) => !prev);
  };

  const submitDeletionRequest = async () => {
    setError('');
    setNotice('');

    if (role !== 'STUDENT') {
      triggerWarning();
      Alert.alert(
        'Administration Contact Required',
        'Please contact RMS World School Administration (+91 9728035202) to deactivate or remove a staff or admin account.'
      );
      return;
    }

    const trimmedReason =
      reason.trim() || 'Requesting institutional review for account deletion.';

    Alert.alert(
      'Confirm Account Deletion Request',
      'This raises an official ACCOUNT_DELETION ticket with School Administration. Your academic and statutory fee records remain governed by school retention policy. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Request',
          style: 'destructive',
          onPress: async () => {
            setSubmitting(true);
            try {
              const res = await studentApi.createSupportTicket({
                subject: `Account Deletion Request (${user?.rollNumber || user?.userId || 'Student'})`,
                category: 'ACCOUNT_DELETION',
                message: trimmedReason,
              });
              triggerSuccess();
              const tkt = res?.data?.ticket?.ticketNumber;
              setNotice(
                tkt
                  ? `Account deletion request logged (${tkt}). Administration will contact you shortly.`
                  : 'Account deletion request submitted to School Administration.'
              );
              setReason('');
            } catch (err) {
              triggerWarning();
              setError(extractApiError(err, 'Unable to submit account deletion request.'));
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      {/* Privacy Policy */}
      <Card accentColor={COLORS.navy} style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.iconWrap}>
            <ShieldCheck size={20} color={COLORS.navy} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Privacy Policy &amp; Data Protection</Text>
            <Text style={styles.subtitle}>
              RMS World School ERP stores authentication tokens encrypted on-device and
              restricts access strictly by institutional role.
            </Text>
          </View>
        </View>

        <Button
          title={policyUrl ? 'Open Privacy Policy' : 'View Privacy Summary'}
          icon="open-outline"
          variant="outline"
          onPress={handleOpenPrivacyPolicy}
        />

        {showPolicyModalText ? (
          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>
              1. Authentication &amp; Security: Session tokens are stored encrypted in
              device SecureStore and rotated automatically.{'\n'}
              2. Data Collected: Student academic profile, attendance, marks, transport,
              and fee payment proofs uploaded voluntarily by the student/guardian.{'\n'}
              3. Access &amp; Retention: Data is accessible only to authorized school
              authorities and the respective student. Contact admissions@rmsworldschool.edu.in
              for privacy inquiries.
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Account Deletion Request (Play Store Requirement) */}
      <Card accentColor={COLORS.dangerText} style={styles.card}>
        <View style={styles.headerRow}>
          <View style={[styles.iconWrap, styles.dangerIconWrap]}>
            <Trash size={20} color={COLORS.dangerText} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>In-App Account Deletion Request</Text>
            <Text style={styles.subtitle}>
              Submit an official request to deactivate or remove portal access for your
              institution-issued ERP account.
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {notice ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{notice}</Text>
          </View>
        ) : null}

        <Input
          label="Reason for Account Deletion Request"
          value={reason}
          onChangeText={setReason}
          placeholder="e.g., Transferring out of school / leaving institution"
          multiline
          numberOfLines={3}
        />

        <Button
          title={submitting ? 'Submitting Request...' : 'Request Account Deletion'}
          variant="danger"
          icon="alert-circle-outline"
          loading={submitting}
          onPress={submitDeletionRequest}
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
    gap: SPACING.lg,
  },
  card: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  dangerIconWrap: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  title: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textMuted,
  },
  summaryBox: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  summaryText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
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
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
});
