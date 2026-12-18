import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ShieldCheck, Warning, X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

function computeGrade(marks, maxMarks) {
  if (marks === '' || marks === null || marks === undefined) return null;
  const num = Number(marks);
  const max = Number(maxMarks);
  if (Number.isNaN(num) || Number.isNaN(max) || max <= 0 || num < 0 || num > max) return null;
  const pct = (num / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

function gradeTone(grade) {
  if (!grade) return 'neutral';
  if (grade === 'A+' || grade === 'A') return 'success';
  if (grade === 'B+' || grade === 'B' || grade === 'C') return 'navy';
  if (grade === 'D') return 'warning';
  return 'danger';
}

export function StaffMarksScreen() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classKeyFilter, setClassKeyFilter] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Add Subject / Exam Modal (Strictly restricted to assigned classes & subjects)
  const [createOpen, setCreateOpen] = useState(false);
  const [modalClassKey, setModalClassKey] = useState('');
  const [modalSubject, setModalSubject] = useState('');
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxMarks, setMaxMarks] = useState('100');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [roomNumber, setRoomNumber] = useState('');
  const [savingSubject, setSavingSubject] = useState(false);
  const [createError, setCreateError] = useState('');

  // Bulk Marks Entry Modal
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [entriesError, setEntriesError] = useState('');
  const [rosterRows, setRosterRows] = useState([]);
  const [savingMarks, setSavingMarks] = useState(false);

  const filterParts = useMemo(() => {
    if (!classKeyFilter) return { className: '', section: '' };
    const [className, section] = classKeyFilter.split('::');
    return { className: className || '', section: section || '' };
  }, [classKeyFilter]);

  const modalAllowedSubjects = useMemo(() => {
    const matched = classes.find(
      (c) => `${c.className}::${c.section}` === modalClassKey
    );
    return matched?.subjects || [];
  }, [classes, modalClassKey]);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [assignRes, classRes, subRes] = await Promise.all([
          staffApi.listMyMarkAssignments(),
          staffApi.listMarkClasses(),
          staffApi.listMarkSubjects({
            ...(filterParts.className ? { className: filterParts.className } : {}),
            ...(filterParts.section ? { section: filterParts.section } : {}),
          }),
        ]);
        setAssignments(assignRes.data?.assignments || []);
        setClasses(classRes.data?.classes || []);
        setSubjects(subRes.data?.subjects || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load assigned subjects & exams.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filterParts]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const openCreateModal = () => {
    const pickedClass =
      classes.find((c) => `${c.className}::${c.section}` === classKeyFilter) ||
      classes[0] ||
      null;
    setModalClassKey(pickedClass ? `${pickedClass.className}::${pickedClass.section}` : '');
    setModalSubject(pickedClass?.subjects?.[0] || '');
    setExamName('');
    setExamDate(new Date().toISOString().slice(0, 10));
    setMaxMarks('100');
    setStartTime('09:00');
    setEndTime('12:00');
    setRoomNumber('');
    setCreateError('');
    setCreateOpen(true);
  };

  const handleModalClassPick = (key) => {
    triggerLight();
    setModalClassKey(key);
    const matched = classes.find((c) => `${c.className}::${c.section}` === key);
    setModalSubject(matched?.subjects?.[0] || '');
  };

  const handleCreateSubject = async () => {
    setCreateError('');
    const [className, section] = modalClassKey.split('::');
    if (!className || !section || !modalSubject) {
      triggerWarning();
      setCreateError('Select an assigned Class/Section and Subject.');
      return;
    }
    if (!examName.trim()) {
      triggerWarning();
      setCreateError('Exam Name is required (e.g. Unit Test 1).');
      return;
    }

    setSavingSubject(true);
    try {
      const res = await staffApi.createMarkSubject({
        examName: examName.trim(),
        className,
        section,
        subject: modalSubject,
        examDate: examDate.trim(),
        maxMarks: Number(maxMarks),
        ...(startTime.trim() ? { startTime: startTime.trim() } : {}),
        ...(endTime.trim() ? { endTime: endTime.trim() } : {}),
        ...(roomNumber.trim() ? { roomNumber: roomNumber.trim() } : {}),
      });
      triggerSuccess();
      setCreateOpen(false);
      setNotice(res.message || 'Exam schedule added for assigned subject.');
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setCreateError(extractApiError(err, 'Unable to create exam schedule.'));
    } finally {
      setSavingSubject(false);
    }
  };

  const openBulkMarks = async (schedule) => {
    setSelectedSchedule(schedule);
    setEntriesLoading(true);
    setEntriesError('');
    setRosterRows([]);
    try {
      const res = await staffApi.getMarkEntries(schedule.id);
      const students = res.data?.students || [];
      setSelectedSchedule(res.data?.schedule || schedule);
      setRosterRows(
        students.map((stu) => ({
          ...stu,
          marksInput:
            stu.marksObtained !== null && stu.marksObtained !== undefined
              ? String(stu.marksObtained)
              : '',
          remarksInput: stu.remarks || '',
        }))
      );
    } catch (err) {
      setEntriesError(extractApiError(err, 'Failed to fetch class students for marks entry.'));
    } finally {
      setEntriesLoading(false);
    }
  };

  const updateRow = (studentId, field, value) => {
    setRosterRows((prev) =>
      prev.map((row) => (row.id === studentId ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveBulkMarks = async () => {
    if (!selectedSchedule) return;
    setEntriesError('');
    const filled = rosterRows.filter((r) => String(r.marksInput).trim() !== '');
    if (filled.length === 0) {
      triggerWarning();
      setEntriesError('Enter marks for at least one student.');
      return;
    }

    const max = Number(selectedSchedule.maxMarks);
    for (const row of filled) {
      const score = Number(row.marksInput);
      if (Number.isNaN(score) || score < 0 || score > max) {
        triggerWarning();
        setEntriesError(
          `Invalid marks for ${row.firstName} ${row.lastName}. Must be 0 to ${max}.`
        );
        return;
      }
    }

    setSavingMarks(true);
    try {
      const res = await staffApi.bulkSaveMarks({
        examScheduleId: selectedSchedule.id,
        entries: filled.map((row) => ({
          studentId: row.id,
          marksObtained: Number(row.marksInput),
          remarks: row.remarksInput.trim() || undefined,
        })),
      });
      triggerSuccess();
      setSelectedSchedule(null);
      setNotice(res.message || `Saved marks for ${filled.length} student(s).`);
      await loadAll(false);
    } catch (err) {
      triggerWarning();
      setEntriesError(extractApiError(err, 'Unable to save student marks.'));
    } finally {
      setSavingMarks(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading your assigned subjects..." />;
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
          onRefresh={() => loadAll(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Assigned Subjects Strip */}
      <Card accentColor={COLORS.gold} style={styles.assignCard}>
        <View style={styles.assignHeader}>
          <ShieldCheck size={18} color={COLORS.goldDark} weight="duotone" />
          <Text style={styles.assignTitle}>Your Assigned Subjects ({assignments.length})</Text>
        </View>

        {assignments.length === 0 ? (
          <View style={styles.noAssignBox}>
            <Warning size={16} color={COLORS.warningText} weight="duotone" />
            <Text style={styles.noAssignText}>
              No subjects assigned yet. Ask Administration to assign your Class, Section &amp;
              Subject in Teacher Subject Allocations.
            </Text>
          </View>
        ) : (
          <View style={styles.chipsWrap}>
            {assignments.map((a) => (
              <View key={a.id} style={styles.assignChip}>
                <Text style={styles.assignChipText}>
                  {a.className}-{a.section} • {a.subject}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Button
        title="Add Subject / Exam Schedule"
        icon="add-circle-outline"
        iconWeight="duotone"
        variant="navy"
        disabled={assignments.length === 0}
        onPress={openCreateModal}
      />

      {/* Class Filter Chips */}
      {classes.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={styles.filterRow}
        >
          <TouchableOpacity
            onPress={() => {
              triggerLight();
              setClassKeyFilter('');
            }}
            style={[styles.filterPill, !classKeyFilter ? styles.filterPillActive : null]}
          >
            <Text style={[styles.filterText, !classKeyFilter ? styles.filterTextActive : null]}>
              All Assigned Classes
            </Text>
          </TouchableOpacity>
          {classes.map((c) => {
            const key = `${c.className}::${c.section}`;
            const active = classKeyFilter === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => {
                  triggerLight();
                  setClassKeyFilter(key);
                }}
                style={[styles.filterPill, active ? styles.filterPillActive : null]}
              >
                <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                  Class {c.className}-{c.section}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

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

      {/* Assigned Exam Schedules List */}
      <Text style={styles.sectionTitle}>ASSIGNED EXAM SCHEDULES ({subjects.length})</Text>
      {subjects.length === 0 ? (
        <EmptyState
          icon="clipboard-outline"
          title="No Exam Schedules Yet"
          subtitle={
            assignments.length === 0
              ? 'Subject schedules appear once subjects are assigned to you.'
              : 'Tap "Add Subject / Exam Schedule" above to create an assessment and enter marks.'
          }
        />
      ) : (
        <View style={styles.listGap}>
          {subjects.map((sub) => (
            <Card key={sub.id} accentColor={COLORS.navy} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.examLabel}>{sub.examName}</Text>
                  <Text style={styles.subTitle}>
                    {sub.subject} — Class {sub.className}-{sub.section}
                  </Text>
                  <Text style={[styles.subMeta, TYPOGRAPHY.tabular]}>
                    {formatUtcDate(sub.examDate)} • Max Marks: {sub.maxMarks}
                  </Text>
                </View>
                <StatusBadge
                  label={`${sub._count?.results ?? 0} Graded`}
                  tone={(sub._count?.results || 0) > 0 ? 'success' : 'gold'}
                />
              </View>

              <Button
                title="Enter / Edit Marks"
                icon="create-outline"
                iconWeight="duotone"
                variant="gold"
                onPress={() => openBulkMarks(sub)}
                style={{ marginTop: 10 }}
              />
            </Card>
          ))}
        </View>
      )}

      {/* Create Subject / Exam Modal */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setCreateOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setCreateOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Assigned Subject Exam</Text>
                <TouchableOpacity onPress={() => setCreateOpen(false)}>
                  <X size={22} color={COLORS.navy} weight="bold" />
                </TouchableOpacity>
              </View>

              {createError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{createError}</Text>
                </View>
              ) : null}

              <Text style={styles.pickLabel}>1. Select Assigned Class &amp; Section *</Text>
              <View style={styles.chipsWrap}>
                {classes.map((c) => {
                  const key = `${c.className}::${c.section}`;
                  const active = modalClassKey === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => handleModalClassPick(key)}
                      style={[styles.pickChip, active ? styles.pickChipActive : null]}
                    >
                      <Text
                        style={[
                          styles.pickChipText,
                          active ? styles.pickChipTextActive : null,
                        ]}
                      >
                        {c.className}-{c.section}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.pickLabel, { marginTop: 12 }]}>
                2. Select Assigned Subject *
              </Text>
              <View style={[styles.chipsWrap, { marginBottom: 12 }]}>
                {modalAllowedSubjects.map((subj) => {
                  const active = modalSubject === subj;
                  return (
                    <TouchableOpacity
                      key={subj}
                      onPress={() => {
                        triggerLight();
                        setModalSubject(subj);
                      }}
                      style={[styles.pickChip, active ? styles.pickChipActive : null]}
                    >
                      <Text
                        style={[
                          styles.pickChipText,
                          active ? styles.pickChipTextActive : null,
                        ]}
                      >
                        {subj}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Exam Name *"
                value={examName}
                onChangeText={setExamName}
                placeholder="e.g. Unit Test 1 / Mid Term"
              />
              <View style={styles.twoCol}>
                <Input
                  label="Exam Date (YYYY-MM-DD) *"
                  value={examDate}
                  onChangeText={setExamDate}
                  placeholder="2026-12-20"
                  autoCapitalize="none"
                  style={{ flex: 1 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
                <Input
                  label="Max Marks *"
                  value={maxMarks}
                  onChangeText={setMaxMarks}
                  keyboardType="numeric"
                  style={{ width: 110 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
              </View>
              <View style={styles.twoCol}>
                <Input
                  label="Start Time"
                  value={startTime}
                  onChangeText={setStartTime}
                  style={{ flex: 1 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
                <Input
                  label="End Time"
                  value={endTime}
                  onChangeText={setEndTime}
                  style={{ flex: 1 }}
                  inputStyle={TYPOGRAPHY.tabular}
                />
                <Input
                  label="Room"
                  value={roomNumber}
                  onChangeText={setRoomNumber}
                  placeholder="101"
                  style={{ width: 90 }}
                />
              </View>

              <Button
                title={savingSubject ? 'Creating...' : 'Create Exam Schedule'}
                variant="gold"
                loading={savingSubject}
                onPress={handleCreateSubject}
                style={{ marginBottom: 14 }}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Bulk Marks Entry Modal */}
      <Modal
        visible={Boolean(selectedSchedule)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSelectedSchedule(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedSchedule(null)}>
          <Pressable style={styles.modalSheetFull} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {selectedSchedule?.subject} — {selectedSchedule?.examName}
                </Text>
                <Text style={[styles.subMeta, TYPOGRAPHY.tabular]}>
                  Class {selectedSchedule?.className}-{selectedSchedule?.section} • Max:{' '}
                  {selectedSchedule?.maxMarks}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedSchedule(null)}>
                <X size={22} color={COLORS.navy} weight="bold" />
              </TouchableOpacity>
            </View>

            {entriesError ? (
              <View style={[styles.errorBox, { marginBottom: 10 }]}>
                <Text style={styles.errorText}>{entriesError}</Text>
              </View>
            ) : null}

            {entriesLoading ? (
              <LoadingView message="Loading class student roster..." />
            ) : rosterRows.length === 0 ? (
              <EmptyState
                icon="people-outline"
                title="No Students Enrolled"
                subtitle="No active students found in this Class & Section."
              />
            ) : (
              <ScrollView
                style={{ flex: 1 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                overScrollMode="never"
                contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
              >
                {rosterRows.map((stu) => {
                  const grade = computeGrade(stu.marksInput, selectedSchedule?.maxMarks);
                  const num = Number(stu.marksInput);
                  const max = Number(selectedSchedule?.maxMarks || 0);
                  const pct =
                    stu.marksInput !== '' && !Number.isNaN(num) && max > 0 && num <= max && num >= 0
                      ? `${((num / max) * 100).toFixed(1)}%`
                      : '—';

                  return (
                    <View key={stu.id} style={styles.studentRowCard}>
                      <View style={styles.rowBetween}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.studentName}>
                            {stu.firstName} {stu.lastName}
                          </Text>
                          <Text style={[styles.studentRoll, TYPOGRAPHY.tabular]}>
                            Roll: {stu.rollNumber}
                          </Text>
                        </View>
                        <View style={styles.gradePreview}>
                          <Text style={[styles.pctPreview, TYPOGRAPHY.tabularSemi]}>{pct}</Text>
                          {grade ? (
                            <StatusBadge label={grade} tone={gradeTone(grade)} />
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.entryInputsRow}>
                        <TextInput
                          value={stu.marksInput}
                          onChangeText={(val) => updateRow(stu.id, 'marksInput', val)}
                          keyboardType="decimal-pad"
                          placeholder={`0 - ${selectedSchedule?.maxMarks}`}
                          placeholderTextColor={COLORS.textSubtle}
                          style={[styles.marksInputBox, TYPOGRAPHY.tabularSemi]}
                        />
                        <TextInput
                          value={stu.remarksInput}
                          onChangeText={(val) => updateRow(stu.id, 'remarksInput', val)}
                          placeholder="Remarks (optional)"
                          placeholderTextColor={COLORS.textSubtle}
                          style={styles.remarksInputBox}
                        />
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <Button
              title={savingMarks ? 'Saving All Marks...' : 'Save All Marks'}
              icon="checkmark-done-outline"
              iconWeight="duotone"
              variant="navy"
              loading={savingMarks}
              disabled={entriesLoading || rosterRows.length === 0}
              onPress={handleSaveBulkMarks}
              style={{ marginTop: 10 }}
            />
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
    gap: 12,
  },
  assignCard: {
    padding: SPACING.md,
  },
  assignHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  assignTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 13,
    color: COLORS.navy,
  },
  noAssignBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  noAssignText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.warningText,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  assignChip: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  assignChipText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.navy,
  },
  filterRow: {
    gap: 8,
  },
  filterPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 7,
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
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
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
  examLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.goldDark,
    textTransform: 'uppercase',
  },
  subTitle: {
    marginTop: 2,
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  subMeta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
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
  modalSheetFull: {
    height: '88%',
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
  pickLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  pickChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pickChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  pickChipText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  pickChipTextActive: {
    color: COLORS.goldLight,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  studentRowCard: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  studentName: {
    fontFamily: FONTS.headingBold,
    fontSize: 13,
    color: COLORS.navy,
  },
  studentRoll: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  gradePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pctPreview: {
    fontSize: 12,
    color: COLORS.navy,
  },
  entryInputsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  marksInputBox: {
    width: 92,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.navy,
  },
  remarksInputBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.navy,
  },
});
