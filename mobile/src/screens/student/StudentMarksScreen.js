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
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

export function StudentMarksScreen() {
  const [viewMode, setViewMode] = useState('subject');
  const [examFilter, setExamFilter] = useState('');
  const [data, setData] = useState({
    marks: [],
    bySubject: [],
    byExam: [],
    overallSummary: {},
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadMarks = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getMyMarks();
      setData(
        res.data || { marks: [], bySubject: [], byExam: [], overallSummary: {} }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch marks.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMarks(false);
  }, [loadMarks]);

  const examNames = useMemo(
    () => Array.from(new Set((data.marks || []).map((m) => m.examName))),
    [data.marks]
  );

  const filteredMarks = useMemo(() => {
    if (!examFilter) return data.marks || [];
    return (data.marks || []).filter((m) => m.examName === examFilter);
  }, [data.marks, examFilter]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading marks..." />;
  }

  const summary = data.overallSummary || {};

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadMarks(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Overall KPI Summary */}
      <View style={styles.kpiGrid}>
        <Card accentColor={COLORS.gold} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Overall %</Text>
          <Text style={[styles.kpiValue, TYPOGRAPHY.tabularSemi, { color: COLORS.goldDark }]}>
            {summary.overallPercentage ?? 0}%
          </Text>
        </Card>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Overall Grade</Text>
          <Text style={styles.kpiValueHeading}>{summary.overallGrade || '—'}</Text>
        </Card>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Marks</Text>
          <Text style={[styles.kpiValue, TYPOGRAPHY.tabularSemi]}>
            {summary.totalObtained ?? 0} / {summary.totalMax ?? 0}
          </Text>
        </Card>
        <Card accentColor={COLORS.gold} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Subjects</Text>
          <Text style={[styles.kpiValue, TYPOGRAPHY.tabularSemi]}>
            {summary.totalSubjects ?? 0}
          </Text>
        </Card>
      </View>

      {/* Switcher */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setViewMode('subject');
          }}
          style={[styles.tabBtn, viewMode === 'subject' ? styles.tabBtnActive : null]}
        >
          <Text style={[styles.tabText, viewMode === 'subject' ? styles.tabTextActive : null]}>
            Subject-Wise
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            triggerLight();
            setViewMode('exam');
          }}
          style={[styles.tabBtn, viewMode === 'exam' ? styles.tabBtnActive : null]}
        >
          <Text style={[styles.tabText, viewMode === 'exam' ? styles.tabTextActive : null]}>
            Exam-Wise
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {viewMode === 'subject' ? (
        (data.bySubject || []).length === 0 ? (
          <EmptyState
            icon="clipboard-outline"
            title="No Subject Marks Yet"
            subtitle="Subject marks entered by your teachers will appear here."
          />
        ) : (
          <View style={styles.listGap}>
            {(data.bySubject || []).map((sub) => (
              <Card key={sub.subject} accentColor={COLORS.gold} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>{sub.subject}</Text>
                  <StatusBadge
                    label={`Grade ${sub.latestGrade || '—'}`}
                    tone={sub.latestGrade === 'F' ? 'danger' : 'gold'}
                  />
                </View>
                <View style={styles.scoreRow}>
                  <Text style={[styles.pctText, TYPOGRAPHY.tabularSemi]}>
                    {sub.averagePercentage}%
                  </Text>
                  <Text style={[styles.marksMeta, TYPOGRAPHY.tabular]}>
                    {sub.totalObtained} / {sub.totalMax} ({sub.assessmentsCount} test
                    {sub.assessmentsCount === 1 ? '' : 's'})
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        )
      ) : (
        <View style={{ gap: 10 }}>
          {examNames.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              overScrollMode="never"
              contentContainerStyle={styles.examFilterRow}
            >
              <TouchableOpacity
                onPress={() => {
                  triggerLight();
                  setExamFilter('');
                }}
                style={[styles.filterPill, !examFilter ? styles.filterPillActive : null]}
              >
                <Text style={[styles.filterText, !examFilter ? styles.filterTextActive : null]}>
                  All Exams
                </Text>
              </TouchableOpacity>
              {examNames.map((name) => {
                const active = examFilter === name;
                return (
                  <TouchableOpacity
                    key={name}
                    onPress={() => {
                      triggerLight();
                      setExamFilter(name);
                    }}
                    style={[styles.filterPill, active ? styles.filterPillActive : null]}
                  >
                    <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                      {name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {filteredMarks.length === 0 ? (
            <EmptyState
              icon="book-outline"
              title="No Exam Marks Found"
              subtitle="No assessment marks match this filter."
            />
          ) : (
            <View style={styles.listGap}>
              {filteredMarks.map((m) => (
                <Card key={m.id} accentColor={COLORS.navy} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{m.subject}</Text>
                      <Text style={[styles.examSub, TYPOGRAPHY.tabular]}>
                        {m.examName} • {formatUtcDate(m.examDate)}
                      </Text>
                    </View>
                    <StatusBadge
                      label={m.grade}
                      tone={m.grade === 'F' ? 'danger' : 'success'}
                    />
                  </View>

                  <View style={styles.scoreRow}>
                    <Text style={[styles.marksBold, TYPOGRAPHY.tabularSemi]}>
                      {m.marksObtained} / {m.maxMarks}
                    </Text>
                    <Text style={[styles.pctSmall, TYPOGRAPHY.tabularSemi]}>
                      {m.percentage}%
                    </Text>
                  </View>

                  {m.remarks ? (
                    <Text style={styles.remarks}>Remarks: {m.remarks}</Text>
                  ) : null}
                  {m.enteredByName ? (
                    <Text style={styles.teacherName}>Evaluated by: {m.enteredByName}</Text>
                  ) : null}
                </Card>
              ))}
            </View>
          )}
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: SPACING.md,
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
  kpiValue: {
    marginTop: 4,
    fontSize: 18,
    color: COLORS.navy,
  },
  kpiValueHeading: {
    marginTop: 4,
    fontFamily: FONTS.headingExtra,
    fontSize: 18,
    color: COLORS.navy,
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
  examFilterRow: {
    gap: 8,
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
  itemCard: {
    padding: SPACING.md,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  examSub: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  scoreRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  pctText: {
    fontSize: 22,
    color: COLORS.navy,
  },
  marksMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  marksBold: {
    fontSize: 17,
    color: COLORS.navy,
  },
  pctSmall: {
    fontSize: 14,
    color: COLORS.goldDark,
  },
  remarks: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  teacherName: {
    marginTop: 4,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
