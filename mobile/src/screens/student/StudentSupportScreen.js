import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const CATEGORIES = ['FEES', 'ACADEMICS', 'ATTENDANCE', 'EXAMS', 'PORTAL', 'OTHER'];

function statusTone(status) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'neutral';
}

export function StudentSupportScreen({ route }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('FEES');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (route?.params?.openModal) {
      setSubject(route.params.prefillSubject || '');
      setCategory(
        CATEGORIES.includes(route.params.prefillCategory)
          ? route.params.prefillCategory
          : 'ACADEMICS'
      );
      setMessage('');
      setFormError('');
      setModalOpen(true);
    }
  }, [route?.params]);

  const loadTickets = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.listSupportTickets();
      setTickets(res.data?.tickets || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch support tickets.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTickets(false);
  }, [loadTickets]);

  const handleSubmit = async () => {
    setFormError('');
    setNotice('');
    if (subject.trim().length < 3) {
      triggerWarning();
      setFormError('Subject must be at least 3 characters.');
      return;
    }
    if (message.trim().length < 5) {
      triggerWarning();
      setFormError('Message must be at least 5 characters.');
      return;
    }

    setSaving(true);
    try {
      await studentApi.createSupportTicket({
        subject: subject.trim(),
        category,
        message: message.trim(),
      });
      triggerSuccess();
      setModalOpen(false);
      setSubject('');
      setMessage('');
      setNotice('Support ticket raised with Administration.');
      await loadTickets(false);
    } catch (err) {
      triggerWarning();
      setFormError(extractApiError(err, 'Unable to submit support ticket.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading support tickets..." />;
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
          onRefresh={() => loadTickets(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <Button
        title="Raise Support Ticket"
        icon="add-circle-outline"
        iconWeight="duotone"
        variant="navy"
        onPress={() => {
          setSubject('');
          setCategory('FEES');
          setMessage('');
          setFormError('');
          setModalOpen(true);
        }}
        style={{ marginBottom: SPACING.md }}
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

      {tickets.length === 0 ? (
        <EmptyState
          icon="chatbox-ellipses-outline"
          title="No Support Tickets"
          subtitle="Need help with fees, exams, transport, or academics? Raise a ticket above."
        />
      ) : (
        <View style={styles.listGap}>
          {tickets.map((t) => (
            <Card key={t.id} accentColor={COLORS.navy} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.ticketNo, TYPOGRAPHY.tabularSemi]}>
                  {t.ticketNumber}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <StatusBadge label={t.category} tone="gold" />
                  <StatusBadge label={t.status} tone={statusTone(t.status)} />
                </View>
              </View>

              <Text style={styles.subject}>{t.subject}</Text>
              <Text style={styles.msg}>{t.message}</Text>

              {t.adminReply ? (
                <View style={styles.replyBox}>
                  <Text style={styles.replyLabel}>Administration Reply</Text>
                  <Text style={styles.replyText}>{t.adminReply}</Text>
                </View>
              ) : null}
            </Card>
          ))}
        </View>
      )}

      {/* Raise Ticket Modal */}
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
                <Text style={styles.modalTitle}>Raise Support Ticket</Text>
                <TouchableOpacity onPress={() => setModalOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {formError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Category *</Text>
              <View style={styles.catWrap}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => {
                        triggerLight();
                        setCategory(cat);
                      }}
                      style={[styles.catPill, active ? styles.catPillActive : null]}
                    >
                      <Text style={[styles.catText, active ? styles.catTextActive : null]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Subject *"
                value={subject}
                onChangeText={setSubject}
                placeholder="Brief subject"
              />
              <Input
                label="Message *"
                value={message}
                onChangeText={setMessage}
                placeholder="Describe your query or issue clearly"
                multiline
                numberOfLines={4}
              />

              <Button
                title={saving ? 'Submitting...' : 'Submit Ticket'}
                variant="gold"
                loading={saving}
                onPress={handleSubmit}
                style={{ marginBottom: 12 }}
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
  listGap: {
    gap: 10,
  },
  card: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketNo: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  subject: {
    marginTop: 8,
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  msg: {
    marginTop: 4,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  replyBox: {
    marginTop: 10,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  replyLabel: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.goldDark,
  },
  replyText: {
    marginTop: 3,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.navy,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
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
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.md,
  },
  catPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  catPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  catText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  catTextActive: {
    color: COLORS.goldLight,
  },
});
