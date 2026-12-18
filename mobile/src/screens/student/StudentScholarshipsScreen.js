import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarBlank, CheckCircle } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr, formatUtcDate } from '../../utils/formatters';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';

function statusTone(status) {
  if (status === 'AWARDED') return 'success';
  if (status === 'APPLIED' || status === 'TEST_COMPLETED') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StudentScholarshipsScreen() {
  const [schemes, setSchemes] = useState([]);
  const [myScholarships, setMyScholarships] = useState([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [applyingId, setApplyingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getScholarships();
      setSchemes(res.data?.schemes || []);
      setMyScholarships(res.data?.myScholarships || []);
      setTotalSaved(res.data?.totalScholarshipSaved || 0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch scholarships.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleApply = async (schemeId) => {
    setApplyingId(schemeId);
    setError('');
    setNotice('');
    try {
      const res = await studentApi.applyScholarship(schemeId);
      triggerSuccess();
      setNotice(res.message || 'Scholarship application submitted.');
      await loadData(false);
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to apply for scholarship.'));
    } finally {
      setApplyingId('');
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading scholarships..." />;
  }

  const awardedCount = myScholarships.filter((s) => s.applicationStatus === 'AWARDED').length;
  const appliedMap = new Map(myScholarships.map((m) => [m.schemeId, m]));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      {notice ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{notice}</Text>
        </View>
      ) : null}

      {/* Top Summary Cards */}
      <View style={styles.kpiRow}>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Awarded Count</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi]}>{awardedCount}</Text>
        </Card>
        <Card accentColor={COLORS.successText} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Fee Savings</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
            {formatInr(totalSaved)}
          </Text>
        </Card>
      </View>

      {/* My Scholarships */}
      <Text style={styles.sectionTitle}>MY SCHOLARSHIPS &amp; APPLICATIONS ({myScholarships.length})</Text>
      {myScholarships.length === 0 ? (
        <EmptyState
          icon="trophy-outline"
          title="No Applications Yet"
          subtitle="Apply to an active scholarship scheme below to unlock merit fee deductions."
          style={{ marginBottom: SPACING.lg }}
        />
      ) : (
        <View style={[styles.listGap, { marginBottom: SPACING.lg }]}>
          {myScholarships.map((item) => {
            const concession =
              item.applicationStatus === 'AWARDED' && Number(item.discountValue) > 0
                ? item.discountType === 'PERCENTAGE'
                  ? `${item.discountValue}% Off`
                  : `${formatInr(item.discountValue)} Off`
                : '—';

            return (
              <Card key={item.id} accentColor={COLORS.navy} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.codeText, TYPOGRAPHY.tabularSemi]}>
                      {item.scheme?.code}
                    </Text>
                    <Text style={styles.cardTitle}>{item.scheme?.title}</Text>
                  </View>
                  <StatusBadge
                    label={item.applicationStatus}
                    tone={statusTone(item.applicationStatus)}
                  />
                </View>

                <View style={styles.statsRow}>
                  <Text style={[styles.statText, TYPOGRAPHY.tabular]}>
                    Score:{' '}
                    {item.testScore !== null && item.testScore !== undefined
                      ? `${item.testScore}${item.maxScore ? ` / ${item.maxScore}` : ''}`
                      : '—'}
                  </Text>
                  <Text
                    style={[
                      styles.statText,
                      TYPOGRAPHY.tabularSemi,
                      { color: COLORS.successText },
                    ]}
                  >
                    Concession: {concession}
                  </Text>
                </View>

                {item.remarks ? (
                  <Text style={styles.remarks}>Remarks: {item.remarks}</Text>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}

      {/* Available Schemes */}
      <Text style={styles.sectionTitle}>AVAILABLE SCHOLARSHIP SCHEMES ({schemes.length})</Text>
      {schemes.length === 0 ? (
        <EmptyState
          icon="ribbon-outline"
          title="No Active Scholarship Tests"
          subtitle="Check back later for upcoming scholarship test registrations."
        />
      ) : (
        <View style={styles.listGap}>
          {schemes.map((scheme) => {
            const existing = appliedMap.get(scheme.id);
            const offerLabel =
              scheme.discountType === 'PERCENTAGE'
                ? `Up to ${scheme.maxDiscountValue}% Off`
                : `Up to ${formatInr(scheme.maxDiscountValue)} Off`;

            return (
              <Card key={scheme.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.codePill}>
                    <Text style={[styles.codeText, TYPOGRAPHY.tabularSemi]}>
                      {scheme.code}
                    </Text>
                  </View>
                  <StatusBadge label={offerLabel} tone="gold" />
                </View>

                <Text style={[styles.cardTitle, { marginTop: 8 }]}>{scheme.title}</Text>
                {scheme.description ? (
                  <Text style={styles.desc}>{scheme.description}</Text>
                ) : null}

                <View style={styles.metaList}>
                  <View style={styles.metaItem}>
                    <CalendarBlank size={13} color={COLORS.goldDark} weight="duotone" />
                    <Text style={[styles.metaText, TYPOGRAPHY.tabular]}>
                      Test: {scheme.testDate ? formatUtcDate(scheme.testDate) : 'TBA'} •
                      Deadline:{' '}
                      {scheme.registrationDeadline
                        ? formatUtcDate(scheme.registrationDeadline)
                        : 'Open'}
                    </Text>
                  </View>
                  <Text style={styles.metaText}>
                    Applies To: {scheme.applicableFeeCategory}
                    {scheme.eligibilityCriteria ? ` • ${scheme.eligibilityCriteria}` : ''}
                  </Text>
                </View>

                {existing ? (
                  <View style={styles.appliedRow}>
                    <CheckCircle size={16} color={COLORS.successText} weight="duotone" />
                    <Text style={styles.appliedText}>
                      Status: {existing.applicationStatus}
                    </Text>
                  </View>
                ) : (
                  <Button
                    title={applyingId === scheme.id ? 'Applying...' : 'Apply Now'}
                    variant="navy"
                    loading={applyingId === scheme.id}
                    onPress={() => handleApply(scheme.id)}
                    style={{ marginTop: 12 }}
                  />
                )}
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
  successBox: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.lg,
  },
  kpiCard: {
    flex: 1,
    padding: SPACING.md,
  },
  kpiLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  kpiVal: {
    marginTop: 4,
    fontSize: 18,
    color: COLORS.navy,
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
  card: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  codePill: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  codeText: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  statsRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  remarks: {
    marginTop: 6,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  desc: {
    marginTop: 6,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  metaList: {
    marginTop: 8,
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  appliedRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appliedText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
});
