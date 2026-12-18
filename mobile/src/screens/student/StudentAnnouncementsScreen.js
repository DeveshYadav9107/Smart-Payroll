import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, PushPin } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

const CATEGORIES = ['ALL', 'GENERAL', 'EXAM', 'MARKS', 'SCHOLARSHIP', 'FEE', 'EVENT'];

function categoryTone(cat) {
  if (cat === 'EXAM' || cat === 'FEE') return 'danger';
  if (cat === 'MARKS' || cat === 'SCHOLARSHIP') return 'gold';
  if (cat === 'EVENT') return 'navy';
  return 'neutral';
}

export function StudentAnnouncementsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.listNotifications();
      setNotifications(res.data?.notifications || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load announcements.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(false);
  }, [loadNotifications]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'ALL') return notifications;
    return notifications.filter((n) => (n.category || 'GENERAL') === categoryFilter);
  }, [notifications, categoryFilter]);

  if (loading && !refreshing) {
    return <LoadingView message="Loading announcements..." />;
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
          onRefresh={() => loadNotifications(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                triggerLight();
                setCategoryFilter(cat);
              }}
              style={[styles.filterPill, active ? styles.filterPillActive : null]}
            >
              <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                {cat === 'ALL' ? 'All Notices' : cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon="megaphone-outline"
          title="No Announcements Found"
          subtitle="School broadcasts and teacher notices will appear here."
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((n) => {
            const poster =
              n.postedByRole === 'STAFF'
                ? `${n.postedByName || 'Teacher'}${n.targetSubject ? ` (${n.targetSubject})` : ''}`
                : n.createdByAdmin?.name || 'School Administration';

            return (
              <Card key={n.id} accentColor={COLORS.gold} style={styles.card}>
                <View style={styles.titleRow}>
                  <View style={styles.bellCircle}>
                    <Bell size={16} color={COLORS.goldDark} weight="duotone" />
                  </View>
                  <Text style={styles.title}>{n.title}</Text>
                  {n.isPinned ? (
                    <View style={styles.pinBadge}>
                      <PushPin size={11} color={COLORS.goldLight} weight="fill" />
                      <Text style={styles.pinText}>PINNED</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.badgeWrap}>
                  <StatusBadge label={n.category || 'GENERAL'} tone={categoryTone(n.category)} />
                  <StatusBadge
                    label={
                      n.isGlobal
                        ? 'School-Wide'
                        : n.targetClass
                          ? `Class ${n.targetClass}`
                          : 'Students'
                    }
                    tone={n.isGlobal ? 'success' : 'neutral'}
                  />
                  {n.targetSubject ? <StatusBadge label={n.targetSubject} tone="gold" /> : null}
                </View>

                <Text style={styles.message}>{n.message}</Text>

                <View style={styles.metaFooter}>
                  <Text style={styles.posterText}>Posted by: {poster}</Text>
                  <Text style={[styles.dateText, TYPOGRAPHY.tabular]}>
                    {formatUtcDate(n.createdAt)}
                  </Text>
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
  filterRow: {
    gap: 8,
    paddingBottom: SPACING.md,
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
    marginBottom: SPACING.md,
  },
  errorText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  list: {
    gap: 12,
  },
  card: {
    padding: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pinText: {
    fontFamily: FONTS.headingBold,
    fontSize: 9,
    color: COLORS.goldLight,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  message: {
    marginTop: 10,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  metaFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  posterText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
