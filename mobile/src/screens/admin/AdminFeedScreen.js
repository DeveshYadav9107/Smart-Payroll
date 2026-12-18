import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Trash, X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { adminApi } from '../../api/adminApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const NOTIF_CATEGORIES = ['GENERAL', 'EXAM', 'MARKS', 'SCHOLARSHIP', 'FEE', 'EVENT'];
const HAPPENING_CATEGORIES = ['ACHIEVEMENT', 'EVENT', 'SPORTS', 'ACADEMIC', 'NEWS'];
const MAX_MEDIA_BYTES = 10 * 1024 * 1024;

export function AdminFeedScreen() {
  const [segment, setSegment] = useState('announcements');
  const [notifications, setNotifications] = useState([]);
  const [happenings, setHappenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Broadcast Notice Modal
  const [notifOpen, setNotifOpen] = useState(false);
  const [audience, setAudience] = useState('GLOBAL');
  const [notifCat, setNotifCat] = useState('GENERAL');
  const [targetClass, setTargetClass] = useState('');
  const [targetSubject, setTargetSubject] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [savingNotif, setSavingNotif] = useState(false);
  const [notifErr, setNotifErr] = useState('');

  // Publish Happening Modal
  const [hapOpen, setHapOpen] = useState(false);
  const [hapTitle, setHapTitle] = useState('');
  const [hapCat, setHapCat] = useState('ACHIEVEMENT');
  const [hapDate, setHapDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hapDesc, setHapDesc] = useState('');
  const [externalMediaUrl, setExternalMediaUrl] = useState('');
  const [hapPublished, setHapPublished] = useState(true);
  const [mediaFile, setMediaFile] = useState(null);
  const [savingHap, setSavingHap] = useState(false);
  const [hapErr, setHapErr] = useState('');

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [nRes, hRes] = await Promise.all([
        adminApi.listNotifications(),
        adminApi.listHappenings(),
      ]);
      setNotifications(nRes.data?.notifications || []);
      setHappenings(hRes.data?.happenings || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch feed items.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleBroadcast = async () => {
    setNotifErr('');
    setNotice('');
    if (!notifTitle.trim() || !notifMsg.trim()) {
      triggerWarning();
      setNotifErr('Title and Message are required.');
      return;
    }
    if (audience === 'CLASS' && !targetClass.trim()) {
      triggerWarning();
      setNotifErr('Target Class is required when Class audience is selected.');
      return;
    }

    setSavingNotif(true);
    try {
      await adminApi.createNotification({
        title: notifTitle.trim(),
        message: notifMsg.trim(),
        category: notifCat,
        isGlobal: audience === 'GLOBAL',
        targetRole:
          audience === 'GLOBAL' ? null : audience === 'ALL_STAFF' ? 'STAFF' : 'STUDENT',
        targetClass: audience === 'CLASS' ? targetClass.trim() : null,
        targetSubject:
          audience === 'CLASS' && targetSubject.trim() ? targetSubject.trim() : null,
        isPinned,
      });
      triggerSuccess();
      setNotifOpen(false);
      setNotifTitle('');
      setNotifMsg('');
      setTargetClass('');
      setTargetSubject('');
      setIsPinned(false);
      setNotice('Announcement broadcast published.');
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setNotifErr(extractApiError(err, 'Failed to broadcast announcement.'));
    } finally {
      setSavingNotif(false);
    }
  };

  const handleDeleteNotification = (id) => {
    Alert.alert('Delete Announcement?', 'Remove this broadcast notice?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminApi.deleteNotification(id);
            triggerSuccess();
            setNotice('Announcement deleted.');
            await loadAll(false);
          } catch (err) {
            triggerWarning();
            setError(extractApiError(err, 'Unable to delete announcement.'));
          }
        },
      },
    ]);
  };

  const pickHappeningImage = async () => {
    setHapErr('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setHapErr('Media library permission is required to upload image.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_MEDIA_BYTES) {
      triggerWarning();
      setHapErr('Image must be 10 MB or smaller.');
      return;
    }
    setMediaFile({
      uri: asset.uri,
      name: asset.fileName || 'happening.jpg',
      mimeType: asset.mimeType || 'image/jpeg',
    });
  };

  const handlePublishHappening = async () => {
    setHapErr('');
    setNotice('');
    if (!hapTitle.trim() || !hapDesc.trim()) {
      triggerWarning();
      setHapErr('Title and Description are required.');
      return;
    }

    setSavingHap(true);
    try {
      await adminApi.createHappening({
        title: hapTitle.trim(),
        description: hapDesc.trim(),
        category: hapCat,
        eventDate: hapDate.trim(),
        externalMediaUrl: externalMediaUrl.trim(),
        isPublished: hapPublished,
        file: mediaFile,
      });
      triggerSuccess();
      setHapOpen(false);
      setHapTitle('');
      setHapDesc('');
      setExternalMediaUrl('');
      setMediaFile(null);
      setNotice('Campus happening published.');
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setHapErr(extractApiError(err, 'Failed to publish happening.'));
    } finally {
      setSavingHap(false);
    }
  };

  const handleDeleteHappening = (id) => {
    Alert.alert('Delete Happening?', 'Remove this campus happening post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminApi.deleteHappening(id);
            triggerSuccess();
            setNotice('Campus happening deleted.');
            await loadAll(false);
          } catch (err) {
            triggerWarning();
            setError(extractApiError(err, 'Unable to delete happening.'));
          }
        },
      },
    ]);
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading campus feed..." />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadAll(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* 2-Segment Toggle */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setSegment('announcements');
          }}
          style={[styles.tabBtn, segment === 'announcements' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[
              styles.tabText,
              segment === 'announcements' ? styles.tabTextActive : null,
            ]}
          >
            Announcements ({notifications.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setSegment('happenings');
          }}
          style={[styles.tabBtn, segment === 'happenings' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[
              styles.tabText,
              segment === 'happenings' ? styles.tabTextActive : null,
            ]}
          >
            Happenings ({happenings.length})
          </Text>
        </TouchableOpacity>
      </View>

      <Button
        title={
          segment === 'announcements'
            ? 'Broadcast New Announcement'
            : 'Publish Campus Happening'
        }
        icon={segment === 'announcements' ? 'megaphone-outline' : 'newspaper-outline'}
        iconWeight="duotone"
        variant="navy"
        onPress={() => {
          if (segment === 'announcements') {
            setNotifErr('');
            setNotifOpen(true);
          } else {
            setHapErr('');
            setHapOpen(true);
          }
        }}
      />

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

      {segment === 'announcements' ? (
        notifications.length === 0 ? (
          <EmptyState
            icon="megaphone-outline"
            title="No Announcements Yet"
            subtitle="Broadcast a notice above to reach students and staff."
          />
        ) : (
          <View style={styles.listGap}>
            {notifications.map((n) => (
              <Card key={n.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{n.title}</Text>
                    <View style={styles.badgesRow}>
                      <StatusBadge label={n.category || 'GENERAL'} tone="gold" />
                      <StatusBadge
                        label={
                          n.isGlobal
                            ? 'Global'
                            : n.targetClass
                              ? `Class ${n.targetClass}`
                              : n.targetRole || 'All'
                        }
                        tone="navy"
                      />
                      {n.isPinned ? <StatusBadge label="PINNED" tone="success" /> : null}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteNotification(n.id)}
                    style={styles.deleteBtn}
                  >
                    <Trash size={16} color={COLORS.dangerText} weight="duotone" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.cardBody}>{n.message}</Text>
                <Text style={[styles.dateText, TYPOGRAPHY.tabular]}>
                  {formatUtcDate(n.createdAt)}
                </Text>
              </Card>
            ))}
          </View>
        )
      ) : happenings.length === 0 ? (
        <EmptyState
          icon="newspaper-outline"
          title="No Campus Happenings Yet"
          subtitle="Share school achievements, events, and stories above."
        />
      ) : (
        <View style={styles.listGap}>
          {happenings.map((h) => (
            <Card key={h.id} style={styles.hapCard}>
              {h.mediaType === 'IMAGE' && h.mediaUrl ? (
                <Image source={{ uri: h.mediaUrl }} style={styles.cover} resizeMode="cover" />
              ) : null}
              <View style={{ padding: SPACING.md }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.badgesRow}>
                      <StatusBadge label={h.category || 'NEWS'} tone="gold" />
                      <StatusBadge
                        label={h.isPublished ? 'Published' : 'Draft'}
                        tone={h.isPublished ? 'success' : 'neutral'}
                      />
                    </View>
                    <Text style={[styles.cardTitle, { marginTop: 6 }]}>{h.title}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteHappening(h.id)}
                    style={styles.deleteBtn}
                  >
                    <Trash size={16} color={COLORS.dangerText} weight="duotone" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.cardBody}>{h.description}</Text>
                <Text style={[styles.dateText, TYPOGRAPHY.tabular]}>
                  Event Date: {formatUtcDate(h.eventDate)}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* Broadcast Notification Modal */}
      <Modal
        visible={notifOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setNotifOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setNotifOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Broadcast Notification</Text>
                <TouchableOpacity onPress={() => setNotifOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {notifErr ? (
                <View style={[styles.errorBox, { marginBottom: 10 }]}>
                  <Text style={styles.errorText}>{notifErr}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Audience *</Text>
              <View style={styles.chipsWrap}>
                {[
                  { key: 'GLOBAL', label: 'Global' },
                  { key: 'ALL_STUDENTS', label: 'Students' },
                  { key: 'ALL_STAFF', label: 'Staff' },
                  { key: 'CLASS', label: 'Specific Class' },
                ].map((a) => {
                  const active = audience === a.key;
                  return (
                    <TouchableOpacity
                      key={a.key}
                      onPress={() => {
                        triggerLight();
                        setAudience(a.key);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {a.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {audience === 'CLASS' ? (
                <View style={styles.twoCol}>
                  <Input
                    label="Target Class *"
                    value={targetClass}
                    onChangeText={setTargetClass}
                    placeholder="e.g. Class 10"
                    style={{ flex: 1 }}
                  />
                  <Input
                    label="Subject (Optional)"
                    value={targetSubject}
                    onChangeText={setTargetSubject}
                    placeholder="Physics"
                    style={{ flex: 1 }}
                  />
                </View>
              ) : null}

              <Text style={styles.label}>Category *</Text>
              <View style={[styles.chipsWrap, { marginBottom: 12 }]}>
                {NOTIF_CATEGORIES.map((c) => {
                  const active = notifCat === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => {
                        triggerLight();
                        setNotifCat(c);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Title *"
                value={notifTitle}
                onChangeText={setNotifTitle}
                placeholder="Announcement title"
              />
              <Input
                label="Message *"
                value={notifMsg}
                onChangeText={setNotifMsg}
                placeholder="Full broadcast message"
                multiline
                numberOfLines={4}
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLbl}>Pin announcement to top</Text>
                <Switch
                  value={isPinned}
                  onValueChange={setIsPinned}
                  trackColor={{ false: '#CBD5E1', true: COLORS.gold }}
                  thumbColor={COLORS.navy}
                />
              </View>

              <Button
                title={savingNotif ? 'Broadcasting...' : 'Send Broadcast'}
                variant="gold"
                loading={savingNotif}
                onPress={handleBroadcast}
                style={{ marginTop: 10, marginBottom: 14 }}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Publish Happening Modal */}
      <Modal
        visible={hapOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setHapOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setHapOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Publish Campus Happening</Text>
                <TouchableOpacity onPress={() => setHapOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {hapErr ? (
                <View style={[styles.errorBox, { marginBottom: 10 }]}>
                  <Text style={styles.errorText}>{hapErr}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Category *</Text>
              <View style={[styles.chipsWrap, { marginBottom: 12 }]}>
                {HAPPENING_CATEGORIES.map((c) => {
                  const active = hapCat === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => {
                        triggerLight();
                        setHapCat(c);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Headline Title *"
                value={hapTitle}
                onChangeText={setHapTitle}
                placeholder="e.g. Science Olympiad Gold Medalists"
              />
              <Input
                label="Event Date (YYYY-MM-DD)"
                value={hapDate}
                onChangeText={setHapDate}
                autoCapitalize="none"
                inputStyle={TYPOGRAPHY.tabular}
              />
              <Input
                label="Description *"
                value={hapDesc}
                onChangeText={setHapDesc}
                placeholder="Write story / campus update"
                multiline
                numberOfLines={4}
              />
              <Input
                label="External Video URL (Optional)"
                value={externalMediaUrl}
                onChangeText={setExternalMediaUrl}
                placeholder="https://youtube.com/..."
                autoCapitalize="none"
              />

              <Button
                title={mediaFile ? `Image: ${mediaFile.name}` : 'Pick Cover Image (Optional)'}
                icon="image-outline"
                variant="outline"
                onPress={pickHappeningImage}
                style={{ marginBottom: 10 }}
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLbl}>Publish immediately</Text>
                <Switch
                  value={hapPublished}
                  onValueChange={setHapPublished}
                  trackColor={{ false: '#CBD5E1', true: COLORS.gold }}
                  thumbColor={COLORS.navy}
                />
              </View>

              <Button
                title={savingHap ? 'Publishing...' : 'Publish Happening'}
                variant="gold"
                loading={savingHap}
                onPress={handlePublishHappening}
                style={{ marginTop: 10, marginBottom: 14 }}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.navy,
  },
  tabText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.goldLight,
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
  listGap: {
    gap: 10,
  },
  card: {
    padding: SPACING.md,
  },
  hapCard: {
    padding: 0,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: 170,
    backgroundColor: COLORS.surfaceMuted,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  cardBody: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  dateText: {
    marginTop: 8,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.soft,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 16,
    color: COLORS.navy,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  chip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  chipText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.goldLight,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchLbl: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.navy,
  },
});
