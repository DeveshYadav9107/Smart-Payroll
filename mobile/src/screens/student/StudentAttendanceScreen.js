import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDayAndUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

const MONTHS = [
  { label: 'All', value: '' },
  { label: 'Jan', value: 1 },
  { label: 'Feb', value: 2 },
  { label: 'Mar', value: 3 },
  { label: 'Apr', value: 4 },
  { label: 'May', value: 5 },
  { label: 'Jun', value: 6 },
  { label: 'Jul', value: 7 },
  { label: 'Aug', value: 8 },
  { label: 'Sep', value: 9 },
  { label: 'Oct', value: 10 },
  { label: 'Nov', value: 11 },
  { label: 'Dec', value: 12 },
];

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
  if (status === 'ON_LEAVE') {
    return {
      bg: COLORS.warningBg,
      border: COLORS.warningText,
      text: COLORS.warningText,
      pill: COLORS.warningText,
      label: 'On Leave',
    };
  }
  if (status === 'HALF_DAY') {
    return {
      bg: COLORS.infoBg,
      border: COLORS.infoText,
      text: COLORS.infoText,
      pill: COLORS.infoText,
      label: 'Half Day',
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

export function StudentAttendanceScreen() {
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const years = [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1];

  const loadAttendance = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await studentApi.getAttendance({
          ...(month !== '' ? { month: Number(month) } : {}),
          year: Number(year),
        });
        setRecords(res.data?.records || []);
        setSummary(res.data?.summary || {});
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch attendance logs.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [month, year]
  );

  useEffect(() => {
    loadAttendance(false);
  }, [loadAttendance]);

  const pct = Math.min(100, Math.max(0, Number(summary.percentage ?? 0)));

  if (loading && !refreshing) {
    return <LoadingView message="Loading attendance logs..." />;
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
          onRefresh={() => loadAttendance(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Year Selector */}
      <View style={styles.yearRow}>
        {years.map((y) => {
          const active = year === y;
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

      {/* Month Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.monthRow}
      >
        {MONTHS.map((m) => {
          const active = month === m.value;
          return (
            <TouchableOpacity
              key={m.label}
              onPress={() => {
                triggerLight();
                setMonth(m.value);
              }}
              style={[styles.monthPill, active ? styles.monthPillActive : null]}
            >
              <Text style={[styles.monthText, active ? styles.monthTextActive : null]}>
                {m.label}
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

      {/* Percentage Summary Bar */}
      <Card style={styles.summaryCard}>
        <View style={styles.summaryTopRow}>
          <Text style={styles.summaryLabel}>Attendance Percentage</Text>
          <Text style={[styles.summaryPct, TYPOGRAPHY.tabularSemi]}>{pct}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${pct}%`,
                backgroundColor:
                  pct >= 75 ? COLORS.successText : pct >= 50 ? COLORS.gold : COLORS.dangerText,
              },
            ]}
          />
        </View>

        <View style={styles.kpiRow}>
          {[
            { label: 'Present', val: summary.present ?? 0, color: COLORS.successText },
            { label: 'Half Day', val: summary.halfDay ?? 0, color: COLORS.infoText },
            { label: 'Leave', val: summary.onLeave ?? 0, color: COLORS.warningText },
            { label: 'Absent', val: summary.absent ?? 0, color: COLORS.dangerText },
          ].map((k) => (
            <View key={k.label} style={styles.kpiItem}>
              <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: k.color }]}>
                {k.val}
              </Text>
              <Text style={styles.kpiLbl}>{k.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Color-Coded Daily Rows */}
      {records.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No Attendance Marked"
          subtitle="No student attendance records exist for the selected month and year."
        />
      ) : (
        <View style={styles.rowsGap}>
          {records.map((r) => {
            const theme = getRowPalette(r.status);
            const { day, date } = formatDayAndUtcDate(r.date);
            return (
              <View
                key={r.id}
                style={[
                  styles.dayRow,
                  {
                    backgroundColor: theme.bg,
                    borderLeftColor: theme.border,
                  },
                ]}
              >
                <View style={styles.dayBadge}>
                  <Text style={styles.dayText}>{day}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.dateTitle, TYPOGRAPHY.tabularSemi, { color: theme.text }]}>
                    {date}
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.text }]} numberOfLines={1}>
                    {r.remarks || (r.markedBy ? `Marked by ${r.markedBy}` : 'Daily Attendance')}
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
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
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
    paddingBottom: SPACING.md,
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
  summaryCard: {
    marginBottom: SPACING.md,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: FONTS.headingSemi,
    fontSize: 13,
    color: COLORS.navy,
  },
  summaryPct: {
    fontSize: 18,
    color: COLORS.navy,
  },
  progressTrack: {
    marginTop: 8,
    height: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  kpiRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  kpiItem: {
    alignItems: 'center',
    flex: 1,
  },
  kpiVal: {
    fontSize: 16,
  },
  kpiLbl: {
    marginTop: 2,
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  rowsGap: {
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
    fontFamily: FONTS.body,
    fontSize: 11,
    opacity: 0.85,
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
});
