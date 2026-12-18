import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr, getInitials } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const GENDERS = ['Male', 'Female', 'Other'];
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

function toInputDate(v) {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function StaffProfileScreen() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await staffApi.getProfile();
      const p = res.data?.profile || null;
      setProfile(p);
      if (p) {
        setPhone(p.phone || '');
        setEmergencyContact(p.emergencyContact || '');
        setGender(p.gender || '');
        setDateOfBirth(toInputDate(p.dateOfBirth));
        setAddress(p.address || '');
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff profile.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  const pickPhoto = async (source) => {
    setError('');
    setNotice('');
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Camera permission is required.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setError('Media library permission is required.');
          return;
        }
      }

      const resPick =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });

      if (resPick.canceled || !resPick.assets?.[0]) return;
      const asset = resPick.assets[0];
      if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
        triggerWarning();
        setError('Profile photo must not exceed 3 MB.');
        return;
      }

      setUploadingPhoto(true);
      const res = await staffApi.uploadPhoto({
        uri: asset.uri,
        name: asset.fileName || 'staff-photo.jpg',
        mimeType: asset.mimeType || 'image/jpeg',
      });
      if (res.data?.profile) {
        setProfile(res.data.profile);
      }
      await refreshProfile();
      triggerSuccess();
      setNotice(res.message || 'Profile photo updated.');
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Failed to upload profile photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setNotice('');
    if (dateOfBirth.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) {
      triggerWarning();
      setError('Date of Birth must be YYYY-MM-DD (or leave blank).');
      return;
    }

    setSaving(true);
    try {
      const res = await staffApi.updateProfile({
        phone: phone.trim(),
        emergencyContact: emergencyContact.trim(),
        gender: gender.trim(),
        dateOfBirth: dateOfBirth.trim() || null,
        address: address.trim(),
      });
      if (res.data?.profile) {
        setProfile(res.data.profile);
      }
      triggerSuccess();
      setNotice(res.message || 'Personal information updated.');
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading staff profile..." />;
  }

  const fullName = `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'Staff';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadProfile(true)}
          colors={[COLORS.navy]}
        />
      }
    >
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

      {/* Photo & Identity */}
      <Card accentColor={COLORS.gold} style={styles.card}>
        <View style={styles.avatarBlock}>
          {profile?.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.initials}>{getInitials(fullName)}</Text>
            </View>
          )}
          <Text style={styles.name}>{fullName}</Text>
          <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
            {profile?.staffId || 'N/A'} • {profile?.designation || profile?.employeeRole}
          </Text>
          <Text style={styles.dept}>{profile?.department?.name || 'Department'}</Text>

          <View style={styles.photoBtns}>
            <Button
              title={uploadingPhoto ? 'Uploading...' : 'Gallery Photo'}
              icon="images-outline"
              variant="outline"
              loading={uploadingPhoto}
              onPress={() => pickPhoto('gallery')}
              style={{ flex: 1 }}
            />
            <Button
              title="Camera"
              icon="camera-outline"
              variant="outline"
              disabled={uploadingPhoto}
              onPress={() => pickPhoto('camera')}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </Card>

      {/* Editable Personal Details */}
      <Card accentColor={COLORS.navy} style={styles.card}>
        <Text style={styles.sectionHeader}>Editable Contact Information</Text>
        <Input
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          icon="call-outline"
          keyboardType="phone-pad"
          inputStyle={TYPOGRAPHY.tabular}
        />
        <Input
          label="Emergency Contact"
          value={emergencyContact}
          onChangeText={setEmergencyContact}
          icon="medkit-outline"
          keyboardType="phone-pad"
          inputStyle={TYPOGRAPHY.tabular}
        />

        <Text style={styles.label}>Gender</Text>
        <View style={styles.genderRow}>
          {GENDERS.map((g) => {
            const active = gender === g;
            return (
              <TouchableOpacity
                key={g}
                onPress={() => {
                  triggerLight();
                  setGender(g);
                }}
                style={[styles.genderPill, active ? styles.genderPillActive : null]}
              >
                <Text
                  style={[
                    styles.genderText,
                    active ? styles.genderTextActive : null,
                  ]}
                >
                  {g}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input
          label="Date of Birth (YYYY-MM-DD)"
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          placeholder="1992-05-14"
          autoCapitalize="none"
          inputStyle={TYPOGRAPHY.tabular}
        />
        <Input
          label="Address"
          value={address}
          onChangeText={setAddress}
          multiline
          numberOfLines={3}
        />

        <Button
          title={saving ? 'Saving...' : 'Save Personal Info'}
          icon="save-outline"
          iconWeight="duotone"
          variant="navy"
          loading={saving}
          onPress={handleSave}
        />
      </Card>

      {/* Read-Only Job, Bank & Salary */}
      <Card style={styles.card}>
        <Text style={styles.sectionHeader}>Job, Bank &amp; Salary Structure (Read-Only)</Text>
        <View style={styles.roList}>
          {[
            { label: 'Email', value: profile?.email || '—' },
            { label: 'Staff ID', value: profile?.staffId || '—', tabular: true },
            { label: 'Bank Name', value: profile?.bankName || '—' },
            { label: 'Account No', value: profile?.bankAccountNo || '—', tabular: true },
            { label: 'IFSC / PAN', value: [profile?.ifscCode, profile?.panNumber].filter(Boolean).join(' / ') || '—', tabular: true },
            { label: 'Basic Salary', value: formatInr(profile?.baseSalary), tabular: true },
            { label: 'HRA + Allowances', value: formatInr(Number(profile?.hra || 0) + Number(profile?.allowances || 0)), tabular: true },
            { label: 'Gross Salary', value: formatInr(profile?.grossSalary), tabular: true },
            { label: 'PF + Tax Deduction', value: formatInr(Number(profile?.pfDeduction || 0) + Number(profile?.taxDeduction || 0)), tabular: true },
            { label: 'Estimated Net Salary', value: formatInr(profile?.netSalary), tabular: true },
          ].map((row) => (
            <View key={row.label} style={styles.roRow}>
              <Text style={styles.roLbl}>{row.label}</Text>
              <Text style={[styles.roVal, row.tabular ? TYPOGRAPHY.tabularSemi : null]}>
                {row.value}
              </Text>
            </View>
          ))}
        </View>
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
    padding: SPACING.md,
    paddingBottom: 28,
    gap: 12,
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
  card: {
    padding: SPACING.lg,
  },
  avatarBlock: {
    alignItems: 'center',
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.surfaceMuted,
  },
  avatarFallback: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.headingExtra,
    fontSize: 22,
    color: COLORS.goldLight,
  },
  name: {
    marginTop: 8,
    fontFamily: FONTS.headingBold,
    fontSize: 16,
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  dept: {
    marginTop: 2,
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldDark,
  },
  photoBtns: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  sectionHeader: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
    marginBottom: 12,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  genderPill: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    paddingVertical: 9,
    alignItems: 'center',
  },
  genderPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  genderText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  genderTextActive: {
    color: COLORS.goldLight,
  },
  roList: {
    gap: 8,
  },
  roRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderHairline,
  },
  roLbl: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  roVal: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    textAlign: 'right',
    flexShrink: 1,
  },
});
