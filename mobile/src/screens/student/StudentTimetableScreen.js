import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { triggerLight } from '../../utils/haptics';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function getDefaultDay() {
  const idx = new Date().getDay();
  if (idx >= 1 && idx <= 6) return DAYS[idx - 1];
  return 'MONDAY';
}

export function StudentTimetableScreen() {
  const [selectedDay, setSelectedDay] = useState(getDefaultDay);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadTimetable = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getTimetable();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch class timetable.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTimetable(false);
  }, [loadTimetable]);

  const slots = useMemo(() => {
    const grouped = data?.grouped || {};
    return (grouped[selectedDay] || []).slice().sort((a, b) => a.periodNumber - b.periodNumber);
  }, [data, selectedDay]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading weekly timetable..." />;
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
          onRefresh={() => loadTimetable(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {data ? (
        <Text style={styles.classMeta}>
          Class {data.className} — Section {data.section}
        </Text>
      ) : null}

      {/* Day Selector Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.dayRow}
      >
        {DAYS.map((day) => {
          const active = selectedDay === day;
          return (
            <TouchableOpacity
              key={day}
              onPress={() => {
                triggerLight();
                setSelectedDay(day);
              }}
              style={[styles.dayPill, active ? styles.dayPillActive : null]}
            >
              <Text style={[styles.dayText, active ? styles.dayTextActive : null]}>
                {day.slice(0, 3)}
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

      {slots.length === 0 ? (
        <EmptyState
          icon="time-outline"
          title={`No Periods Scheduled (${selectedDay})`}
          subtitle="Select another weekday above to view classes."
        />
      ) : (
        <View style={styles.listGap}>
          {slots.map((slot) => (
            <Card key={slot.id} accentColor={COLORS.gold} style={styles.slotCard}>
              <View style={styles.slotHeader}>
                <View style={styles.periodBadge}>
                  <Text style={[styles.periodBadgeText, TYPOGRAPHY.tabularSemi]}>
                    P{slot.periodNumber}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subject}>{slot.subject}</Text>
                  <Text style={styles.teacher}>
                    {slot.teacherName || 'Faculty TBA'}
                    {slot.roomNumber ? ` • Room ${slot.roomNumber}` : ''}
                  </Text>
                </View>
                <Text style={[styles.timeText, TYPOGRAPHY.tabularSemi]}>
                  {slot.startTime} - {slot.endTime}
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
  },
  classMeta: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 10,
  },
  dayRow: {
    gap: 8,
    paddingBottom: SPACING.md,
  },
  dayPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dayPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  dayText: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  dayTextActive: {
    color: COLORS.goldLight,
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
  listGap: {
    gap: 10,
  },
  slotCard: {
    padding: SPACING.md,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  periodBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBadgeText: {
    fontSize: 12,
    color: COLORS.navy,
  },
  subject: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  teacher: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  timeText: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
});
