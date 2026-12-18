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
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDayAndUtcDate, formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatLocalTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getRowPalette(status) {
  if (status === 'PRESENT') {
    return {
      bg: COLORS.successBg,
      border: COLORS.successText,
      text: COLORS.successText,
      pill: COLORS.successText,
      label: 'Present',
    };
  }
  if (status === 'ABSENT') {
    return {
      bg: COLORS.dangerBg,
      border: COLORS.dangerText,
      text: COLORS.dangerText,
      pill: COLORS.dangerText,
      label: 'Absent',
    };
  }
  if (status === 'HALF_DAY' || status === 'ON_LEAVE') {
    return {
      bg: COLORS.warningBg,
      border: COLORS.warningText,
      text: COLORS.warningText,
      pill: COLORS.warningText,
      label: status === 'HALF_DAY' ? 'Half Day' : 'On Leave',
    };
  }
  return {
    bg: '#F8FAFC',
    border: '#64748B',
    text: COLORS.textSecondary,
    pill: '#64748B',
    label: status || 'Holiday',
  };
}

function corrTone(status) {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StaffAttendanceScreen() {
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [todayRecord, setTodayRecord] = useState(null);
  const [history, setHistory] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [corrOpen, setCorrOpen] = useState(false);
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [punchInTime, setPunchInTime] = useState('09:00');
  const [punchOutTime, setPunchOutTime] = useState('17:00');
  const [reason, setReason] = useState('');
  const [savingCorr, setSavingCorr] = useState(false);
  const [corrError, setCorrError] = useState('');

  const years = [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1];

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [todayRes, histRes, corrRes] = await Promise.all([
          staffApi.getTodayAttendance(),
          staffApi.getAttendanceHistory({ month: Number(month), year: Number(year) }),
          staffApi.listCorrections(),
        ]);
        setTodayRecord(todayRes.data?.attendance || null);
        setHistory(histRes.data?.records || []);
        setCorrections(corrRes.data?.corrections || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load staff attendance data.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [month, year]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleSubmitCorrection = async () => {
    setCorrError('');
    setNotice('');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(attDate.trim())) {
      triggerWarning();
      setCorrError('Attendance date must be in YYYY-MM-DD format.');
      return;
    }
    if (!punchInTime.trim() && !punchOutTime.trim()) {
      triggerWarning();
      setCorrError('Enter at least one time (Punch-In or Punch-Out HH:MM).');
      return;
    }
    if (reason.trim().length < 5) {
      triggerWarning();
      setCorrError('Reason must be at least 5 characters.');
      return;
    }

    const toIsoOrNull = (hhmm) => {
      if (!hhmm.trim()) return null;
      const d = new Date(`${attDate.trim()}T${hhmm.trim()}:00`);
      if (Number.isNaN(d.getTime())) return 'INVALID';
      return d.toISOString();
    };

    const requestedPunchIn = toIsoOrNull(punchInTime);
    const requestedPunchOut = toIsoOrNull(punchOutTime);

    if (requestedPunchIn === 'INVALID' || requestedPunchOut === 'INVALID') {
      triggerWarning();
      setCorrError('Times must be valid 24-hour HH:MM values (e.g. 09:00, 16:30).');
      return;
    }

    setSavingCorr(true);
    try {
      await staffApi.submitCorrection({
        attendanceDate: attDate.trim(),
        requestedPunchIn,
        requestedPunchOut,
        reason: reason.trim(),
      });
      triggerSuccess();
      setCorrOpen(false);
      setReason('');
      setNotice('Attendance correction request submitted for Admin review.');
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setCorrError(extractApiError(err, 'Unable to submit correction request.'));
    } finally {
      setSavingCorr(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading attendance history..." />;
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

      {/* Today's Punch Summary */}
      <Card accentColor={COLORS.gold} style={styles.todayCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Today&apos;s Summary</Text>
          <StatusBadge
            label={todayRecord?.status || 'NOT PUNCHED'}
            tone={todayRecord?.punchOutTime ? 'success' : todayRecord?.punchInTime ? 'warning' : 'neutral'}
          />
        </View>
        <View style={styles.todayRow}>
          <Text style={[styles.todayText, TYPOGRAPHY.tabular]}>
            In: {formatLocalTime(todayRecord?.punchInTime)} • Out:{' '}
            {formatLocalTime(todayRecord?.punchOutTime)}
          </Text>
          <Text style={[styles.hoursText, TYPOGRAPHY.tabularSemi]}>
            {todayRecord?.workHours !== null && todayRecord?.workHours !== undefined
              ? `${todayRecord.workHours} hrs`
              : '0 hrs'}
          </Text>
        </View>
      </Card>

      <Button
        title="Request Attendance Correction"
        icon="create-outline"
        iconWeight="duotone"
        variant="navy"
        onPress={() => {
          setCorrError('');
          setCorrOpen(true);
        }}
      />

      {/* Year & Month Filters */}
      <View style={styles.yearRow}>
        {years.map((y) => {
          const active = y === year;
          return (
            <TouchableOpacity
              key={y}
              onPress={() => {
                triggerLight();
                setYear(y);
              }}
              style={[styles.yearPill, active ? styles.yearPillActive : null]}
            >
              <Text
                style={[
                  styles.yearText,
                  TYPOGRAPHY.tabularSemi,
                  active ? styles.yearTextActive : null,
                ]}
              >
                {y}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.monthRow}
      >
        {MONTHS.map((m, idx) => {
          const val = idx + 1;
          const active = month === val;
          return (
            <TouchableOpacity
              key={m}
              onPress={() => {
                triggerLight();
                setMonth(val);
              }}
              style={[styles.monthPill, active ? styles.monthPillActive : null]}
            >
              <Text style={[styles.monthText, active ? styles.monthTextActive : null]}>
                {m}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Attendance History */}
      <Text style={styles.sectionTitle}>
        ATTENDANCE LOGS ({history.length})
      </Text>
      {history.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No Records Found"
          subtitle="No attendance logs recorded for this month."
        />
      ) : (
        <View style={styles.listGap}>
          {history.map((r) => {
            const theme = getRowPalette(r.status);
            const { day, date } = formatDayAndUtcDate(r.date);
            return (
              <View
                key={r.id}
                style={[
                  styles.dayRow,
                  { backgroundColor: theme.bg, borderLeftColor: theme.border },
                ]}
              >
                <View style={styles.dayBadge}>
                  <Text style={styles.dayText}>{day}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dateTitle, TYPOGRAPHY.tabularSemi, { color: theme.text }]}>
                    {date}
                  </Text>
                  <Text style={[styles.rowSub, TYPOGRAPHY.tabular, { color: theme.text }]}>
                    {formatLocalTime(r.punchInTime)} - {formatLocalTime(r.punchOutTime)}
                    {r.workHours ? ` • ${r.workHours}h` : ''}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: theme.pill }]}>
                  <Text style={styles.statusPillText}>{theme.label}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Correction Requests List */}
      <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>
        CORRECTION REQUESTS ({corrections.length})
      </Text>
      {corrections.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title="No Correction Requests"
          subtitle="Submitted time-correction requests will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {corrections.map((c) => (
            <Card key={c.id} accentColor={COLORS.navy} style={styles.corrCard}>
              <View style={styles.rowBetween}>
                <Text style={[styles.corrDate, TYPOGRAPHY.tabularSemi]}>
                  {formatUtcDate(c.attendanceDate)}
                </Text>
                <StatusBadge label={c.status} tone={corrTone(c.status)} />
              </View>
              <Text style={[styles.corrTimes, TYPOGRAPHY.tabular]}>
                Requested: {formatLocalTime(c.requestedPunchIn)} —{' '}
                {formatLocalTime(c.requestedPunchOut)}
              </Text>
              <Text style={styles.corrReason}>{c.reason}</Text>
              {c.adminRemarks ? (
                <Text style={styles.corrAdmin}>Admin: {c.adminRemarks}</Text>
              ) : null}
            </Card>
          ))}
        </View>
      )}

      {/* Correction Modal */}
      <Modal
        visible={corrOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setCorrOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setCorrOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Request Attendance Correction</Text>
                <TouchableOpacity onPress={() => setCorrOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {corrError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{corrError}</Text>
                </View>
              ) : null}

              <Input
                label="Attendance Date (YYYY-MM-DD) *"
                value={attDate}
                onChangeText={setAttDate}
                placeholder="2026-12-18"
                autoCapitalize="none"
                inputStyle={TYPOGRAPHY.tabular}
              />
              <View style={styles.twoCol}>
                <Input
                  label="Punch-In (HH:MM)"
                  value={punchInTime}
                  onChangeText={setPunchInTime}
                  placeholder="09:00"
                  autoCapitalize="none"
                  style={{ flex: 1 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
                <Input
                  label="Punch-Out (HH:MM)"
                  value={punchOutTime}
                  onChangeText={setPunchOutTime}
                  placeholder="17:00"
                  autoCapitalize="none"
                  style={{ flex: 1 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
              </View>
              <Input
                label="Reason *"
                value={reason}
                onChangeText={setReason}
                placeholder="Explain why correction is needed"
                multiline
                numberOfLines={3}
              />

              <Button
                title={savingCorr ? 'Submitting...' : 'Submit Correction Request'}
                variant="gold"
                loading={savingCorr}
                onPress={handleSubmitCorrection}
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
  todayCard: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  todayRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  hoursText: {
    fontSize: 13,
    color: COLORS.goldDark,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  yearPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  yearText: {
    fontSize: 12,
    color: COLORS.navy,
  },
  yearTextActive: {
    color: COLORS.goldLight,
  },
  monthRow: {
    gap: 6,
  },
  monthPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  monthPillActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  monthText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  monthTextActive: {
    color: COLORS.navy,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
  listGap: {
    gap: 8,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderLeftWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  dayBadge: {
    minWidth: 44,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
  },
  dayText: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.navy,
  },
  dateTitle: {
    fontSize: 13,
  },
  rowSub: {
    marginTop: 1,
    fontSize: 11,
  },
  statusPill: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    color: COLORS.white,
  },
  corrCard: {
    padding: SPACING.md,
  },
  corrDate: {
    fontSize: 13,
    color: COLORS.navy,
  },
  corrTimes: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.goldDark,
  },
  corrReason: {
    marginTop: 4,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  corrAdmin: {
    marginTop: 6,
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.navyLight,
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
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
});
