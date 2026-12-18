import React, { useCallback, useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export function StudentProfileScreen() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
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
      const res = await studentApi.getProfile();
      const p = res.data?.profile || null;
      setProfile(p);
      if (p) {
        setPhone(p.phone || '');
        setGuardianPhone(p.guardianPhone || '');
        setAddress(p.address || '');
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student profile.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  const pickAndUploadPhoto = async (source) => {
    setError('');
    setNotice('');
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Camera permission is required to capture a profile photo.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setError('Media library permission is required to choose a profile photo.');
          return;
        }
      }

      const pickerRes =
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

      if (pickerRes.canceled || !pickerRes.assets?.[0]) return;
      const asset = pickerRes.assets[0];
      if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
        triggerWarning();
        setError('Profile photo must be 3 MB or smaller.');
        return;
      }

      setUploadingPhoto(true);
      const res = await studentApi.uploadPhoto({
        uri: asset.uri,
        name: asset.fileName || 'student-photo.jpg',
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

  const handleSaveContact = async () => {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const res = await studentApi.updateProfile({
        phone: phone.trim(),
        guardianPhone: guardianPhone.trim(),
        address: address.trim(),
      });
      if (res.data?.profile) {
        setProfile(res.data.profile);
      }
      triggerSuccess();
      setNotice(res.message || 'Contact details updated.');
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to update contact details.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading student profile..." />;
  }

  const fullName = `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'Student';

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

      {/* Avatar & Identity Card */}
      <Card accentColor={COLORS.gold} style={styles.card}>
        <View style={styles.avatarSection}>
          {profile?.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.initials}>{getInitials(fullName)}</Text>
            </View>
          )}
          <Text style={styles.name}>{fullName}</Text>
          <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
            Class {profile?.className || '-'} — Section {profile?.section || '-'} • Roll:{' '}
            {profile?.rollNumber || 'N/A'}
          </Text>

          <View style={styles.photoBtns}>
            <Button
              title={uploadingPhoto ? 'Uploading...' : 'Gallery Photo'}
              icon="images-outline"
              variant="outline"
              loading={uploadingPhoto}
              onPress={() => pickAndUploadPhoto('gallery')}
              style={{ flex: 1 }}
            />
            <Button
              title="Camera"
              icon="camera-outline"
              variant="outline"
              disabled={uploadingPhoto}
              onPress={() => pickAndUploadPhoto('camera')}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <View style={styles.readonlyGrid}>
          {[
            { label: 'Student Code', value: profile?.studentCode || '—', tabular: true },
            { label: 'Roll Number', value: profile?.rollNumber || '—', tabular: true },
            { label: 'Academic Year', value: profile?.academicYear || '—', tabular: true },
            { label: 'Email', value: profile?.email || '—' },
            { label: 'Guardian', value: profile?.guardianName || '—' },
          ].map((row) => (
            <View key={row.label} style={styles.readonlyRow}>
              <Text style={styles.roLabel}>{row.label}</Text>
              <Text style={[styles.roValue, row.tabular ? TYPOGRAPHY.tabularSemi : null]}>
                {row.value}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Editable Contact Details */}
      <Card accentColor={COLORS.navy} style={styles.card}>
        <Text style={styles.sectionHeader}>Editable Contact Information</Text>
        <Input
          label="Student Phone"
          value={phone}
          onChangeText={setPhone}
          placeholder="Enter phone number"
          icon="call-outline"
          keyboardType="phone-pad"
          inputStyle={TYPOGRAPHY.tabular}
        />
        <Input
          label="Guardian Phone"
          value={guardianPhone}
          onChangeText={setGuardianPhone}
          placeholder="Enter guardian phone"
          icon="people-outline"
          keyboardType="phone-pad"
          inputStyle={TYPOGRAPHY.tabular}
        />
        <Input
          label="Home Address"
          value={address}
          onChangeText={setAddress}
          placeholder="Enter residential address"
          multiline
          numberOfLines={3}
        />

        <Button
          title={saving ? 'Saving...' : 'Save Contact Information'}
          icon="save-outline"
          iconWeight="duotone"
          variant="navy"
          loading={saving}
          onPress={handleSaveContact}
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
    padding: SPACING.md,
    paddingBottom: 28,
    gap: SPACING.md,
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
  avatarSection: {
    alignItems: 'center',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderHairline,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.surfaceMuted,
  },
  avatarFallback: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.headingExtra,
    fontSize: 24,
    color: COLORS.goldLight,
  },
  name: {
    marginTop: 10,
    fontFamily: FONTS.headingBold,
    fontSize: 17,
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  photoBtns: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  readonlyGrid: {
    marginTop: 12,
    gap: 8,
  },
  readonlyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  roLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  roValue: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    textAlign: 'right',
    flexShrink: 1,
  },
  sectionHeader: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
    marginBottom: SPACING.md,
  },
});
