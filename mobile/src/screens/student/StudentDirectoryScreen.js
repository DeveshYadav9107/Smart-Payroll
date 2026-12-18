import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Buildings, Envelope, Phone } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

export function StudentDirectoryScreen({ navigation }) {
  const [data, setData] = useState({
    authorities: [],
    myTeachers: [],
    className: '',
    section: '',
  });
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDirectory = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getDirectory();
      setData(
        res.data || { authorities: [], myTeachers: [], className: '', section: '' }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch directory.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory(false);
  }, [loadDirectory]);

  const cards = useMemo(() => {
    const authCards = (data.authorities || []).map((a) => ({
      key: `auth-${a.id}`,
      group: 'AUTHORITIES',
      name: a.name,
      roleBanner: a.roleBadge || 'AUTHORITY',
      designation: a.designation,
      detailLine: a.department || a.officeHours || 'School Administration',
      email: a.email,
      phone: a.phone,
      officeHours: a.officeHours,
      photoUrl: a.photoUrl,
    }));

    const teacherCards = (data.myTeachers || []).map((t) => ({
      key: `teacher-${t.employeeId}`,
      group: 'TEACHERS',
      name: t.name,
      roleBanner: `${(t.subjects || [])[0] || 'SUBJECT'} TEACHER`,
      designation: t.designation || 'Faculty',
      detailLine: `Teaches: ${(t.subjects || []).join(', ')} (${data.className}-${data.section})`,
      email: t.email,
      phone: t.phone,
      officeHours: t.departmentName,
      photoUrl: t.photoUrl,
    }));

    if (filter === 'AUTHORITIES') return authCards;
    if (filter === 'TEACHERS') return teacherCards;
    return [...authCards, ...teacherCards];
  }, [data, filter]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading authorities & faculty directory..." />;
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
          onRefresh={() => loadDirectory(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Segmented Switcher */}
      <View style={styles.tabRow}>
        {[
          { key: 'ALL', label: 'All' },
          { key: 'AUTHORITIES', label: 'Authorities' },
          { key: 'TEACHERS', label: 'My Teachers' },
        ].map((tab) => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                triggerLight();
                setFilter(tab.key);
              }}
              style={[styles.tabBtn, active ? styles.tabBtnActive : null]}
            >
              <Text style={[styles.tabText, active ? styles.tabTextActive : null]}>
                {tab.label}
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

      {cards.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Directory Contacts Found"
          subtitle="School Authorities and teachers assigned to your class/section will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {cards.map((card) => (
            <Card key={card.key} style={styles.card}>
              <View style={styles.topSection}>
                {card.photoUrl ? (
                  <Image source={{ uri: card.photoUrl }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.initials}>{getInitials(card.name)}</Text>
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <View style={styles.roleStrip}>
                    <Text style={styles.roleText}>{card.roleBanner}</Text>
                  </View>
                  <Text style={styles.name}>{card.name}</Text>
                  <Text style={styles.designation}>{card.designation}</Text>
                  {card.detailLine ? (
                    <Text style={styles.detail}>{card.detailLine}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.contactBlock}>
                {card.email ? (
                  <TouchableOpacity
                    style={styles.contactItem}
                    onPress={() => Linking.openURL(`mailto:${card.email}`).catch(() => {})}
                  >
                    <Envelope size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={styles.contactText}>{card.email}</Text>
                  </TouchableOpacity>
                ) : null}
                {card.phone ? (
                  <TouchableOpacity
                    style={styles.contactItem}
                    onPress={() => Linking.openURL(`tel:${card.phone}`).catch(() => {})}
                  >
                    <Phone size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={[styles.contactText, TYPOGRAPHY.tabular]}>{card.phone}</Text>
                  </TouchableOpacity>
                ) : null}
                {card.officeHours ? (
                  <View style={styles.contactItem}>
                    <Buildings size={14} color={COLORS.goldDark} weight="duotone" />
                    <Text style={styles.contactMuted}>{card.officeHours}</Text>
                  </View>
                ) : null}
              </View>

              <Button
                title="Contact / Raise Query"
                icon="chatbox-ellipses-outline"
                iconWeight="duotone"
                variant="navy"
                onPress={() =>
                  navigation.navigate('StudentSupport', {
                    prefillSubject: `Query for ${card.name} (${card.roleBanner})`,
                    prefillCategory: card.group === 'TEACHERS' ? 'ACADEMICS' : 'OTHER',
                    openModal: true,
                  })
                }
                style={{ marginTop: 12 }}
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
    gap: 12,
  },
  card: {
    padding: SPACING.lg,
  },
  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.surfaceMuted,
  },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.headingExtra,
    fontSize: 20,
    color: COLORS.goldLight,
  },
  roleStrip: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 4,
  },
  roleText: {
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    color: COLORS.goldDark,
    textTransform: 'uppercase',
  },
  name: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  designation: {
    marginTop: 1,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  detail: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  contactBlock: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    gap: 6,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.navy,
  },
  contactMuted: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
