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
import { adminApi } from '../../api/adminApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { triggerLight } from '../../utils/haptics';

const STATUSES = ['ALL', 'PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY'];

function formatTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function statusTone(status) {
  if (status === 'PRESENT') return 'success';
  if (status === 'ABSENT') return 'danger';
  if (status === 'HALF_DAY' || status === 'ON_LEAVE') return 'warning';
  return 'neutral';
}

export function AdminTodayAttendanceScreen() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await adminApi.listAttendance({
          date: todayStr,
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        });
        setRecords(res.data?.records || []);
      } catch (err) {
        setError(extractApiError(err, "Failed to load today's staff attendance."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [todayStr, statusFilter]
  );

  useEffect(() => {
    loadLogs(false);
  }, [loadLogs]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading today's staff logs..." />;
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
          onRefresh={() => loadLogs(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <Text style={[styles.dateBanner, TYPOGRAPHY.tabular]}>
        Today&apos;s Date: {todayStr} • {records.length} record(s)
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.filterRow}
      >
        {STATUSES.map((s) => {
          const active = statusFilter === s;
          return (
            <TouchableOpacity
              key={s}
              onPress={() => {
                triggerLight();
                setStatusFilter(s);
              }}
              style={[styles.filterPill, active ? styles.filterPillActive : null]}
            >
              <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                {s === 'ALL' ? 'All' : s.replace('_', ' ')}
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

      {records.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Staff Logs Found"
          subtitle="No staff attendance entries match this filter for today."
        />
      ) : (
        <View style={styles.listGap}>
          {records.map((row) => (
            <Card key={row.id} accentColor={COLORS.gold} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {row.employee?.firstName} {row.employee?.lastName}
                  </Text>
                  <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
                    {row.employee?.staffId} • {row.employee?.department?.name || 'Staff'}
                  </Text>
                </View>
                <StatusBadge label={row.status} tone={statusTone(row.status)} />
              </View>
              <View style={styles.punchRow}>
                <Text style={[styles.punchTxt, TYPOGRAPHY.tabular]}>
                  In: {formatTime(row.punchInTime)} • Out: {formatTime(row.punchOutTime)}
                </Text>
                <Text style={[styles.hoursTxt, TYPOGRAPHY.tabularSemi]}>
                  {row.workHours !== null && row.workHours !== undefined
                    ? `${row.workHours}h`
                    : '—'}
                </Text>
              </View>
            </Card>
          ))}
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
    gap: 10,
  },
  dateBanner: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  filterRow: {
    gap: 6,
    paddingBottom: 4,
  },
  filterPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  filterPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  filterText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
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
  name: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  punchRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  punchTxt: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  hoursTxt: {
    fontSize: 12,
    color: COLORS.goldDark,
  },
});
