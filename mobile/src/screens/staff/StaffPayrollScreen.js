import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';
import { printAndShareHtmlPdf } from '../../utils/pdfHelper';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function statusTone(status) {
  if (status === 'PAID') return 'success';
  if (status === 'GENERATED') return 'warning';
  return 'neutral';
}

function buildPayslipHtml({ payroll, employee, school }) {
  const monthLabel = MONTHS[(payroll.month || 1) - 1] || payroll.month;
  const schoolName = school?.schoolName || 'RMS World School';
  const address =
    [school?.address, school?.city, school?.state, school?.pincode].filter(Boolean).join(', ') ||
    'RMS Group of Institutions';
  const totalDeductions =
    Number(payroll.pfDeduction || 0) +
    Number(payroll.taxDeduction || 0) +
    Number(payroll.otherDeductions || 0);

  return `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: Helvetica, Arial, sans-serif; color: #0A2240; padding: 24px; }
          .box { border: 1px solid #E6D5A9; border-radius: 12px; padding: 20px; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #C89B3C; padding-bottom: 12px; margin-bottom: 16px; }
          .title { font-size: 20px; font-weight: bold; margin: 0; }
          .sub { font-size: 12px; color: #64748B; margin-top: 4px; }
          .grid { background: #FBF6EA; padding: 12px; border-radius: 8px; font-size: 12px; line-height: 1.7; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
          th { text-align: left; padding: 7px 4px; border-bottom: 1px solid #CBD5E1; background: #FAF9F6; }
          td { padding: 7px 4px; border-bottom: 1px solid #EEF0F4; }
          .right { text-align: right; font-weight: bold; }
          .net { background: #FBF6EA; border: 1px solid #C89B3C; padding: 12px; border-radius: 8px; display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="header">
            <div>
              <h1 class="title">${schoolName}</h1>
              <div class="sub">${address}</div>
            </div>
            <div style="text-align:right">
              <div style="font-weight:bold">${payroll.payslipNumber}</div>
              <div class="sub">${monthLabel} ${payroll.year} • ${payroll.status}</div>
            </div>
          </div>
          <div class="grid">
            <div><strong>Employee:</strong> ${employee.firstName} ${employee.lastName} (${employee.staffId})</div>
            <div><strong>Department:</strong> ${employee.department?.name || '-'} &nbsp;|&nbsp; <strong>Designation:</strong> ${employee.designation || employee.employeeRole}</div>
            <div><strong>Bank:</strong> ${employee.bankName || '-'} &nbsp;|&nbsp; <strong>Account:</strong> ${employee.bankAccountNo || '-'}</div>
            <div><strong>Attendance:</strong> ${payroll.presentDays}/${payroll.workingDays} Present, ${payroll.leaveDays} Leave, ${payroll.absentDays} Absent</div>
          </div>
          <table>
            <tr><th>Earnings</th><th class="right">Amount</th></tr>
            <tr><td>Basic Salary</td><td class="right">${formatInr(payroll.basicSalary)}</td></tr>
            <tr><td>HRA</td><td class="right">${formatInr(payroll.hra)}</td></tr>
            <tr><td>Allowances</td><td class="right">${formatInr(payroll.allowances)}</td></tr>
            <tr><td><strong>Gross Salary</strong></td><td class="right">${formatInr(payroll.grossSalary)}</td></tr>
          </table>
          <table>
            <tr><th>Deductions</th><th class="right">Amount</th></tr>
            <tr><td>PF Deduction</td><td class="right">${formatInr(payroll.pfDeduction)}</td></tr>
            <tr><td>Tax Deduction</td><td class="right">${formatInr(payroll.taxDeduction)}</td></tr>
            <tr><td>Other / Unpaid Absence</td><td class="right">${formatInr(payroll.otherDeductions)}</td></tr>
            <tr><td><strong>Total Deductions</strong></td><td class="right">${formatInr(totalDeductions)}</td></tr>
          </table>
          <div class="net">
            <span>Net Payable Salary</span>
            <span>${formatInr(payroll.netSalary)}</span>
          </div>
        </div>
      </body>
    </html>
  `;
}

export function StaffPayrollScreen() {
  const currentYear = new Date().getUTCFullYear();
  const [yearFilter, setYearFilter] = useState(String(currentYear));
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [receiptData, setReceiptData] = useState(null);
  const [sharingPdf, setSharingPdf] = useState(false);

  const years = ['', String(currentYear - 1), String(currentYear), String(currentYear + 1)];

  const loadPayslips = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await staffApi.listPayslips(
          yearFilter ? { year: Number(yearFilter) } : {}
        );
        setPayslips(res.data?.payslips || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch payslips.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [yearFilter]
  );

  useEffect(() => {
    loadPayslips(false);
  }, [loadPayslips]);

  const openPayslipReceipt = async (id) => {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const res = await staffApi.getPayslipReceipt(id);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Unable to load payslip details.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleSharePdf = async () => {
    if (!receiptData?.payroll || !receiptData?.employee) return;
    setSharingPdf(true);
    setReceiptError('');
    try {
      const html = buildPayslipHtml(receiptData);
      await printAndShareHtmlPdf({
        html,
        dialogTitle: `Payslip ${receiptData.payroll.payslipNumber}`,
      });
      triggerSuccess();
    } catch (err) {
      triggerWarning();
      setReceiptError(extractApiError(err, 'Unable to export payslip PDF.'));
    } finally {
      setSharingPdf(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading salary payslips..." />;
  }

  const p = receiptData?.payroll;
  const emp = receiptData?.employee;
  const school = receiptData?.school;
  const totalDed = p
    ? Number(p.pfDeduction || 0) + Number(p.taxDeduction || 0) + Number(p.otherDeductions || 0)
    : 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadPayslips(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Year Pills */}
      <View style={styles.yearRow}>
        {years.map((y) => {
          const active = yearFilter === y;
          return (
            <TouchableOpacity
              key={y || 'all'}
              onPress={() => {
                triggerLight();
                setYearFilter(y);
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
                {y || 'All'}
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

      {payslips.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No Published Payslips"
          subtitle="Generated and paid monthly payslips will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {payslips.map((item) => {
            const deductions =
              Number(item.pfDeduction || 0) +
              Number(item.taxDeduction || 0) +
              Number(item.otherDeductions || 0);
            return (
              <Card key={item.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.slipNo, TYPOGRAPHY.tabularSemi]}>
                      {item.payslipNumber}
                    </Text>
                    <Text style={styles.monthTitle}>
                      {MONTHS[(item.month || 1) - 1]} {item.year}
                    </Text>
                  </View>
                  <StatusBadge label={item.status} tone={statusTone(item.status)} />
                </View>

                <View style={styles.statsRow}>
                  <View>
                    <Text style={styles.statLbl}>Gross</Text>
                    <Text style={[styles.statVal, TYPOGRAPHY.tabularSemi]}>
                      {formatInr(item.grossSalary)}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.statLbl}>Deductions</Text>
                    <Text
                      style={[
                        styles.statVal,
                        TYPOGRAPHY.tabularSemi,
                        { color: COLORS.dangerText },
                      ]}
                    >
                      -{formatInr(deductions)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.statLbl}>Net Pay</Text>
                    <Text
                      style={[
                        styles.netVal,
                        TYPOGRAPHY.tabularSemi,
                        { color: COLORS.successText },
                      ]}
                    >
                      {formatInr(item.netSalary)}
                    </Text>
                  </View>
                </View>

                <Button
                  title="View & Share Payslip PDF"
                  icon="document-text-outline"
                  iconWeight="duotone"
                  variant="navy"
                  onPress={() => openPayslipReceipt(item.id)}
                  style={{ marginTop: 10 }}
                />
              </Card>
            );
          })}
        </View>
      )}

      {/* Payslip Receipt Modal */}
      <Modal
        visible={receiptOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setReceiptOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setReceiptOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView showsVerticalScrollIndicator={false} overScrollMode="never">
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>
                    {p ? `Payslip — ${p.payslipNumber}` : 'Payslip Receipt'}
                  </Text>
                  {p ? (
                    <Text style={styles.modalSub}>
                      {MONTHS[(p.month || 1) - 1]} {p.year}
                    </Text>
                  ) : null}
                </View>
                <TouchableOpacity onPress={() => setReceiptOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {receiptLoading ? (
                <LoadingView message="Loading payslip receipt..." />
              ) : receiptError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{receiptError}</Text>
                </View>
              ) : p && emp ? (
                <View style={{ gap: 12 }}>
                  <View style={styles.schoolHeaderBox}>
                    <Text style={styles.schoolName}>
                      {school?.schoolName || 'RMS World School'}
                    </Text>
                    <Text style={styles.schoolAddr}>
                      {[school?.address, school?.city, school?.state]
                        .filter(Boolean)
                        .join(', ') || 'Official Salary Payslip'}
                    </Text>
                  </View>

                  <View style={styles.infoBox}>
                    <Text style={styles.infoLine}>
                      Employee: <Text style={styles.bold}>{emp.firstName} {emp.lastName}</Text> (
                      <Text style={TYPOGRAPHY.tabular}>{emp.staffId}</Text>)
                    </Text>
                    <Text style={styles.infoLine}>
                      Department: {emp.department?.name || '—'} • {emp.designation || emp.employeeRole}
                    </Text>
                    <Text style={[styles.infoLine, TYPOGRAPHY.tabular]}>
                      Attendance: {p.presentDays}/{p.workingDays} Present • {p.leaveDays} Leave •{' '}
                      {p.absentDays} Absent
                    </Text>
                  </View>

                  <View style={styles.breakdownBox}>
                    <Text style={styles.breakHeader}>Earnings</Text>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>Basic Salary</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.basicSalary)}
                      </Text>
                    </View>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>HRA</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.hra)}
                      </Text>
                    </View>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>Allowances</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.allowances)}
                      </Text>
                    </View>
                    <View style={styles.breakRowBold}>
                      <Text style={styles.breakBoldLbl}>Gross Salary</Text>
                      <Text style={[styles.breakBoldVal, TYPOGRAPHY.tabularSemi]}>
                        {formatInr(p.grossSalary)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.breakdownBox}>
                    <Text style={styles.breakHeader}>Deductions</Text>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>PF Deduction</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.pfDeduction)}
                      </Text>
                    </View>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>Tax Deduction</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.taxDeduction)}
                      </Text>
                    </View>
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLbl}>Other / Absence</Text>
                      <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>
                        {formatInr(p.otherDeductions)}
                      </Text>
                    </View>
                    <View style={styles.breakRowBold}>
                      <Text style={styles.breakBoldLbl}>Total Deductions</Text>
                      <Text
                        style={[
                          styles.breakBoldVal,
                          TYPOGRAPHY.tabularSemi,
                          { color: COLORS.dangerText },
                        ]}
                      >
                        {formatInr(totalDed)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.netBar}>
                    <Text style={styles.netBarLbl}>Net Payable Salary</Text>
                    <Text style={[styles.netBarVal, TYPOGRAPHY.tabularSemi]}>
                      {formatInr(p.netSalary)}
                    </Text>
                  </View>

                  <Button
                    title={sharingPdf ? 'Generating PDF...' : 'Download / Share PDF'}
                    icon="share-outline"
                    iconWeight="duotone"
                    variant="gold"
                    loading={sharingPdf}
                    onPress={handleSharePdf}
                    style={{ marginBottom: 14 }}
                  />
                </View>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  yearPill: {
    flex: 1,
    paddingVertical: 8,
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
    fontSize: 12,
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  slipNo: {
    fontSize: 11,
    color: COLORS.goldDark,
  },
  monthTitle: {
    marginTop: 2,
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  statsRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statLbl: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  statVal: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.navy,
  },
  netVal: {
    marginTop: 2,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.soft,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderHairline,
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  modalSub: {
    marginTop: 2,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.goldDark,
  },
  schoolHeaderBox: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  schoolName: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  schoolAddr: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  infoBox: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  infoLine: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bold: {
    fontFamily: FONTS.bodySemi,
    color: COLORS.navy,
  },
  breakdownBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 6,
  },
  breakHeader: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 2,
  },
  breakRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakLbl: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  breakVal: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  breakRowBold: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakBoldLbl: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.navy,
  },
  breakBoldVal: {
    fontSize: 13,
    color: COLORS.navy,
  },
  netBar: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  netBarLbl: {
    fontFamily: FONTS.headingBold,
    fontSize: 13,
    color: COLORS.navy,
  },
  netBarVal: {
    fontSize: 18,
    color: COLORS.navy,
  },
});
