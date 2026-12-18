import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CalendarBlank, Clock, MapPin } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDayAndUtcDate, getExamCountdown } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

export function StudentExamsScreen() {
  const [filterMode, setFilterMode] = useState('upcoming');
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadExams = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getExams();
      setSchedules(res.data?.schedules || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load exam datesheet.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadExams(false);
  }, [loadExams]);

  const visible = useMemo(() => {
    const mapped = schedules.map((s) => ({
      ...s,
      countdown: getExamCountdown(s.examDate),
    }));
    if (filterMode === 'upcoming') {
      return mapped.filter((s) => s.countdown.isUpcoming);
    }
    return mapped;
  }, [schedules, filterMode]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading exam datesheet..." />;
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
          onRefresh={() => loadExams(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <View style={styles.tabRow}>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setFilterMode('upcoming');
          }}
          style={[styles.tabBtn, filterMode === 'upcoming' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[
              styles.tabText,
              filterMode === 'upcoming' ? styles.tabTextActive : null,
            ]}
          >
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setFilterMode('all');
          }}
          style={[styles.tabBtn, filterMode === 'all' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[
              styles.tabText,
              TYPOGRAPHY.tabularSemi,
              filterMode === 'all' ? styles.tabTextActive : null,
            ]}
          >
            All ({schedules.length})
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No Exam Schedules Found"
          subtitle={
            filterMode === 'upcoming'
              ? 'No upcoming exams scheduled right now. Switch to All to check past datesheets.'
              : 'No exam schedules published yet.'
          }
        />
      ) : (
        <View style={styles.listGap}>
          {visible.map((s) => {
            const { day, date } = formatDayAndUtcDate(s.examDate);
            return (
              <Card key={s.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.headerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.examName}>{s.examName}</Text>
                    <Text style={styles.subject}>{s.subject}</Text>
                  </View>
                  <StatusBadge label={s.countdown.label} tone={s.countdown.tone} />
                </View>

                <View style={styles.metaGrid}>
                  <View style={styles.metaItem}>
                    <CalendarBlank size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={[styles.metaText, TYPOGRAPHY.tabular]}>
                      {day}, {date}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Clock size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={[styles.metaText, TYPOGRAPHY.tabular]}>
                      {s.startTime} - {s.endTime}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <MapPin size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={[styles.metaText, TYPOGRAPHY.tabular]}>
                      Room: {s.roomNumber || 'TBA'} • Max: {s.maxMarks}
                    </Text>
                  </View>
                </View>
              </Card>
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
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.navy,
  },
  tabText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  tabTextActive: {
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
  card: {
    padding: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  examName: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldDark,
    textTransform: 'uppercase',
  },
  subject: {
    marginTop: 2,
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  metaGrid: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
