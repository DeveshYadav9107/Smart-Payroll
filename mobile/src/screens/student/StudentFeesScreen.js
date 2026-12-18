import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { CheckCircle, Copy, X, XCircle } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr, formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';
import { printAndShareHtmlPdf } from '../../utils/pdfHelper';

const PAYMENT_METHODS = ['UPI', 'BANK_TRANSFER', 'NEFT_IMPS', 'CASH_COUNTER', 'CARD'];
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

function statusTone(status) {
  if (status === 'PAID' || status === 'APPROVED') return 'success';
  if (status === 'PARTIAL' || status === 'UNDER_REVIEW' || status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

function buildReceiptHtml({ payment, feeRecord, student, school }) {
  const schoolName = school?.schoolName || 'RMS World School';
  const address =
    [school?.address, school?.city, school?.state].filter(Boolean).join(', ') ||
    'RMS Group of Institutions';
  const original = Number(feeRecord?.originalAmount ?? feeRecord?.totalAmount ?? 0);
  const discount = Number(feeRecord?.scholarshipDiscount || 0);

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
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          td { padding: 8px 4px; border-bottom: 1px solid #EEF0F4; }
          .right { text-align: right; font-weight: bold; }
          .total { font-size: 16px; font-weight: bold; color: #0A2240; border-top: 2px solid #0A2240; }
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
              <div style="font-weight:bold;font-size:13px">${payment.receiptNumber}</div>
              <div class="sub">Status: ${payment.status}</div>
            </div>
          </div>
          <div class="grid">
            <div><strong>Student:</strong> ${student.firstName} ${student.lastName}</div>
            <div><strong>Roll Number:</strong> ${student.rollNumber} &nbsp;|&nbsp; <strong>Class:</strong> ${student.className} - ${student.section}</div>
            <div><strong>Paid Date:</strong> ${formatUtcDate(payment.paidAt)} &nbsp;|&nbsp; <strong>Method:</strong> ${payment.paymentMethod}</div>
            <div><strong>Transaction Ref:</strong> ${payment.transactionRef || '-'}</div>
          </div>
          <table>
            <tr><td>Fee Title</td><td class="right">${feeRecord?.feeTitle || '-'} (${feeRecord?.academicYear || ''})</td></tr>
            <tr><td>Original Amount</td><td class="right">${formatInr(original)}</td></tr>
            ${discount > 0 ? `<tr><td style="color:#047857">Scholarship Deduction</td><td class="right" style="color:#047857">-${formatInr(discount)}</td></tr>` : ''}
            <tr><td>Net Payable Fee</td><td class="right">${formatInr(feeRecord?.totalAmount)}</td></tr>
            <tr><td>Total Paid</td><td class="right">${formatInr(feeRecord?.paidAmount)}</td></tr>
            <tr><td>Remaining Balance</td><td class="right">${formatInr(feeRecord?.pendingAmount)}</td></tr>
            <tr class="total"><td>Amount Submitted (This Receipt)</td><td class="right">${formatInr(payment.amount)}</td></tr>
          </table>
        </div>
      </body>
    </html>
  `;
}

export function StudentFeesScreen() {
  const [records, setRecords] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalOriginalFees: 0,
    totalScholarshipDiscount: 0,
    totalFees: 0,
    totalPaid: 0,
    totalPending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [payTarget, setPayTarget] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(false);
  const [copiedText, setCopiedText] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [sharingReceiptId, setSharingReceiptId] = useState('');

  const loadFees = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.listFees();
      setRecords(res.data?.records || []);
      setPayments(res.data?.payments || []);
      setSummary(
        res.data?.summary || {
          totalOriginalFees: 0,
          totalScholarshipDiscount: 0,
          totalFees: 0,
          totalPaid: 0,
          totalPending: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch fee details.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFees(false);
  }, [loadFees]);

  const openPayModal = async (record) => {
    setPayTarget(record);
    setAmount(String(record.pendingAmount ?? ''));
    setPaymentMethod('UPI');
    setTransactionRef('');
    setProofFile(null);
    setModalError('');
    setCopiedText('');
    setConfigLoading(true);
    try {
      const res = await studentApi.getPaymentConfig();
      setPaymentConfig(res.data?.config || null);
    } catch {
      setPaymentConfig(null);
    } finally {
      setConfigLoading(false);
    }
  };

  const handleCopy = async (label, value) => {
    if (!value) return;
    triggerLight();
    await Clipboard.setStringAsync(String(value));
    setCopiedText(`${label} copied`);
    setTimeout(() => setCopiedText(''), 2000);
  };

  const pickImageProof = async () => {
    setModalError('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setModalError('Media library permission is required to upload payment proof.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_PROOF_BYTES) {
      setModalError('Proof image must be 5 MB or smaller.');
      return;
    }
    setProofFile({
      uri: asset.uri,
      name: asset.fileName || 'payment-proof.jpg',
      mimeType: asset.mimeType || 'image/jpeg',
    });
  };

  const pickDocumentProof = async () => {
    setModalError('');
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const mime = asset.mimeType || 'application/pdf';
    if (!ALLOWED_MIME.has(mime)) {
      setModalError('Unsupported format. Allowed: PNG, JPEG, WEBP, PDF.');
      return;
    }
    if (asset.size && asset.size > MAX_PROOF_BYTES) {
      setModalError('Proof file must not exceed 5 MB.');
      return;
    }
    setProofFile({
      uri: asset.uri,
      name: asset.name || 'payment-proof.pdf',
      mimeType: mime,
    });
  };

  const handleSubmitPayment = async () => {
    if (!payTarget) return;
    setModalError('');
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      triggerWarning();
      setModalError('Enter a valid payment amount.');
      return;
    }

    setSubmitting(true);
    try {
      await studentApi.submitFeePayment({
        feeRecordId: payTarget.id,
        amount: numericAmount,
        paymentMethod,
        transactionRef: transactionRef.trim(),
        file: proofFile,
      });
      triggerSuccess();
      setPayTarget(null);
      setNotice('Fee payment submitted and pending admin verification.');
      await loadFees(false);
    } catch (err) {
      triggerWarning();
      setModalError(extractApiError(err, 'Failed to submit fee payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareReceipt = async (paymentId) => {
    setSharingReceiptId(paymentId);
    setError('');
    try {
      const res = await studentApi.getFeeReceipt(paymentId);
      const receipt = res.data;
      if (!receipt?.payment || !receipt?.student) {
        throw new Error('Receipt details not available.');
      }
      const html = buildReceiptHtml(receipt);
      await printAndShareHtmlPdf({
        html,
        dialogTitle: `Fee Receipt ${receipt.payment.receiptNumber}`,
      });
      triggerSuccess();
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Unable to generate PDF receipt.'));
    } finally {
      setSharingReceiptId('');
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading fee details..." />;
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
          onRefresh={() => loadFees(true)}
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

      {/* 4 Summary KPIs */}
      <View style={styles.kpiGrid}>
        <Card accentColor={COLORS.navy} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Fees</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi]}>
            {formatInr(summary.totalOriginalFees ?? summary.totalFees)}
          </Text>
        </Card>
        <Card accentColor={COLORS.successText} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Scholarship</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
            -{formatInr(summary.totalScholarshipDiscount)}
          </Text>
        </Card>
        <Card accentColor={COLORS.successText} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Paid</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: COLORS.successText }]}>
            {formatInr(summary.totalPaid)}
          </Text>
        </Card>
        <Card accentColor={COLORS.gold} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Net Balance Due</Text>
          <Text style={[styles.kpiVal, TYPOGRAPHY.tabularSemi, { color: COLORS.goldDark }]}>
            {formatInr(summary.totalPending)}
          </Text>
        </Card>
      </View>

      {/* Fee Records */}
      <Text style={styles.sectionTitle}>ASSIGNED FEE RECORDS ({records.length})</Text>
      {records.length === 0 ? (
        <EmptyState
          icon="card-outline"
          title="No Fee Records Assigned"
          subtitle="Tuition or transport fee records assigned to you will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {records.map((r) => {
            const orig = Number(r.originalAmount ?? r.totalAmount ?? 0);
            const disc = Number(r.scholarshipDiscount || 0);
            return (
              <Card key={r.id} accentColor={COLORS.gold} style={styles.recordCard}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recordTitle}>{r.feeTitle}</Text>
                    <Text style={[styles.recordMeta, TYPOGRAPHY.tabular]}>
                      {r.feeCategory || 'TUITION'} • {r.academicYear} • Due{' '}
                      {formatUtcDate(r.dueDate)}
                    </Text>
                  </View>
                  <StatusBadge label={r.status} tone={statusTone(r.status)} />
                </View>

                <View style={styles.breakdownBox}>
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>Original Fee</Text>
                    <Text style={[styles.breakVal, TYPOGRAPHY.tabular]}>{formatInr(orig)}</Text>
                  </View>
                  {disc > 0 ? (
                    <View style={styles.breakRow}>
                      <Text style={[styles.breakLabel, { color: COLORS.successText }]}>
                        Scholarship {r.scholarshipLabel ? `(${r.scholarshipLabel})` : ''}
                      </Text>
                      <Text
                        style={[
                          styles.breakVal,
                          TYPOGRAPHY.tabular,
                          { color: COLORS.successText },
                        ]}
                      >
                        -{formatInr(disc)}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>Net Payable</Text>
                    <Text style={[styles.breakValBold, TYPOGRAPHY.tabularSemi]}>
                      {formatInr(r.totalAmount)}
                    </Text>
                  </View>
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>Paid / Remaining Balance</Text>
                    <Text style={[styles.breakValBold, TYPOGRAPHY.tabularSemi]}>
                      {formatInr(r.paidAmount)} / {formatInr(r.pendingAmount)}
                    </Text>
                  </View>
                </View>

                {r.status !== 'PAID' && Number(r.pendingAmount) > 0 ? (
                  <Button
                    title="Pay Fee"
                    icon="card-outline"
                    iconWeight="duotone"
                    variant="navy"
                    onPress={() => openPayModal(r)}
                    style={{ marginTop: 10 }}
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      )}

      {/* Payment History */}
      <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>
        PAYMENT HISTORY ({payments.length})
      </Text>
      {payments.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="No Payments Submitted"
          subtitle="Your submitted UPI/bank receipts and verification statuses will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {payments.map((p) => (
            <Card key={p.id} style={styles.recordCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.receiptNo, TYPOGRAPHY.tabularSemi]}>
                    {p.receiptNumber}
                  </Text>
                  <Text style={styles.recordTitle}>{p.feeRecord?.feeTitle || 'Fee Payment'}</Text>
                  <Text style={[styles.recordMeta, TYPOGRAPHY.tabular]}>
                    {p.paymentMethod} • {formatUtcDate(p.paidAt)}
                    {p.transactionRef ? ` • Ref: ${p.transactionRef}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[styles.payAmt, TYPOGRAPHY.tabularSemi]}>
                    {formatInr(p.amount)}
                  </Text>
                  <StatusBadge label={p.status} tone={statusTone(p.status)} />
                </View>
              </View>

              <Button
                title={
                  sharingReceiptId === p.id ? 'Preparing Receipt PDF...' : 'Share / Save Receipt PDF'
                }
                icon="share-outline"
                iconWeight="duotone"
                variant="outline"
                loading={sharingReceiptId === p.id}
                onPress={() => handleShareReceipt(p.id)}
                style={{ marginTop: 10 }}
              />
            </Card>
          ))}
        </View>
      )}

      {/* Pay Fee Modal */}
      <Modal
        visible={Boolean(payTarget)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setPayTarget(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPayTarget(null)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Pay Fee — {payTarget?.feeTitle}</Text>
                  <Text style={[styles.modalSub, TYPOGRAPHY.tabularSemi]}>
                    Remaining Balance: {formatInr(payTarget?.pendingAmount)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setPayTarget(null)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {/* Official School Payment Gateway Box */}
              <View style={styles.gatewayBox}>
                <Text style={styles.gatewayTitle}>Official School Payment Details</Text>
                {configLoading ? (
                  <Text style={styles.gatewayInfo}>Loading school payment details...</Text>
                ) : !paymentConfig ? (
                  <Text style={styles.gatewayWarn}>
                    Gateway details not configured yet. You may still enter your reference
                    below.
                  </Text>
                ) : (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.gatewayInfo}>
                      Gateway: <Text style={styles.bold}>{paymentConfig.gatewayName}</Text>
                    </Text>

                    {paymentConfig.upiId ? (
                      <TouchableOpacity
                        style={styles.copyBox}
                        onPress={() => handleCopy('UPI ID', paymentConfig.upiId)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.copyLabel}>UPI ID (Tap to Copy)</Text>
                          <Text style={[styles.copyValue, TYPOGRAPHY.tabularSemi]}>
                            {paymentConfig.upiId}
                          </Text>
                        </View>
                        <Copy size={18} color={COLORS.navy} weight="duotone" />
                      </TouchableOpacity>
                    ) : null}

                    {paymentConfig.bankName || paymentConfig.accountNumber ? (
                      <TouchableOpacity
                        style={styles.copyBox}
                        onPress={() =>
                          handleCopy('Account #', paymentConfig.accountNumber || '')
                        }
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.copyLabel}>
                            {paymentConfig.bankName || 'Bank Account'} (Tap to Copy)
                          </Text>
                          <Text style={[styles.copyValue, TYPOGRAPHY.tabularSemi]}>
                            {paymentConfig.accountNumber || '—'}
                            {paymentConfig.ifscCode ? ` • IFSC: ${paymentConfig.ifscCode}` : ''}
                          </Text>
                          {paymentConfig.accountHolderName ? (
                            <Text style={styles.copySub}>{paymentConfig.accountHolderName}</Text>
                          ) : null}
                        </View>
                        <Copy size={18} color={COLORS.navy} weight="duotone" />
                      </TouchableOpacity>
                    ) : null}

                    {copiedText ? (
                      <Text style={styles.copiedNotice}>{copiedText}</Text>
                    ) : null}

                    {paymentConfig.qrImageUrl ? (
                      <View style={styles.qrWrap}>
                        <Image
                          source={{ uri: paymentConfig.qrImageUrl }}
                          style={styles.qrImage}
                          resizeMode="contain"
                        />
                        <Text style={styles.qrCaption}>Scan to Pay</Text>
                      </View>
                    ) : null}

                    {paymentConfig.instructions ? (
                      <Text style={styles.instructions}>{paymentConfig.instructions}</Text>
                    ) : null}
                  </View>
                )}
              </View>

              {modalError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{modalError}</Text>
                </View>
              ) : null}

              <Input
                label="Payment Amount (INR) *"
                value={amount}
                onChangeText={setAmount}
                placeholder="Enter amount"
                keyboardType="decimal-pad"
                inputStyle={TYPOGRAPHY.tabularSemi}
              />

              <Text style={styles.methodLabel}>Payment Method *</Text>
              <View style={styles.methodWrap}>
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethod === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      onPress={() => {
                        triggerLight();
                        setPaymentMethod(m);
                      }}
                      style={[styles.methodPill, active ? styles.methodPillActive : null]}
                    >
                      <Text
                        style={[
                          styles.methodPillText,
                          active ? styles.methodPillTextActive : null,
                        ]}
                      >
                        {m.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Transaction Reference / UTR"
                value={transactionRef}
                onChangeText={setTransactionRef}
                placeholder="e.g. UPI Ref / UTR Number"
              />

              <Text style={styles.methodLabel}>Payment Proof Screenshot / PDF (Max 5 MB)</Text>
              <View style={styles.proofBtns}>
                <Button
                  title="Pick Photo"
                  icon="image-outline"
                  variant="outline"
                  onPress={pickImageProof}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Pick PDF/Doc"
                  icon="document-outline"
                  variant="outline"
                  onPress={pickDocumentProof}
                  style={{ flex: 1 }}
                />
              </View>

              {proofFile ? (
                <View style={styles.proofAttached}>
                  <CheckCircle size={16} color={COLORS.successText} weight="duotone" />
                  <Text style={styles.proofFileName} numberOfLines={1}>
                    {proofFile.name}
                  </Text>
                  <TouchableOpacity onPress={() => setProofFile(null)}>
                    <XCircle size={18} color={COLORS.dangerText} weight="duotone" />
                  </TouchableOpacity>
                </View>
              ) : null}

              <Button
                title={submitting ? 'Submitting Payment...' : 'Submit Fee Payment'}
                icon="checkmark-done-outline"
                iconWeight="duotone"
                variant="gold"
                loading={submitting}
                onPress={handleSubmitPayment}
                style={{ marginTop: 14, marginBottom: 16 }}
              />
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
    paddingBottom: 32,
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: SPACING.lg,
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
    fontSize: 16,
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
  recordCard: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  recordTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  recordMeta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  breakdownBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    gap: 4,
  },
  breakRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  breakLabel: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  breakVal: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  breakValBold: {
    fontSize: 12,
    color: COLORS.navy,
  },
  receiptNo: {
    fontSize: 11,
    color: COLORS.goldDark,
    marginBottom: 2,
  },
  payAmt: {
    fontSize: 15,
    color: COLORS.navy,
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
    gap: 10,
    paddingBottom: 12,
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
    fontSize: 12,
    color: COLORS.goldDark,
  },
  gatewayBox: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: SPACING.md,
  },
  gatewayTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  gatewayInfo: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  gatewayWarn: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.warningText,
  },
  bold: {
    fontFamily: FONTS.bodySemi,
    color: COLORS.navy,
  },
  copyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.sm,
    padding: 10,
    gap: 8,
  },
  copyLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    color: COLORS.goldDark,
  },
  copyValue: {
    marginTop: 2,
    fontSize: 13,
    color: COLORS.navy,
  },
  copySub: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  copiedNotice: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.successText,
  },
  qrWrap: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrImage: {
    width: 150,
    height: 150,
  },
  qrCaption: {
    marginTop: 4,
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  instructions: {
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  methodLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  methodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.md,
  },
  methodPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  methodPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  methodPillText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  methodPillTextActive: {
    color: COLORS.goldLight,
  },
  proofBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  proofAttached: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  proofFileName: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
});
