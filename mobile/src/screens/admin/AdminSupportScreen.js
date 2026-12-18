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
import { adminApi } from '../../api/adminApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const STATUS_OPTIONS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const ROLE_OPTIONS = ['ALL', 'STAFF', 'STUDENT'];

function statusTone(status) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'neutral';
}

export function AdminSupportScreen() {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [replyTarget, setReplyTarget] = useState(null);
  const [replyStatus, setReplyStatus] = useState('RESOLVED');
  const [adminReply, setAdminReply] = useState('');
  const [saving, setSaving] = useState(false);
  const [replyError, setReplyError] = useState('');

  const loadTickets = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await adminApi.listSupportTickets({
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          ...(roleFilter !== 'ALL' ? { raisedByRole: roleFilter } : {}),
        });
        setTickets(res.data?.tickets || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch support tickets.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter, roleFilter]
  );

  useEffect(() => {
    loadTickets(false);
  }, [loadTickets]);

  const openReply = (t) => {
    setReplyTarget(t);
    setReplyStatus(t.status === 'OPEN' ? 'RESOLVED' : t.status);
    setAdminReply(t.adminReply || '');
    setReplyError('');
  };

  const handleSaveReply = async () => {
    if (!replyTarget) return;
    setSaving(true);
    setReplyError('');
    setNotice('');
    try {
      await adminApi.updateSupportTicket(replyTarget.id, {
        status: replyStatus,
        adminReply: adminReply.trim(),
      });
      triggerSuccess();
      setNotice(`Ticket ${replyTarget.ticketNumber} updated.`);
      setReplyTarget(null);
      await loadTickets(false);
    } catch (err) {
      triggerWarning();
      setReplyError(extractApiError(err, 'Failed to update support ticket.'));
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
      {/* Role Filter */}
      <View style={styles.roleRow}>
        {ROLE_OPTIONS.map((r) => {
          const active = roleFilter === r;
          return (
            <TouchableOpacity
              key={r}
              onPress={() => {
                triggerLight();
                setRoleFilter(r);
              }}
              style={[styles.rolePill, active ? styles.rolePillActive : null]}
            >
              <Text style={[styles.roleText, active ? styles.roleTextActive : null]}>
                {r === 'ALL' ? 'All Roles' : r}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Status Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.statusRow}
      >
        {STATUS_OPTIONS.map((s) => {
          const active = statusFilter === s;
          return (
            <TouchableOpacity
              key={s}
              onPress={() => {
                triggerLight();
                setStatusFilter(s);
              }}
              style={[styles.statusPill, active ? styles.statusPillActive : null]}
            >
              <Text style={[styles.statusText, active ? styles.statusTextActive : null]}>
                {s.replace('_', ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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
          subtitle="No tickets match the selected role and status filters."
        />
      ) : (
        <View style={styles.listGap}>
          {tickets.map((t) => (
            <Card key={t.id} accentColor={COLORS.gold} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tktNo, TYPOGRAPHY.tabularSemi]}>
                    {t.ticketNumber} • {t.raisedByRole}
                  </Text>
                  <Text style={styles.raiserName}>
                    {t.raisedByUser?.name || t.raisedById}
                    {t.raisedByUser?.code ? ` (${t.raisedByUser.code})` : ''}
                  </Text>
                </View>
                <StatusBadge label={t.status} tone={statusTone(t.status)} />
              </View>

              <View style={{ marginTop: 6 }}>
                <StatusBadge label={t.category} tone="navy" />
              </View>

              <Text style={styles.subject}>{t.subject}</Text>
              <Text style={styles.msg}>{t.message}</Text>

              {t.adminReply ? (
                <View style={styles.replyBox}>
                  <Text style={styles.replyLbl}>Your Reply</Text>
                  <Text style={styles.replyTxt}>{t.adminReply}</Text>
                </View>
              ) : null}

              <Button
                title="Reply & Update Status"
                icon="create-outline"
                iconWeight="duotone"
                variant="navy"
                onPress={() => openReply(t)}
                style={{ marginTop: 10 }}
              />
            </Card>
          ))}
        </View>
      )}

      {/* Reply Modal */}
      <Modal
        visible={Boolean(replyTarget)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setReplyTarget(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setReplyTarget(null)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Update {replyTarget?.ticketNumber}
                </Text>
                <TouchableOpacity onPress={() => setReplyTarget(null)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {replyError ? (
                <View style={[styles.errorBox, { marginBottom: 10 }]}>
                  <Text style={styles.errorText}>{replyError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Status *</Text>
              <View style={styles.statusChoices}>
                {['IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((s) => {
                  const active = replyStatus === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      onPress={() => {
                        triggerLight();
                        setReplyStatus(s);
                      }}
                      style={[styles.choiceBtn, active ? styles.choiceBtnActive : null]}
                    >
                      <Text
                        style={[
                          styles.choiceTxt,
                          active ? styles.choiceTxtActive : null,
                        ]}
                      >
                        {s.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Administrator Reply"
                value={adminReply}
                onChangeText={setAdminReply}
                placeholder="Write clear reply for staff/student"
                multiline
                numberOfLines={4}
              />

              <Button
                title={saving ? 'Updating...' : 'Save Reply & Status'}
                variant="gold"
                loading={saving}
                onPress={handleSaveReply}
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
    gap: 10,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rolePill: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingVertical: 8,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  roleText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  roleTextActive: {
    color: COLORS.goldLight,
  },
  statusRow: {
    gap: 6,
    paddingBottom: 4,
  },
  statusPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  statusPillActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  statusText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  statusTextActive: {
    color: COLORS.navy,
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
  tktNo: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  raiserName: {
    marginTop: 2,
    fontFamily: FONTS.headingSemi,
    fontSize: 13,
    color: COLORS.navy,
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
  replyLbl: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.goldDark,
  },
  replyTxt: {
    marginTop: 2,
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
    maxHeight: '85%',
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
  statusChoices: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  choiceBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    paddingVertical: 9,
    alignItems: 'center',
  },
  choiceBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  choiceTxt: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  choiceTxtActive: {
    color: COLORS.goldLight,
  },
});
