import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
import { Trash, Warning, X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const CATEGORIES = ['GENERAL', 'EXAM', 'MARKS'];

function categoryTone(cat) {
  if (cat === 'EXAM') return 'danger';
  if (cat === 'MARKS') return 'gold';
  return 'navy';
}

export function StaffAnnouncementsScreen() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [assignmentId, setAssignmentId] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [assignRes, annRes] = await Promise.all([
        staffApi.listMyMarkAssignments(),
        staffApi.listAnnouncements(),
      ]);
      const list = assignRes.data?.assignments || [];
      setAssignments(list);
      setAnnouncements(annRes.data?.announcements || []);
      setAssignmentId((prev) => prev || list[0]?.id || '');
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch announcements.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handlePost = async () => {
    setFormError('');
    setNotice('');
    const picked = assignments.find((a) => a.id === assignmentId);
    if (!picked) {
      triggerWarning();
      setFormError('Select one of your assigned classes & subjects.');
      return;
    }
    if (title.trim().length < 2) {
      triggerWarning();
      setFormError('Title must be at least 2 characters.');
      return;
    }
    if (message.trim().length < 3) {
      triggerWarning();
      setFormError('Message must be at least 3 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await staffApi.createAnnouncement({
        title: title.trim(),
        message: message.trim(),
        className: picked.className,
        section: picked.section,
        subject: picked.subject,
        category,
        isPinned,
      });
      triggerSuccess();
      setModalOpen(false);
      setTitle('');
      setMessage('');
      setIsPinned(false);
      setNotice(res.message || 'Class/subject announcement posted.');
      await loadData(false);
    } catch (err) {
      triggerWarning();
      setFormError(extractApiError(err, 'Failed to post announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Announcement?', 'Remove this announcement from student feeds?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setError('');
          setNotice('');
          try {
            await staffApi.deleteAnnouncement(id);
            triggerSuccess();
            setNotice('Announcement deleted.');
            await loadData(false);
          } catch (err) {
            triggerWarning();
            setError(extractApiError(err, 'Unable to delete announcement.'));
          }
        },
      },
    ]);
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading class announcements..." />;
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
          onRefresh={() => loadData(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {assignments.length === 0 ? (
        <View style={styles.warnBox}>
          <Warning size={16} color={COLORS.warningText} weight="duotone" />
          <Text style={styles.warnText}>
            No classes or subjects are assigned to you yet. Announcements are scoped strictly to
            your assigned subjects.
          </Text>
        </View>
      ) : null}

      <Button
        title="Post Scoped Announcement"
        icon="megaphone-outline"
        iconWeight="duotone"
        variant="navy"
        disabled={assignments.length === 0}
        onPress={() => {
          setFormError('');
          setModalOpen(true);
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

      {announcements.length === 0 ? (
        <EmptyState
          icon="megaphone-outline"
          title="No Announcements Yet"
          subtitle="Notices posted by you or Administration will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {announcements.map((n) => {
            const isOwner = n.postedByStaffId && n.postedByStaffId === user?.id;
            return (
              <Card key={n.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{n.title}</Text>
                    <View style={styles.badgesRow}>
                      <StatusBadge label={n.category || 'GENERAL'} tone={categoryTone(n.category)} />
                      {n.targetClass ? (
                        <StatusBadge label={`Class ${n.targetClass}`} tone="neutral" />
                      ) : null}
                      {n.targetSubject ? (
                        <StatusBadge label={n.targetSubject} tone="gold" />
                      ) : null}
                      {n.isPinned ? <StatusBadge label="PINNED" tone="navy" /> : null}
                    </View>
                  </View>
                  {isOwner ? (
                    <TouchableOpacity
                      onPress={() => handleDelete(n.id)}
                      style={styles.deleteIconBtn}
                    >
                      <Trash size={16} color={COLORS.dangerText} weight="duotone" />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <Text style={styles.msg}>{n.message}</Text>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    By: {n.postedByName || 'Administration'}
                  </Text>
                  <Text style={[styles.metaText, TYPOGRAPHY.tabular]}>
                    {formatUtcDate(n.createdAt)}
                  </Text>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {/* Post Announcement Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Post Class Announcement</Text>
                <TouchableOpacity onPress={() => setModalOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {formError ? (
                <View style={[styles.errorBox, { marginBottom: 10 }]}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Assigned Class &amp; Subject *</Text>
              <View style={styles.chipsWrap}>
                {assignments.map((a) => {
                  const active = assignmentId === a.id;
                  return (
                    <TouchableOpacity
                      key={a.id}
                      onPress={() => {
                        triggerLight();
                        setAssignmentId(a.id);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {a.className}-{a.section} • {a.subject}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.label, { marginTop: 12 }]}>Category *</Text>
              <View style={[styles.chipsWrap, { marginBottom: 12 }]}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => {
                        triggerLight();
                        setCategory(cat);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Announcement Title *"
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Unit Test Syllabus Update"
              />
              <Input
                label="Message *"
                value={message}
                onChangeText={setMessage}
                placeholder="Write instructions for students of this subject"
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
                title={saving ? 'Posting...' : 'Publish Announcement'}
                variant="gold"
                loading={saving}
                onPress={handlePost}
                style={{ marginTop: 12, marginBottom: 14 }}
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
  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  warnText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.warningText,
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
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
  deleteIconBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  msg: {
    marginTop: 10,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  metaRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontFamily: FONTS.bodyMedium,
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
