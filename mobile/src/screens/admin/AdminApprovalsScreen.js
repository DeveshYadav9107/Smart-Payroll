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
import * as WebBrowser from 'expo-web-browser';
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
import { formatInr, formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const SEGMENTS = [
  { key: 'staffLeaves', label: 'Staff Leaves' },
  { key: 'studentLeaves', label: 'Student Leaves' },
  { key: 'corrections', label: 'Corrections' },
  { key: 'fees', label: 'Fee Proofs' },
];

function formatTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function AdminApprovalsScreen() {
  const [segment, setSegment] = useState('staffLeaves');
  const [staffLeaves, setStaffLeaves] = useState([]);
  const [studentLeaves, setStudentLeaves] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [payments, setPayments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [remarksModal, setRemarksModal] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [slRes, stuRes, corrRes, feeRes] = await Promise.all([
        adminApi.listLeaves({ status: 'PENDING' }),
        adminApi.listStudentLeaves({ status: 'PENDING' }),
        adminApi.listAttendanceCorrections({ status: 'PENDING' }),
        adminApi.listFeePayments({ status: 'PENDING' }),
      ]);
      setStaffLeaves(slRes.data?.leaves || []);
      setStudentLeaves(stuRes.data?.leaves || []);
      setCorrections(corrRes.data?.corrections || []);
      setPayments(feeRes.data?.payments || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch pending approvals.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const executeDecision = async ({ type, id, decision, remarks = '' }) => {
    setBusyId(`${type}-${id}`);
    setError('');
    setNotice('');
    try {
      if (type === 'staffLeaves') {
        await adminApi.reviewLeave(id, { status: decision, adminRemarks: remarks });
        setNotice(`Staff leave ${decision.toLowerCase()}.`);
      } else if (type === 'studentLeaves') {
        await adminApi.reviewStudentLeave(id, { status: decision, adminRemarks: remarks });
        setNotice(`Student leave ${decision.toLowerCase()}.`);
      } else if (type === 'corrections') {
        await adminApi.reviewAttendanceCorrection(id, {
          status: decision,
          adminRemarks: remarks,
        });
        setNotice(`Attendance correction ${decision.toLowerCase()}.`);
      } else if (type === 'fees') {
        await adminApi.verifyFeePayment(id, decision);
        setNotice(`Fee payment ${decision.toLowerCase()}.`);
      }
      if (decision === 'APPROVED') {
        triggerSuccess();
      } else {
        triggerWarning();
      }
      setRemarksModal(null);
      setAdminRemarks('');
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Failed to process approval decision.'));
    } finally {
      setBusyId('');
    }
  };

  const countMap = {
    staffLeaves: staffLeaves.length,
    studentLeaves: studentLeaves.length,
    corrections: corrections.length,
    fees: payments.length,
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading pending approvals queue..." />;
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
      {/* 4-Segment Horizontal Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.segRow}
      >
        {SEGMENTS.map((seg) => {
          const active = segment === seg.key;
          const cnt = countMap[seg.key] || 0;
          return (
            <TouchableOpacity
              key={seg.key}
              onPress={() => {
                triggerLight();
                setSegment(seg.key);
              }}
              style={[styles.segBtn, active ? styles.segBtnActive : null]}
            >
              <Text style={[styles.segText, active ? styles.segTextActive : null]}>
                {seg.label} ({cnt})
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

      {/* Segment 1: Staff Leaves */}
      {segment === 'staffLeaves' ? (
        staffLeaves.length === 0 ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="No Pending Staff Leaves"
            subtitle="All staff leave applications have been reviewed."
          />
        ) : (
          <View style={styles.listGap}>
            {staffLeaves.map((l) => (
              <Card key={l.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>
                      {l.employee?.firstName} {l.employee?.lastName}
                    </Text>
                    <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
                      {l.employee?.staffId} • {formatUtcDate(l.fromDate)} —{' '}
                      {formatUtcDate(l.toDate)} ({l.totalDays}d)
                    </Text>
                  </View>
                  <StatusBadge label={l.leaveType} tone="navy" />
                </View>
                <Text style={styles.reason}>{l.reason}</Text>
                <View style={styles.btnRow}>
                  <Button
                    title="Approve"
                    icon="checkmark-outline"
                    iconWeight="duotone"
                    variant="navy"
                    loading={busyId === `staffLeaves-${l.id}`}
                    onPress={() =>
                      executeDecision({
                        type: 'staffLeaves',
                        id: l.id,
                        decision: 'APPROVED',
                      })
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Reject"
                    icon="close-outline"
                    variant="danger"
                    disabled={busyId === `staffLeaves-${l.id}`}
                    onPress={() => {
                      setAdminRemarks('');
                      setRemarksModal({
                        type: 'staffLeaves',
                        id: l.id,
                        decision: 'REJECTED',
                        label: `${l.employee?.firstName} ${l.employee?.lastName}`,
                      });
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {/* Segment 2: Student Leaves */}
      {segment === 'studentLeaves' ? (
        studentLeaves.length === 0 ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="No Pending Student Leaves"
            subtitle="All student leave requests have been reviewed."
          />
        ) : (
          <View style={styles.listGap}>
            {studentLeaves.map((l) => (
              <Card key={l.id} accentColor={COLORS.navy} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>
                      {l.student?.firstName} {l.student?.lastName}
                    </Text>
                    <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
                      {l.student?.rollNumber} • Class {l.student?.className}-{l.student?.section} •{' '}
                      {formatUtcDate(l.fromDate)} — {formatUtcDate(l.toDate)}
                    </Text>
                  </View>
                  <StatusBadge label="PENDING" tone="warning" />
                </View>
                <Text style={styles.reason}>{l.reason}</Text>
                <View style={styles.btnRow}>
                  <Button
                    title="Approve"
                    icon="checkmark-outline"
                    iconWeight="duotone"
                    variant="navy"
                    loading={busyId === `studentLeaves-${l.id}`}
                    onPress={() =>
                      executeDecision({
                        type: 'studentLeaves',
                        id: l.id,
                        decision: 'APPROVED',
                      })
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Reject"
                    icon="close-outline"
                    variant="danger"
                    disabled={busyId === `studentLeaves-${l.id}`}
                    onPress={() => {
                      setAdminRemarks('');
                      setRemarksModal({
                        type: 'studentLeaves',
                        id: l.id,
                        decision: 'REJECTED',
                        label: `${l.student?.firstName} ${l.student?.lastName}`,
                      });
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {/* Segment 3: Attendance Corrections */}
      {segment === 'corrections' ? (
        corrections.length === 0 ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="No Pending Corrections"
            subtitle="All staff attendance correction requests are cleared."
          />
        ) : (
          <View style={styles.listGap}>
            {corrections.map((c) => (
              <Card key={c.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>
                      {c.employee?.firstName} {c.employee?.lastName}
                    </Text>
                    <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
                      {c.employee?.staffId} • Date: {formatUtcDate(c.attendanceDate)}
                    </Text>
                    <Text style={[styles.reqTimes, TYPOGRAPHY.tabular]}>
                      Requested: {formatTime(c.requestedPunchIn)} — {formatTime(c.requestedPunchOut)}
                    </Text>
                  </View>
                  <StatusBadge label="PENDING" tone="warning" />
                </View>
                <Text style={styles.reason}>{c.reason}</Text>
                <View style={styles.btnRow}>
                  <Button
                    title="Approve"
                    icon="checkmark-outline"
                    iconWeight="duotone"
                    variant="navy"
                    loading={busyId === `corrections-${c.id}`}
                    onPress={() =>
                      executeDecision({
                        type: 'corrections',
                        id: c.id,
                        decision: 'APPROVED',
                      })
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Reject"
                    icon="close-outline"
                    variant="danger"
                    disabled={busyId === `corrections-${c.id}`}
                    onPress={() => {
                      setAdminRemarks('');
                      setRemarksModal({
                        type: 'corrections',
                        id: c.id,
                        decision: 'REJECTED',
                        label: `${c.employee?.firstName} ${c.employee?.lastName}`,
                      });
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {/* Segment 4: Fee Payments */}
      {segment === 'fees' ? (
        payments.length === 0 ? (
          <EmptyState
            icon="card-outline"
            title="No Pending Fee Proofs"
            subtitle="Submitted student UPI/bank fee payments awaiting verification will appear here."
          />
        ) : (
          <View style={styles.listGap}>
            {payments.map((p) => (
              <Card key={p.id} accentColor={COLORS.successText} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.receiptNo, TYPOGRAPHY.tabularSemi]}>
                      {p.receiptNumber}
                    </Text>
                    <Text style={styles.title}>
                      {p.student?.firstName} {p.student?.lastName}
                    </Text>
                    <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
                      {p.student?.rollNumber} • {p.student?.className}-{p.student?.section} •{' '}
                      {p.feeRecord?.feeTitle}
                    </Text>
                  </View>
                  <Text style={[styles.amtText, TYPOGRAPHY.tabularSemi]}>
                    {formatInr(p.amount)}
                  </Text>
                </View>

                <Text style={[styles.reqTimes, TYPOGRAPHY.tabular]}>
                  Method: {p.paymentMethod}
                  {p.transactionRef ? ` • Ref: ${p.transactionRef}` : ''}
                </Text>

                {p.proofImageUrl ? (
                  <Button
                    title="View Payment Proof"
                    icon="open-outline"
                    variant="outline"
                    onPress={() => WebBrowser.openBrowserAsync(p.proofImageUrl).catch(() => {})}
                    style={{ marginTop: 10 }}
                  />
                ) : null}

                <View style={styles.btnRow}>
                  <Button
                    title="Verify & Approve"
                    icon="checkmark-done-outline"
                    iconWeight="duotone"
                    variant="navy"
                    loading={busyId === `fees-${p.id}`}
                    onPress={() =>
                      executeDecision({ type: 'fees', id: p.id, decision: 'APPROVED' })
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Reject"
                    icon="close-outline"
                    variant="danger"
                    disabled={busyId === `fees-${p.id}`}
                    onPress={() =>
                      executeDecision({ type: 'fees', id: p.id, decision: 'REJECTED' })
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {/* Rejection Remarks Modal */}
      <Modal
        visible={Boolean(remarksModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRemarksModal(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setRemarksModal(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Reject Request ({remarksModal?.label})
              </Text>
              <TouchableOpacity onPress={() => setRemarksModal(null)}>
                <X size={20} color={COLORS.navy} weight="bold" />
              </TouchableOpacity>
            </View>

            <Input
              label="Admin Remarks (Optional)"
              value={adminRemarks}
              onChangeText={setAdminRemarks}
              placeholder="Provide reason for rejection"
              multiline
              numberOfLines={3}
            />

            <Button
              title={busyId ? 'Rejecting...' : 'Confirm Rejection'}
              variant="danger"
              loading={Boolean(busyId)}
              onPress={() =>
                executeDecision({
                  type: remarksModal.type,
                  id: remarksModal.id,
                  decision: remarksModal.decision,
                  remarks: adminRemarks.trim(),
                })
              }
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
    gap: 12,
  },
  segRow: {
    gap: 8,
  },
  segBtn: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  segBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  segText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  segTextActive: {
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  receiptNo: {
    fontSize: 11,
    color: COLORS.goldDark,
    marginBottom: 2,
  },
  title: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  reqTimes: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.goldDark,
  },
  amtText: {
    fontSize: 16,
    color: COLORS.navy,
  },
  reason: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  btnRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.65)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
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
    fontSize: 15,
    color: COLORS.navy,
  },
});
