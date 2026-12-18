import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { CheckCircle, MapPin, Sun, WarningCircle } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr, formatUtcDate, getInitials } from '../../utils/formatters';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';

function formatLocalTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function captureOptionalGpsCoordinates() {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return { coords: {}, note: 'GPS permission declined; recorded without coordinates.' };
    }

    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('GPS_TIMEOUT')), 4500)
      ),
    ]);

    if (pos?.coords) {
      return {
        coords: {
          latitude: Number(pos.coords.latitude),
          longitude: Number(pos.coords.longitude),
        },
        note: null,
      };
    }
    return { coords: {}, note: null };
  } catch {
    return { coords: {}, note: 'GPS location slow/unavailable; punch recorded cleanly.' };
  }
}

export function StaffDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [punching, setPunching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else if (!data) setLoading(true);
    setError('');
    try {
      const res = await staffApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load staff dashboard.'));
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

  const handleGpsPunch = async (action) => {
    setError('');
    setNotice('');
    setPunching(true);
    try {
      const { coords, note } = await captureOptionalGpsCoordinates();
      if (action === 'in') {
        await staffApi.punchIn(coords);
        triggerSuccess();
        setNotice(
          coords.latitude !== undefined
            ? 'Punched in with GPS coordinates verified.'
            : note || 'Punched in for today.'
        );
      } else {
        await staffApi.punchOut(coords);
        triggerSuccess();
        setNotice(
          coords.latitude !== undefined
            ? 'Punched out with GPS coordinates recorded.'
            : note || 'Punched out for today.'
        );
      }
      await loadDashboard(false);
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to record attendance punch.'));
    } finally {
      setPunching(false);
    }
  };

  if (loading && !data) {
    return <LoadingView message="Loading staff workspace..." />;
  }

  const today = data?.todayAttendance || {};
  const monthSummary = data?.monthSummary || {};
  const latestPayslip = data?.latestPayslip;
  const holidays = data?.upcomingHolidays || [];

  const presentTotal =
    (monthSummary.present || 0) + (monthSummary.halfDay ? monthSummary.halfDay * 0.5 : 0);

  const fullName =
    user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Staff';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboard(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Staff Greeting Banner */}
      <Card accentColor={COLORS.gold} style={styles.greetingCard}>
        <View style={styles.greetingRow}>
          {user?.photoUrl ? (
            <Image source={{ uri: user.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.initials}>{getInitials(fullName)}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingTitle}>Welcome, {fullName}</Text>
            <Text style={[styles.greetingSub, TYPOGRAPHY.tabular]}>
              ID: {user?.staffId || user?.userId || 'N/A'} •{' '}
              {user?.designation || user?.employeeRole || 'STAFF'}
            </Text>
            {user?.department?.name ? (
              <Text style={styles.deptText}>{user.department.name}</Text>
            ) : null}
          </View>
        </View>
      </Card>

      {error ? (
        <View style={styles.errorBox}>
          <WarningCircle size={16} color={COLORS.dangerText} weight="duotone" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {notice ? (
        <View style={styles.successBox}>
          <CheckCircle size={16} color={COLORS.successText} weight="duotone" />
          <Text style={styles.successText}>{notice}</Text>
        </View>
      ) : null}

      {/* GPS-Enabled Attendance Punch Card */}
      <Card accentColor={COLORS.navy} style={styles.punchCard}>
        <View style={styles.punchHeader}>
          <View style={styles.clockBadge}>
            <MapPin size={20} color={COLORS.goldDark} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.punchTitle}>Today&apos;s GPS Attendance</Text>
            <Text style={styles.punchHint}>
              Location permission is requested only when punching
            </Text>
          </View>
          <StatusBadge
            label={
              today.punchedOut
                ? today.status || 'COMPLETED'
                : today.punchedIn
                  ? 'PUNCHED IN'
                  : 'NOT PUNCHED'
            }
            tone={today.punchedOut ? 'success' : today.punchedIn ? 'warning' : 'neutral'}
          />
        </View>

        <View style={styles.punchStatsRow}>
          <View style={styles.punchStatBox}>
            <Text style={styles.punchStatLbl}>Punch In</Text>
            <Text style={[styles.punchStatVal, TYPOGRAPHY.tabularSemi]}>
              {formatLocalTime(today.punchInTime)}
            </Text>
          </View>
          <View style={styles.punchStatBox}>
            <Text style={styles.punchStatLbl}>Punch Out</Text>
            <Text style={[styles.punchStatVal, TYPOGRAPHY.tabularSemi]}>
              {formatLocalTime(today.punchOutTime)}
            </Text>
          </View>
          <View style={styles.punchStatBox}>
            <Text style={styles.punchStatLbl}>Work Hours</Text>
            <Text style={[styles.punchStatVal, TYPOGRAPHY.tabularSemi]}>
              {today.workHours !== null && today.workHours !== undefined
                ? `${today.workHours} hrs`
                : '—'}
            </Text>
          </View>
        </View>

        {!today.punchedIn ? (
          <Button
            title={punching ? 'Capturing GPS & Punching In...' : 'Punch In (GPS)'}
            icon="log-in-outline"
            iconWeight="duotone"
            variant="navy"
            loading={punching}
            onPress={() => handleGpsPunch('in')}
            style={{ marginTop: 12 }}
          />
        ) : !today.punchedOut ? (
          <Button
            title={punching ? 'Capturing GPS & Punching Out...' : 'Punch Out (GPS)'}
            icon="log-out-outline"
            iconWeight="duotone"
            variant="gold"
            loading={punching}
            onPress={() => handleGpsPunch('out')}
            style={{ marginTop: 12 }}
          />
        ) : null}
      </Card>

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <Card accentColor={COLORS.gold} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Month Present Days</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi]}>{presentTotal}</Text>
        </Card>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Pending Leaves</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi]}>
            {data?.pendingLeavesCount ?? 0}
          </Text>
        </Card>
        <Card accentColor={COLORS.successText} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Latest Net Salary</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
            {latestPayslip ? formatInr(latestPayslip.netSalary) : '—'}
          </Text>
        </Card>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Open Support Tickets</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi]}>
            {data?.openTicketsCount ?? 0}
          </Text>
        </Card>
      </View>

      {/* Quick Shortcut Buttons */}
      <View style={styles.shortcutRow}>
        <Button
          title="Class Notices"
          icon="megaphone-outline"
          iconWeight="duotone"
          variant="outline"
          onPress={() => navigation.navigate('StaffAnnouncements')}
          style={{ flex: 1 }}
        />
        <Button
          title="Apply Leave"
          icon="calendar-outline"
          iconWeight="duotone"
          variant="outline"
          onPress={() => navigation.navigate('StaffLeaves')}
          style={{ flex: 1 }}
        />
      </View>

      {/* Upcoming Holidays */}
      <Card style={styles.holidaysCard}>
        <View style={styles.holidaysHeader}>
          <Sun size={16} color={COLORS.goldDark} weight="duotone" />
          <Text style={styles.holidaysTitle}>Upcoming Holidays</Text>
        </View>

        {holidays.length === 0 ? (
          <Text style={styles.emptyHolidays}>No upcoming holidays scheduled.</Text>
        ) : (
          <View style={styles.holidaysList}>
            {holidays.map((h) => (
              <View key={h.id} style={styles.holidayRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.holidayName}>{h.title}</Text>
                  {h.description ? (
                    <Text style={styles.holidayDesc}>{h.description}</Text>
                  ) : null}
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
    gap: SPACING.md,
  },
  greetingCard: {
    padding: SPACING.md,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.surfaceMuted,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.headingExtra,
    fontSize: 18,
    color: COLORS.goldLight,
  },
  greetingTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 16,
    color: COLORS.navy,
  },
  greetingSub: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  deptText: {
    marginTop: 2,
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldDark,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  successText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  punchCard: {
    padding: SPACING.md,
  },
  punchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clockBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  punchTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  punchHint: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  punchStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  punchStatBox: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  punchStatLbl: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  punchStatVal: {
    marginTop: 3,
    fontSize: 13,
    color: COLORS.navy,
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
  kpiLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  kpiVal: {
    marginTop: 4,
    fontSize: 17,
    color: COLORS.navy,
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: 10,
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
    borderBottomColor: COLORS.borderHairline,
  },
  holidaysTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  emptyHolidays: {
    paddingVertical: 14,
    textAlign: 'center',
    fontFamily: FONTS.body,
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
    borderBottomColor: COLORS.borderHairline,
    gap: 8,
  },
  holidayName: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.navy,
  },
  holidayDesc: {
    marginTop: 1,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  holidayRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  holidayDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
