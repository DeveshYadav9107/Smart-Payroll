import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { extractApiError } from '../../api/authApi';
import { adminApi } from '../../api/adminApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';

export function AdminOverviewScreen({ navigation }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else if (!data) setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  useEffect(() => {
    loadDashboard(false);
  }, []);

  if (loading && !data) {
    return <LoadingView message="Loading institutional dashboard..." />;
  }

  const stats = data?.stats || {};
  const holidays = data?.upcomingHolidays || [];

  const kpis = [
    { label: 'Active Staff', value: stats.activeEmployees ?? 0, accent: COLORS.navy },
    { label: 'Total Students', value: stats.totalStudents ?? 0, accent: COLORS.gold },
    { label: 'Today Present Staff', value: stats.todayPresentStaff ?? 0, accent: COLORS.successText },
    { label: 'Today Absent Staff', value: stats.todayAbsentStaff ?? 0, accent: COLORS.dangerText },
    { label: 'Pending Leaves', value: stats.pendingLeavesCount ?? 0, accent: COLORS.warningText },
    { label: 'Open Tickets', value: stats.openTicketsCount ?? 0, accent: COLORS.navy },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboard(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <View style={styles.headerStrip}>
        <Text style={styles.welcome}>Welcome, {user?.name || 'Administrator'}</Text>
        <Text style={styles.sub}>Live Executive Overview • Pull down to refresh</Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <Card key={item.label} accentColor={item.accent} style={styles.kpiCard}>
            <Text style={styles.kpiLbl}>{item.label}</Text>
            <Text style={[styles.kpiVal, TYPOGRAPHY.tabular]}>{item.value}</Text>
          </Card>
        ))}
      </View>

      {/* Quick Action Cards */}
      <Text style={styles.sectionTitle}>QUICK ADMIN ACTIONS</Text>
      <View style={styles.actionsRow}>
        <Button
          title="Pending Approvals"
          icon="checkmark-done-outline"
          variant="navy"
          onPress={() => navigation.navigate('AdminApprovalsTab')}
          style={{ flex: 1 }}
        />
        <Button
          title="Broadcast / Feed"
          icon="megaphone-outline"
          variant="gold"
          onPress={() => navigation.navigate('AdminFeedTab')}
          style={{ flex: 1 }}
        />
      </View>

      <View style={styles.actionsRow}>
        <Button
          title="Today Staff Logs"
          icon="people-outline"
          variant="outline"
          onPress={() => navigation.navigate('AdminTodayAttendance')}
          style={{ flex: 1 }}
        />
        <Button
          title="Support Tickets"
          icon="chatbox-ellipses-outline"
          variant="outline"
          onPress={() => navigation.navigate('AdminSupport')}
          style={{ flex: 1 }}
        />
      </View>

      {/* Upcoming Holidays */}
      <Card style={styles.holidaysCard}>
        <View style={styles.holidaysHeader}>
          <Ionicons name="sunny-outline" size={16} color={COLORS.goldDark} />
          <Text style={styles.holidaysTitle}>Upcoming School Holidays</Text>
        </View>

        {holidays.length === 0 ? (
          <Text style={styles.emptyHolidays}>No upcoming holidays scheduled.</Text>
        ) : (
          <View style={styles.holidaysList}>
            {holidays.map((h) => (
              <View key={h.id} style={styles.holidayRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.holidayName}>{h.title}</Text>
                </View>
                <View style={styles.holidayRight}>
                  <StatusBadge label={h.type || 'HOLIDAY'} tone="gold" />
                  <Text style={[styles.holidayDate, TYPOGRAPHY.tabular]}>
                    {formatUtcDate(h.date)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>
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
  headerStrip: {
    marginBottom: 2,
  },
  welcome: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },
  sub: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.dangerText,
    fontWeight: '600',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  kpiCard: {
    width: '48.5%',
    padding: SPACING.md,
  },
  kpiLbl: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  kpiVal: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  holidaysCard: {
    padding: SPACING.md,
  },
  holidaysHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  holidaysTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navy,
  },
  emptyHolidays: {
    paddingVertical: 14,
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
  },
  holidaysList: {
    marginTop: 6,
    gap: 8,
  },
  holidayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 8,
  },
  holidayName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },
  holidayRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  holidayDate: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
