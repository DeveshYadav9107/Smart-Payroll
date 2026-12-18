import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { CalendarBlank, PlayCircle } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

const CATEGORIES = ['ALL', 'ACHIEVEMENT', 'EVENT', 'SPORTS', 'ACADEMIC', 'NEWS'];

function categoryTone(cat) {
  if (cat === 'ACHIEVEMENT') return 'gold';
  if (cat === 'SPORTS') return 'success';
  if (cat === 'EVENT') return 'navy';
  return 'neutral';
}

export function StudentHappeningsScreen() {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHappenings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.listHappenings();
      setItems(res.data?.happenings || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load campus happenings.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHappenings(false);
  }, [loadHappenings]);

  const filtered = useMemo(() => {
    if (category === 'ALL') return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  const openExternal = async (url) => {
    if (!url) return;
    await WebBrowser.openBrowserAsync(url).catch(() => {});
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading campus happenings..." />;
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
          onRefresh={() => loadHappenings(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {/* Category Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                triggerLight();
                setCategory(cat);
              }}
              style={[styles.filterPill, active ? styles.filterPillActive : null]}
            >
              <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                {cat === 'ALL' ? 'All Updates' : cat}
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
          icon="newspaper-outline"
          title="No Campus Happenings Yet"
          subtitle="Achievements, annual events, and campus news published by Administration will appear here."
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((item) => {
            const mediaOpenUrl =
              item.externalMediaUrl || (item.mediaType === 'VIDEO' ? item.mediaUrl : null);

            return (
              <Card key={item.id} style={styles.card}>
                {item.mediaType === 'IMAGE' && item.mediaUrl ? (
                  <Image
                    source={{ uri: item.mediaUrl }}
                    style={styles.coverImage}
                    resizeMode="cover"
                  />
                ) : item.mediaType === 'VIDEO' ? (
                  <View style={styles.videoPlaceholder}>
                    <PlayCircle size={40} color={COLORS.goldLight} weight="duotone" />
                    <Text style={styles.videoHint}>Campus Video Highlight</Text>
                  </View>
                ) : null}

                <View style={styles.body}>
                  <View style={styles.metaRow}>
                    <StatusBadge label={item.category || 'NEWS'} tone={categoryTone(item.category)} />
                    <View style={styles.dateRow}>
                      <CalendarBlank size={12} color={COLORS.textMuted} weight="regular" />
                      <Text style={[styles.dateText, TYPOGRAPHY.tabular]}>
                        {formatUtcDate(item.eventDate)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.description}>{item.description}</Text>

                  {mediaOpenUrl ? (
                    <Button
                      title="Watch Video / Open Media"
                      icon="open-outline"
                      variant="outline"
                      onPress={() => openExternal(mediaOpenUrl)}
                      style={{ marginTop: 10 }}
                    />
                  ) : null}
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
    gap: 14,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: 190,
    backgroundColor: COLORS.surfaceMuted,
  },
  videoPlaceholder: {
    width: '100%',
    height: 150,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  videoHint: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.goldLight,
  },
  body: {
    padding: SPACING.lg,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  title: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  description: {
    marginTop: 6,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
});
