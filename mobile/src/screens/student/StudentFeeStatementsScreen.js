import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FileText } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr, formatUtcDate } from '../../utils/formatters';
import { triggerSuccess, triggerWarning } from '../../utils/haptics';
import { downloadAndSharePdf } from '../../utils/pdfHelper';

export function StudentFeeStatementsScreen() {
  const { user } = useAuth();
  const [statements, setStatements] = useState([]);
  const [liveSummary, setLiveSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');
  const [error, setError] = useState('');

  const loadStatements = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.listFeeStatements();
      setStatements(res.data?.statements || []);
      setLiveSummary(res.data?.liveSummary || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch fee statements.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStatements(false);
  }, [loadStatements]);

  const handleDownloadLive = async () => {
    setDownloadingId('live');
    setError('');
    try {
      const roll = user?.rollNumber || 'Student';
      await downloadAndSharePdf({
        endpointPath: '/student/fee-statements/live/download',
        filename: `RMS_Consolidated_Fee_Statement_${roll}.pdf`,
        dialogTitle: 'Save / Share Consolidated Fee Statement',
      });
      triggerSuccess();
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to download consolidated PDF statement.'));
    } finally {
      setDownloadingId('');
    }
  };

  const handleDownloadIssued = async (stmt) => {
    setDownloadingId(stmt.id);
    setError('');
    try {
      await downloadAndSharePdf({
        endpointPath: `/student/fee-statements/${stmt.id}/download`,
        filename: `RMS_Fee_Statement_${stmt.statementNumber}.pdf`,
        dialogTitle: `Fee Statement ${stmt.statementNumber}`,
      });
      triggerSuccess();
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to download fee statement PDF.'));
    } finally {
      setDownloadingId('');
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading fee statements..." />;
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
          onRefresh={() => loadStatements(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Live Consolidated Statement Card */}
      <Card accentColor={COLORS.gold} style={styles.liveCard}>
        <View style={styles.liveHeader}>
          <View style={styles.liveIcon}>
            <FileText size={22} color={COLORS.goldLight} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.liveTitle}>Consolidated Live Fee Statement</Text>
            <Text style={[styles.liveSub, TYPOGRAPHY.tabular]}>
              Academic Year: {liveSummary?.academicYear || user?.academicYear || '-'}
            </Text>
          </View>
        </View>

        {liveSummary ? (
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.sLabel}>Original</Text>
              <Text style={[styles.sValue, TYPOGRAPHY.tabularSemi]}>
                {formatInr(liveSummary.totalFees)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.sLabel}>Scholarship</Text>
              <Text style={[styles.sValue, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
                -{formatInr(liveSummary.totalScholarship)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.sLabel}>Net Payable</Text>
              <Text style={[styles.sValue, TYPOGRAPHY.tabularSemi]}>
                {formatInr(liveSummary.netPayable)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.sLabel}>Paid</Text>
              <Text style={[styles.sValue, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
                {formatInr(liveSummary.totalPaid)}
              </Text>
            </View>
            <View style={[styles.summaryItem, styles.summaryItemFull]}>
              <Text style={styles.sLabel}>Balance Due</Text>
              <Text
                style={[
                  styles.sValue,
                  TYPOGRAPHY.tabularSemi,
                  {
                    color:
                      Number(liveSummary.balanceDue) > 0
                        ? COLORS.dangerText
                        : COLORS.successText,
                  },
                ]}
              >
                {formatInr(liveSummary.balanceDue)}
              </Text>
            </View>
          </View>
        ) : null}

        <Button
          title={
            downloadingId === 'live'
              ? 'Preparing PDF...'
              : 'Download Consolidated Live Statement (PDF)'
          }
          icon="download-outline"
          iconWeight="duotone"
          variant="navy"
          loading={downloadingId === 'live'}
          onPress={handleDownloadLive}
          style={{ marginTop: 12 }}
        />
      </Card>

      {/* Admin-Issued Statements */}
      <Text style={styles.sectionTitle}>
        ADMIN-ISSUED OFFICIAL STATEMENTS ({statements.length})
      </Text>

      {statements.length === 0 ? (
        <EmptyState
          icon="documents-outline"
          title="No Archived Official Statements Yet"
          subtitle="You can always download your live consolidated PDF fee statement above."
        />
      ) : (
        <View style={styles.listGap}>
          {statements.map((stmt) => (
            <Card key={stmt.id} accentColor={COLORS.navy} style={styles.stmtCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stmtNo, TYPOGRAPHY.tabularSemi]}>
                    {stmt.statementNumber}
                  </Text>
                  <Text style={styles.stmtTitle}>{stmt.title}</Text>
                  <Text style={[styles.stmtMeta, TYPOGRAPHY.tabular]}>
                    {stmt.academicYear} • Issued {formatUtcDate(stmt.issuedAt)}
                  </Text>
                </View>
                <StatusBadge
                  label={`Bal ${formatInr(stmt.balanceDue)}`}
                  tone={Number(stmt.balanceDue) > 0 ? 'danger' : 'success'}
                />
              </View>

              <View style={styles.stmtNums}>
                <Text style={[styles.stmtNumText, TYPOGRAPHY.tabularSemi]}>
                  Net: {formatInr(stmt.netPayable)}
                </Text>
                <Text
                  style={[
                    styles.stmtNumText,
                    TYPOGRAPHY.tabularSemi,
                    { color: COLORS.successText },
                  ]}
                >
                  Paid: {formatInr(stmt.totalPaid)}
                </Text>
              </View>

              <Button
                title={downloadingId === stmt.id ? 'Downloading...' : 'Download PDF Statement'}
                icon="download-outline"
                iconWeight="duotone"
                variant="gold"
                loading={downloadingId === stmt.id}
                onPress={() => handleDownloadIssued(stmt)}
                style={{ marginTop: 10 }}
              />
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
  liveCard: {
    backgroundColor: COLORS.cream,
    borderColor: COLORS.goldBorder,
    marginBottom: SPACING.lg,
  },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  liveIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  liveSub: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  summaryItem: {
    width: '48.8%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  summaryItemFull: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  sValue: {
    marginTop: 2,
    fontSize: 14,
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
  stmtCard: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  stmtNo: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  stmtTitle: {
    marginTop: 2,
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  stmtMeta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  stmtNums: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stmtNumText: {
    fontSize: 12,
    color: COLORS.navy,
  },
});
