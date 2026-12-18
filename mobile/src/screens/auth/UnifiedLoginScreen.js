import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Envelope,
  GraduationCap,
  Info,
  Phone,
  Question,
  ShieldCheck,
  Warning,
  WarningCircle,
  X,
} from 'phosphor-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isApiConfigured } from '../../api/apiClient';
import { extractApiError } from '../../api/authApi';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const RMS_LOGO = require('../../../assets/rms-logo.png');

export function UnifiedLoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'forgot' | 'info' | null

  const apiReady = isApiConfigured();

  const handleSubmit = async () => {
    setError('');
    if (!apiReady) {
      triggerWarning();
      setError('EXPO_PUBLIC_API_BASE_URL is blank in mobile/.env.');
      return;
    }
    if (!identifier.trim() || !password) {
      triggerWarning();
      setError('Please enter both User ID and Password.');
      return;
    }

    triggerLight();
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      triggerSuccess();
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Invalid User ID or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 0) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* Top Metallic-to-Soft Gold Gradient Brand Band */}
        <LinearGradient
          colors={[COLORS.goldBright, COLORS.goldSoft, COLORS.white]}
          locations={[0, 0.56, 1]}
          style={[styles.topBand, { paddingTop: Math.max(insets.top, 20) + 16 }]}
        >
          <Image source={RMS_LOGO} style={styles.logo} resizeMode="contain" />
          <Text style={styles.schoolTitle}>RMS WORLD SCHOOL</Text>
          <Text style={styles.schoolSubtitle}>RMS Group of Institutions</Text>
          <Text style={styles.tagline}>
            &ldquo;We Prepare Students For Life, Not Just For Tests.&rdquo;
          </Text>
        </LinearGradient>

        {/* Middle Pure-White Form Band */}
        <View style={styles.middleBand}>
          {!apiReady ? (
            <View style={styles.warningBox}>
              <WarningCircle size={17} color={COLORS.warningText} weight="duotone" />
              <Text style={styles.warningText}>
                Configure EXPO_PUBLIC_API_BASE_URL in mobile/.env before signing in.
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Warning size={17} color={COLORS.dangerText} weight="duotone" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Input
            label="User ID"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="User ID (e.g. STU-1001, TCH-1001, or Email)"
            icon="user"
            autoCapitalize="none"
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            icon="lock"
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.88}
            style={[styles.signInTouch, loading ? styles.btnDisabled : null]}
          >
            <LinearGradient
              colors={[COLORS.gold, COLORS.goldLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.signInGrad}
            >
              <Text style={styles.signInText}>
                {loading ? 'Signing In...' : 'Sign In'}
              </Text>
              <ArrowRight size={18} color={COLORS.navy} weight="bold" />
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                triggerLight();
                setModalMode('forgot');
              }}
              activeOpacity={0.8}
            >
              <Question size={15} color={COLORS.goldDark} weight="duotone" />
              <Text style={styles.secondaryBtnText}>Forgot Password ?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                triggerLight();
                setModalMode('info');
              }}
              activeOpacity={0.8}
            >
              <Info size={15} color={COLORS.goldDark} weight="duotone" />
              <Text style={styles.secondaryBtnText}>School Info</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom White-to-Gold Institutional Footer Band */}
        <LinearGradient
          colors={[COLORS.white, '#F6E9C8', '#E3C170']}
          locations={[0, 0.5, 1]}
          style={styles.bottomBand}
        >
          <Text style={styles.footerEyebrow}>RMS GROUP OF INSTITUTIONS</Text>
          <View style={styles.cbseRow}>
            <Text style={styles.cbseMain}>CBSE AFFILIATED</Text>
            <Text style={styles.cbseDot}>•</Text>
            <Text style={[styles.cbseAff, TYPOGRAPHY.tabularSemi]}>AFF. NO. 530672</Text>
          </View>
          <View style={styles.coachingPill}>
            <Text style={styles.coachingPillText}>
              SCHOOL + COACHING IN A SINGLE FEE
            </Text>
          </View>
          <View style={styles.campusBox}>
            <Text style={styles.campusText}>
              Rewari (Sec. 4) • Sulkha • Dharuhera
            </Text>
            <Text style={[styles.campusSubText, TYPOGRAPHY.tabular]}>
              Admissions Open 2027-28 (Nursery to XII)
            </Text>
          </View>
        </LinearGradient>
      </ScrollView>

      {/* Helpdesk / School Info Modal */}
      <Modal
        visible={Boolean(modalMode)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalMode(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setModalMode(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={styles.modalIconCircle}>
                {modalMode === 'forgot' ? (
                  <ShieldCheck size={22} color={COLORS.navy} weight="duotone" />
                ) : (
                  <GraduationCap size={22} color={COLORS.navy} weight="duotone" />
                )}
              </View>
              <Text style={styles.modalTitle}>
                {modalMode === 'forgot'
                  ? 'Password Reset Helpdesk'
                  : 'RMS World School Information'}
              </Text>
              <TouchableOpacity onPress={() => setModalMode(null)}>
                <X size={20} color={COLORS.textMuted} weight="bold" />
              </TouchableOpacity>
            </View>

            {modalMode === 'forgot' ? (
              <View style={styles.modalBody}>
                <Text style={styles.modalText}>
                  Password resets are handled by RMS World School Administration. Please
                  contact the ERP Helpdesk with your User ID to get a new password issued.
                </Text>
                <TouchableOpacity
                  style={styles.contactRow}
                  onPress={() => Linking.openURL('tel:+919728035202').catch(() => {})}
                >
                  <Phone size={16} color={COLORS.goldDark} weight="duotone" />
                  <Text style={[styles.contactText, TYPOGRAPHY.tabularSemi]}>
                    +91 9728035202
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.contactRow}
                  onPress={() =>
                    Linking.openURL('mailto:admissions@rmsworldschool.edu.in').catch(() => {})
                  }
                >
                  <Envelope size={16} color={COLORS.goldDark} weight="duotone" />
                  <Text style={styles.contactText}>admissions@rmsworldschool.edu.in</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.modalBody}>
                <Text style={styles.modalText}>
                  RMS Group of Institutions is CBSE Affiliated (Affiliation No. 530672),
                  offering Nursery to Class XII with integrated school + coaching in a
                  single fee structure.
                </Text>
                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Campuses</Text>
                  <Text style={styles.infoValue}>
                    Rewari (Sector 4) • Sulkha • Dharuhera
                  </Text>
                  <Text style={[styles.infoLabel, { marginTop: 8 }]}>Admissions</Text>
                  <Text style={[styles.infoValue, TYPOGRAPHY.tabular]}>
                    Academic Session 2027-28 Open • Helpline: +91 9728035202
                  </Text>
                </View>
              </View>
            )}

            <Button
              title="Close"
              variant="navy"
              onPress={() => setModalMode(null)}
              style={{ marginTop: SPACING.md }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: COLORS.white,
  },
  topBand: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingBottom: 18,
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 10,
  },
  schoolTitle: {
    fontFamily: FONTS.headingExtra,
    fontSize: 22,
    color: COLORS.navy,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  schoolSubtitle: {
    marginTop: 2,
    fontFamily: FONTS.headingSemi,
    fontSize: 12,
    color: COLORS.navyLight,
    textAlign: 'center',
  },
  tagline: {
    marginTop: 6,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.goldDark,
    textAlign: 'center',
  },
  middleBand: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  warningText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.warningText,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  signInTouch: {
    marginTop: 6,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    ...SHADOWS.soft,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  signInGrad: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signInText: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  secondaryRow: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    paddingVertical: 11,
  },
  secondaryBtnText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
  },
  bottomBand: {
    flex: 1,
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.xl,
    paddingTop: 28,
    paddingBottom: 24,
  },
  footerEyebrow: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: COLORS.navy,
  },
  cbseRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cbseMain: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  cbseDot: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.goldDark,
  },
  cbseAff: {
    fontSize: 13,
    color: COLORS.goldDark,
  },
  coachingPill: {
    marginTop: 10,
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  coachingPillText: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    color: COLORS.goldLight,
    letterSpacing: 0.4,
  },
  campusBox: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(10, 34, 64, 0.22)',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  campusText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 11,
    color: COLORS.navy,
  },
  campusSubText: {
    marginTop: 2,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.62)',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.xl,
    ...SHADOWS.soft,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.md,
  },
  modalIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    flex: 1,
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  modalBody: {
    gap: 10,
  },
  modalText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  contactText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.navy,
  },
  infoBox: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  infoLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.goldDark,
  },
  infoValue: {
    marginTop: 2,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.navy,
  },
});
