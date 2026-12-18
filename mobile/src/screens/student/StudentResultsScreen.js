import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TrendUp } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

function resultTone(status) {
  if (status === 'PASSED' || status === 'PROMOTED') return 'success';
  if (status === 'IN_PROGRESS') return 'navy';
  if (status === 'DETAINED') return 'danger';
  return 'neutral';
}

export function StudentResultsScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadResults = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getResults();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch academic results.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResults(false);
  }, [loadResults]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading academic results..." />;
  }

  const yearlyHistory = data?.yearlyHistory || [];
  const current = data?.currentYearComputed || null;
  const cumulativePct = Number(data?.cumulativePercentage || 0);
  const cumulativeGrade = data?.cumulativeGrade || '—';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadResults(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Cumulative Banner */}
      <View style={styles.banner}>
        <View style={styles.bannerIcon}>
          <TrendUp size={24} color={COLORS.goldLight} weight="duotone" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerEyebrow}>
            Cumulative Score ({data?.totalYearsCount ?? 0} Academic Year(s))
          </Text>
          <Text style={[styles.bannerValue, TYPOGRAPHY.tabularSemi]}>
            {cumulativePct.toFixed(1)}%{' '}
            <Text style={styles.bannerGrade}>(Grade: {cumulativeGrade})</Text>
          </Text>
        </View>
      </View>

      {/* Current Year Live Summary */}
      {current ? (
        <Card accentColor={COLORS.gold} style={styles.currentCard}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>
                Current Year — {current.className}
              </Text>
              <Text style={[styles.subText, TYPOGRAPHY.tabular]}>
                Session {current.academicYear} • {current.assessmentsCount} assessment(s)
              </Text>
            </View>
            <StatusBadge
              label={current.resultStatus === 'IN_PROGRESS' ? 'IN PROGRESS' : 'AWAITING'}
              tone={resultTone(current.resultStatus)}
            />
          </View>

          {current.assessmentsCount > 0 ? (
            <View style={styles.miniGrid}>
              <View style={styles.miniBox}>
                <Text style={styles.miniLabel}>Marks</Text>
                <Text style={[styles.miniValue, TYPOGRAPHY.tabularSemi]}>
                  {current.totalMarksObtained} / {current.totalMaxMarks}
                </Text>
              </View>
              <View style={styles.miniBox}>
                <Text style={styles.miniLabel}>Percentage</Text>
                <Text style={[styles.miniValue, TYPOGRAPHY.tabularSemi]}>
                  {Number(current.percentage).toFixed(1)}%
                </Text>
              </View>
              <View style={styles.miniBox}>
                <Text style={styles.miniLabel}>Grade</Text>
                <Text style={[styles.miniGradeValue, { color: COLORS.goldDark }]}>
                  {current.grade}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.awaitText}>
              No subject marks graded for this term yet.
            </Text>
          )}

          <Button
            title="View Subject-Wise Marks"
            icon="clipboard-outline"
            iconWeight="duotone"
            variant="outline"
            onPress={() => navigation.navigate('StudentMarks')}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : null}

      {/* Past / Yearly History Cards */}
      <Text style={styles.sectionTitle}>
        YEAR-BY-YEAR ACADEMIC HISTORY ({yearlyHistory.length})
      </Text>

      {yearlyHistory.length === 0 ? (
        <EmptyState
          icon="school-outline"
          title="No Archived Yearly Results"
          subtitle="Completed academic year results added by Administration will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {yearlyHistory.map((row) => (
            <Card key={row.id} accentColor={COLORS.navy} style={styles.historyCard}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.historyClass}>
                    {row.className}
                    {row.section ? ` — Sec ${row.section}` : ''}
                  </Text>
                  <Text style={[styles.historyYear, TYPOGRAPHY.tabular]}>
                    Academic Year: {row.academicYear}
                  </Text>
                </View>
                <StatusBadge label={row.resultStatus} tone={resultTone(row.resultStatus)} />
              </View>

              <View style={styles.historyStats}>
                <Text style={[styles.historyPct, TYPOGRAPHY.tabularSemi]}>
                  {Number(row.percentage).toFixed(1)}%
                </Text>
                <StatusBadge label={`Grade ${row.grade}`} tone="gold" />
                <Text style={[styles.historyMarks, TYPOGRAPHY.tabular]}>
                  {row.totalMarksObtained} / {row.totalMaxMarks} Marks
                </Text>
              </View>

              {row.remarks ? (
                <Text style={styles.remarks}>Remarks: {row.remarks}</Text>
              ) : null}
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
  banner: {
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: SPACING.md,
  },
  bannerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(200, 155, 60, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(200, 155, 60, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerEyebrow: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldLight,
  },
  bannerValue: {
    marginTop: 2,
    fontSize: 22,
    color: COLORS.white,
  },
  bannerGrade: {
    fontFamily: FONTS.headingSemi,
    fontSize: 14,
    color: COLORS.goldLight,
  },
  currentCard: {
    marginBottom: SPACING.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  subText: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  miniGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  miniBox: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  miniLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  miniValue: {
    marginTop: 3,
    fontSize: 14,
    color: COLORS.navy,
  },
  miniGradeValue: {
    marginTop: 3,
    fontFamily: FONTS.headingExtra,
    fontSize: 14,
  },
  awaitText: {
    marginTop: 10,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  listGap: {
    gap: 10,
  },
  historyCard: {
    padding: SPACING.md,
  },
  historyClass: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  historyYear: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.goldDark,
  },
  historyStats: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  historyPct: {
    fontSize: 19,
    color: COLORS.navy,
  },
  historyMarks: {
    marginLeft: 'auto',
    fontSize: 12,
    color: COLORS.textMuted,
  },
  remarks: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
