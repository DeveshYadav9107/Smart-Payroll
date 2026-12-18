import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  CaretRight,
  Clock,
  UserCircle,
  Warning,
  WarningCircle,
} from 'phosphor-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { LoadingView } from '../../components/LoadingView';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

export function StudentDashboardScreen({ navigation, onBadgeUpdate }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else if (!data) setLoading(true);
      setError('');

      try {
        const res = await studentApi.getDashboard();
        const payload = res.data || null;
        setData(payload);
        if (typeof onBadgeUpdate === 'function' && payload) {
          onBadgeUpdate(Number(payload.announcementsCount || 0));
        }
      } catch (err) {
        setError(extractApiError(err, 'Failed to load dashboard.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onBadgeUpdate]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  useEffect(() => {
    loadDashboard(false);
  }, []);

  const todayTimetable = data?.todayTimetable || [];
  const pendingFee = Number(data?.fees?.totalPending || 0);

  const tiles = useMemo(
    () => [
      {
        label: 'Announce',
        route: 'StudentAnnouncements',
        icon: 'megaphone',
        badge: data ? String(data.announcementsCount ?? 0) : null,
      },
      {
        label: 'Fee Statement',
        route: 'StudentFeeStatements',
        icon: 'document',
        badge: null,
      },
      {
        label: 'Attendance',
        route: 'StudentAttendance',
        icon: 'calendar',
        badge: data ? `${Math.round(Number(data.attendancePercentage ?? 0))}%` : null,
      },
      {
        label: 'Marks',
        route: 'StudentMarks',
        icon: 'clipboard',
        badge: data ? String(data.marksCount ?? 0) : null,
      },
      {
        label: 'Results',
        route: 'StudentResults',
        icon: 'graduation',
        badge:
          data && Number(data.overallResultPercentage || 0) > 0
            ? `${Number(data.overallResultPercentage).toFixed(1)}%`
            : null,
      },
      {
        label: 'Exams',
        route: 'StudentExams',
        icon: 'book',
        badge: data ? String(data.upcomingExamsCount ?? 0) : null,
      },
      {
        label: 'Pay Fees',
        route: 'StudentFees',
        icon: 'card',
        badge:
          pendingFee > 0
            ? `₹${Math.round(pendingFee).toLocaleString('en-IN')}`
            : null,
      },
      {
        label: 'Transport',
        route: 'StudentTransport',
        icon: 'bus',
        badge: null,
      },
      {
        label: 'Scholarships',
        route: 'StudentScholarships',
        icon: 'trophy',
        badge: null,
      },
      {
        label: 'Teachers',
        route: 'StudentDirectory',
        icon: 'users',
        badge: null,
      },
    ],
    [data, pendingFee]
  );

  if (loading && !data) {
    return <LoadingView message="Loading your RMS student dashboard..." />;
  }

  const firstName = user?.firstName || user?.name || 'Student';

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
      {/* Welcome Header Strip */}
      <View style={styles.welcomeRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.welcomeTitle}>Welcome, {firstName}</Text>
          <Text style={[styles.welcomeSub, TYPOGRAPHY.tabular]}>
            Roll: {user?.rollNumber || 'N/A'} • Class {user?.className || '-'} — Section{' '}
            {user?.section || '-'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            navigation.navigate('StudentProfile');
          }}
          style={styles.profilePill}
          activeOpacity={0.8}
        >
          <UserCircle size={16} color={COLORS.navy} weight="duotone" />
          <Text style={styles.profilePillText}>Profile</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <WarningCircle size={16} color={COLORS.dangerText} weight="duotone" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Today's Timetable Card */}
      <Card accentColor={COLORS.gold} style={styles.timetableCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleGroup}>
            <View style={styles.headerIconBadge}>
              <Clock size={16} color={COLORS.goldDark} weight="duotone" />
            </View>
            <Text style={styles.cardTitle}>Today&apos;s Timetable</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              triggerLight();
              navigation.navigate('StudentTimetable');
            }}
            style={styles.linkBtn}
          >
            <Text style={styles.linkBtnText}>Full Week</Text>
            <ArrowRight size={12} color={COLORS.goldDark} weight="bold" />
          </TouchableOpacity>
        </View>

        {todayTimetable.length === 0 ? (
          <View style={styles.emptyTimetable}>
            <Text style={styles.emptyTimetableText}>No Timetable Available</Text>
          </View>
        ) : (
          <View style={styles.periodsList}>
            {todayTimetable.map((slot) => (
              <View key={slot.id} style={styles.periodRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.periodTitle}>
                    P{slot.periodNumber}: {slot.subject}
                  </Text>
                  <Text style={styles.periodMeta}>
                    {slot.teacherName || 'Faculty TBA'}
                    {slot.roomNumber ? ` • Room ${slot.roomNumber}` : ''}
                  </Text>
                </View>
                <Text style={[styles.periodTime, TYPOGRAPHY.tabularSemi]}>
                  {slot.startTime} - {slot.endTime}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* Fee Deadline Alert Strip */}
      {data?.nearestFeeDueDate && pendingFee > 0 ? (
        <TouchableOpacity
          style={styles.feeAlertStrip}
          onPress={() => {
            triggerLight();
            navigation.navigate('StudentFees');
          }}
          activeOpacity={0.85}
        >
          <View style={styles.feeAlertLeft}>
            <Warning size={18} color={COLORS.dangerText} weight="duotone" />
            <Text style={[styles.feeAlertText, TYPOGRAPHY.tabularSemi]}>
              Fee Due {formatUtcDate(data.nearestFeeDueDate)} • Balance ₹
              {Math.round(pendingFee).toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.feeAlertRight}>
            <Text style={styles.feeAlertLink}>Pay Now</Text>
            <CaretRight size={14} color={COLORS.navy} weight="bold" />
          </View>
        </TouchableOpacity>
      ) : null}

      {/* 3-Column Warm-Cream Quick Menu Tile Grid */}
      <Text style={styles.sectionLabel}>QUICK MENU</Text>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <TouchableOpacity
            key={tile.route}
            style={styles.tile}
            onPress={() => {
              triggerLight();
              navigation.navigate(tile.route);
            }}
            activeOpacity={0.82}
          >
            {tile.badge !== null ? (
              <View style={styles.floatingBadge}>
                <Text
                  style={[styles.floatingBadgeText, TYPOGRAPHY.tabularSemi]}
                  numberOfLines={1}
                >
                  {tile.badge}
                </Text>
              </View>
            ) : null}

            <View style={styles.tileIconWrap}>
              <AppIcon name={tile.icon} size={23} color={COLORS.navy} weight="duotone" />
            </View>

            <View style={styles.tilePill}>
              <Text style={styles.tileLabel} numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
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
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: 10,
  },
  welcomeTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 18,
    letterSpacing: -0.3,
    color: COLORS.navy,
  },
  welcomeSub: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  profilePillText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.navy,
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
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  timetableCard: {
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderHairline,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkBtnText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldDark,
  },
  emptyTimetable: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyTimetableText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  periodsList: {
    gap: 8,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  periodTitle: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
  },
  periodMeta: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  periodTime: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  feeAlertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.dangerText,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: SPACING.md,
    gap: 8,
  },
  feeAlertLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feeAlertText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.navy,
  },
  feeAlertRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  feeAlertLink: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.navy,
    textDecorationLine: 'underline',
  },
  sectionLabel: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 1,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  tile: {
    width: '31.6%',
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.lg,
    paddingTop: 20,
    paddingBottom: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 106,
    position: 'relative',
    ...SHADOWS.card,
  },
  floatingBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: 68,
    zIndex: 2,
  },
  floatingBadgeText: {
    fontSize: 9,
    color: COLORS.goldLight,
  },
  tileIconWrap: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tilePill: {
    width: '100%',
    backgroundColor: COLORS.gold,
    borderRadius: RADIUS.sm,
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  tileLabel: {
    fontFamily: FONTS.headingSemi,
    fontSize: 10,
    color: COLORS.navy,
  },
});
