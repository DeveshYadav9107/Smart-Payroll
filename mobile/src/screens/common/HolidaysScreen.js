import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { authApi, extractApiError } from '../../api/authApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDayAndUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

function typeTone(type) {
  if (type === 'NATIONAL') return 'navy';
  if (type === 'ACADEMIC') return 'gold';
  if (type === 'REGIONAL') return 'info';
  return 'neutral';
}

export function HolidaysScreen() {
  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1];

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHolidays = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await authApi.listHolidays({ year: selectedYear });
        setHolidays(res.data?.holidays || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch school holidays.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedYear]
  );

  useEffect(() => {
    loadHolidays(false);
  }, [loadHolidays]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading academic holiday calendar..." />;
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
          onRefresh={() => loadHolidays(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <View style={styles.yearRow}>
        {years.map((yr) => {
          const active = yr === selectedYear;
          return (
            <TouchableOpacity
              key={yr}
              onPress={() => {
                triggerLight();
                setSelectedYear(yr);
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
                {yr}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {holidays.length === 0 ? (
        <EmptyState
          icon="sunny-outline"
          title={`No Holidays Listed for ${selectedYear}`}
          subtitle="Published school holidays will appear here automatically."
        />
      ) : (
        <View style={styles.listGap}>
          {holidays.map((item) => {
            const { day, date } = formatDayAndUtcDate(item.date);
            return (
              <Card key={item.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.dateBadge}>
                    <Text style={styles.dayText}>{day}</Text>
                    <Text style={[styles.dateText, TYPOGRAPHY.tabularSemi]}>{date}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{item.title}</Text>
                    <View style={styles.badgeRow}>
                      <StatusBadge label={item.type || 'HOLIDAY'} tone={typeTone(item.type)} />
                      {item.isOptional ? (
                        <StatusBadge label="Optional" tone="warning" />
                      ) : null}
                    </View>
                  </View>
                </View>
                {item.description ? (
                  <Text style={styles.desc}>{item.description}</Text>
                ) : null}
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
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  yearPill: {
    flex: 1,
    paddingVertical: 9,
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
    fontSize: 13,
    color: COLORS.navy,
  },
  yearTextActive: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  dateBadge: {
    minWidth: 88,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  dayText: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.goldDark,
  },
  dateText: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.navy,
  },
  title: {
    fontFamily: FONTS.headingSemi,
    fontSize: 14,
    color: COLORS.navy,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  desc: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
});
