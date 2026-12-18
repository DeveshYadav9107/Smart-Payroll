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
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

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

export function StudentLeavesScreen() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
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
      const res = await studentApi.listLeaves();
      setLeaves(res.data?.leaves || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch leave history.'));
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
      setFormError('Dates must be in YYYY-MM-DD format (e.g. 2026-12-20).');
      return;
    }
    if (reason.trim().length < 5) {
      triggerWarning();
      setFormError('Reason must be at least 5 characters.');
      return;
    }

    setSaving(true);
    try {
      await studentApi.applyLeave({
        fromDate: fromDate.trim(),
        toDate: toDate.trim(),
        reason: reason.trim(),
      });
      triggerSuccess();
      setModalOpen(false);
      setReason('');
      setNotice('Leave application submitted successfully.');
      await loadLeaves(false);
    } catch (err) {
      triggerWarning();
      setFormError(extractApiError(err, 'Unable to submit leave application.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelLeave = (id) => {
    Alert.alert('Cancel Leave Request?', 'Cancel this pending student leave application?', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Leave',
        style: 'destructive',
        onPress: async () => {
          setError('');
          setNotice('');
          try {
            await studentApi.cancelLeave(id);
            triggerSuccess();
            setNotice('Pending leave cancelled.');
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
    return <LoadingView message="Loading leave applications..." />;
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
      <Button
        title="Apply for Student Leave"
        icon="add-circle-outline"
        iconWeight="duotone"
        variant="navy"
        onPress={() => {
          setFormError('');
          setFromDate(getIsoDateOffset(0));
          setToDate(getIsoDateOffset(0));
          setReason('');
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

      {leaves.length === 0 ? (
        <EmptyState
          icon="document-attach-outline"
          title="No Leave Applications"
          subtitle="Apply for leave above to notify Administration."
        />
      ) : (
        <View style={styles.listGap}>
          {leaves.map((l) => (
            <Card key={l.id} accentColor={COLORS.gold} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.dateRange, TYPOGRAPHY.tabularSemi]}>
                  {formatUtcDate(l.fromDate)} — {formatUtcDate(l.toDate)}
                </Text>
                <StatusBadge label={l.status} tone={statusTone(l.status)} />
              </View>

              <Text style={styles.reason}>{l.reason}</Text>

              {l.adminRemarks ? (
                <Text style={styles.remarks}>Admin Remarks: {l.adminRemarks}</Text>
              ) : null}

              {l.status === 'PENDING' ? (
                <Button
                  title="Cancel Pending Leave"
                  icon="trash-outline"
                  variant="danger"
                  onPress={() => handleCancelLeave(l.id)}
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
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Apply Student Leave</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={22} color={COLORS.navy} weight="bold" />
              </TouchableOpacity>
            </View>

            <View style={styles.presetRow}>
              <TouchableOpacity
                style={styles.presetBtn}
                onPress={() => {
                  triggerLight();
                  const t = getIsoDateOffset(0);
                  setFromDate(t);
                  setToDate(t);
                }}
              >
                <Text style={styles.presetText}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetBtn}
                onPress={() => {
                  triggerLight();
                  const tm = getIsoDateOffset(1);
                  setFromDate(tm);
                  setToDate(tm);
                }}
              >
                <Text style={styles.presetText}>Tomorrow</Text>
              </TouchableOpacity>
            </View>

            {formError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <Input
              label="From Date (YYYY-MM-DD) *"
              value={fromDate}
              onChangeText={setFromDate}
              placeholder="2026-12-20"
              autoCapitalize="none"
              inputStyle={TYPOGRAPHY.tabular}
            />
            <Input
              label="To Date (YYYY-MM-DD) *"
              value={toDate}
              onChangeText={setToDate}
              placeholder="2026-12-21"
              autoCapitalize="none"
              inputStyle={TYPOGRAPHY.tabular}
            />
            <Input
              label="Reason *"
              value={reason}
              onChangeText={setReason}
              placeholder="Explain reason for leave (min 5 characters)"
              multiline
              numberOfLines={3}
            />

            <Button
              title={saving ? 'Submitting...' : 'Submit Leave Application'}
              variant="gold"
              loading={saving}
              onPress={handleApply}
              style={{ marginTop: 4 }}
            />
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
  dateRange: {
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
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: 28,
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
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  presetBtn: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    backgroundColor: COLORS.cream,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  presetText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.navy,
  },
});
