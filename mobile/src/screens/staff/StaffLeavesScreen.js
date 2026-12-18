import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const LEAVE_TYPES = ['CASUAL', 'SICK', 'EARNED', 'MATERNITY', 'UNPAID', 'OTHER'];

function statusTone(status) {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

function getIsoDateOffset(daysOffset = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export function StaffLeavesScreen() {
  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [fromDate, setFromDate] = useState(() => getIsoDateOffset(0));
  const [toDate, setToDate] = useState(() => getIsoDateOffset(0));
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadLeaves = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await staffApi.listLeaves();
      setLeaves(res.data?.leaves || []);
      setSummary(res.data?.summary || { PENDING: 0, APPROVED: 0, REJECTED: 0 });
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff leaves.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLeaves(false);
  }, [loadLeaves]);

  const handleApply = async () => {
    setFormError('');
    setNotice('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate.trim()) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate.trim())) {
      triggerWarning();
      setFormError('Dates must be in YYYY-MM-DD format.');
      return;
    }
    if (reason.trim().length < 5) {
      triggerWarning();
      setFormError('Reason must be at least 5 characters.');
      return;
    }

    setSaving(true);
    try {
      await staffApi.applyLeave({
        leaveType,
        fromDate: fromDate.trim(),
        toDate: toDate.trim(),
        reason: reason.trim(),
      });
      triggerSuccess();
      setModalOpen(false);
      setReason('');
      setNotice('Leave application submitted.');
      await loadLeaves(false);
    } catch (err) {
      triggerWarning();
      setFormError(extractApiError(err, 'Unable to apply leave.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = (id) => {
    Alert.alert('Cancel Pending Leave?', 'Remove this pending leave application?', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Leave',
        style: 'destructive',
        onPress: async () => {
          setError('');
          setNotice('');
          try {
            await staffApi.cancelLeave(id);
            triggerSuccess();
            setNotice('Pending leave request cancelled.');
            await loadLeaves(false);
          } catch (err) {
            triggerWarning();
            setError(extractApiError(err, 'Unable to cancel leave.'));
          }
        },
      },
    ]);
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading staff leaves..." />;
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
          onRefresh={() => loadLeaves(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Summary Strip */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryBox, { backgroundColor: COLORS.warningBg, borderColor: COLORS.warningBorder }]}>
          <Text style={[styles.sumVal, TYPOGRAPHY.tabularSemi, { color: COLORS.warningText }]}>
            {summary.PENDING ?? 0}
          </Text>
          <Text style={styles.sumLbl}>Pending</Text>
        </View>
        <View style={[styles.summaryBox, { backgroundColor: COLORS.successBg, borderColor: COLORS.successBorder }]}>
          <Text style={[styles.sumVal, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
            {summary.APPROVED ?? 0}
          </Text>
          <Text style={styles.sumLbl}>Approved</Text>
        </View>
        <View style={[styles.summaryBox, { backgroundColor: COLORS.dangerBg, borderColor: COLORS.dangerBorder }]}>
          <Text style={[styles.sumVal, TYPOGRAPHY.tabularSemi, { color: COLORS.dangerText }]}>
            {summary.REJECTED ?? 0}
          </Text>
          <Text style={styles.sumLbl}>Rejected</Text>
        </View>
      </View>

      <Button
        title="Apply for Staff Leave"
        icon="add-circle-outline"
        iconWeight="duotone"
        variant="navy"
        onPress={() => {
          setFormError('');
          setLeaveType('CASUAL');
          setFromDate(getIsoDateOffset(0));
          setToDate(getIsoDateOffset(0));
          setReason('');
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

      {leaves.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No Leave Requests"
          subtitle="Apply for leave above to submit a request to Administration."
        />
      ) : (
        <View style={styles.listGap}>
          {leaves.map((l) => (
            <Card key={l.id} accentColor={COLORS.gold} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <StatusBadge label={l.leaveType} tone="navy" />
                  <Text style={[styles.dateText, TYPOGRAPHY.tabularSemi]}>
                    {formatUtcDate(l.fromDate)} — {formatUtcDate(l.toDate)} ({l.totalDays} day(s))
                  </Text>
                </View>
                <StatusBadge label={l.status} tone={statusTone(l.status)} />
              </View>

              <Text style={styles.reason}>{l.reason}</Text>

              {l.adminRemarks ? (
                <Text style={styles.remarks}>Admin: {l.adminRemarks}</Text>
              ) : null}

              {l.status === 'PENDING' ? (
                <Button
                  title="Cancel Pending Leave"
                  icon="trash-outline"
                  variant="danger"
                  onPress={() => handleCancel(l.id)}
                  style={{ marginTop: 10 }}
                />
              ) : null}
            </Card>
          ))}
        </View>
      )}

      {/* Apply Leave Modal */}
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
                <Text style={styles.modalTitle}>Apply Staff Leave</Text>
                <TouchableOpacity onPress={() => setModalOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {formError ? (
                <View style={[styles.errorBox, { marginBottom: 10 }]}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Leave Type *</Text>
              <View style={[styles.chipsWrap, { marginBottom: 12 }]}>
                {LEAVE_TYPES.map((type) => {
                  const active = leaveType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => {
                        triggerLight();
                        setLeaveType(type);
                      }}
                      style={[styles.chip, active ? styles.chipActive : null]}
                    >
                      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="From Date (YYYY-MM-DD) *"
                value={fromDate}
                onChangeText={setFromDate}
                autoCapitalize="none"
                inputStyle={TYPOGRAPHY.tabular}
              />
              <Input
                label="To Date (YYYY-MM-DD) *"
                value={toDate}
                onChangeText={setToDate}
                autoCapitalize="none"
                inputStyle={TYPOGRAPHY.tabular}
              />
              <Input
                label="Reason *"
                value={reason}
                onChangeText={setReason}
                placeholder="Reason for leave (min 5 characters)"
                multiline
                numberOfLines={3}
              />

              <Button
                title={saving ? 'Submitting...' : 'Submit Leave Request'}
                variant="gold"
                loading={saving}
                onPress={handleApply}
                style={{ marginBottom: 14 }}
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
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  sumVal: {
    fontSize: 18,
  },
  sumLbl: {
    marginTop: 2,
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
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
  dateText: {
    marginTop: 6,
    fontSize: 13,
    color: COLORS.navy,
  },
  reason: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  remarks: {
    marginTop: 6,
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.goldDark,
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
});
