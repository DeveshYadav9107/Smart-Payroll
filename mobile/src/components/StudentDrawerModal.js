import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { getInitials } from '../utils/formatters';

const MENU_ITEMS = [
  { key: 'DashboardTab', label: 'Dashboard', icon: 'grid-outline', isTab: true },
  { key: 'HappeningsTab', label: 'Happenings', icon: 'newspaper-outline', isTab: true },
  { key: 'ChangePassword', label: 'Change Password', icon: 'key-outline' },
  { key: 'StudentAnnouncements', label: 'Announce', icon: 'megaphone-outline' },
  { key: 'StudentMarks', label: 'View Marks', icon: 'clipboard-outline' },
  { key: 'StudentAttendance', label: 'Attendance', icon: 'calendar-outline' },
  { key: 'StudentResults', label: 'Results', icon: 'school-outline' },
  { key: 'StudentExams', label: 'Exams (Datesheet)', icon: 'book-outline' },
  { key: 'StudentFees', label: 'Fee Details & Pay', icon: 'card-outline' },
  { key: 'StudentFeeStatements', label: 'Fee Statement', icon: 'document-text-outline' },
  { key: 'StudentTransport', label: 'Facilities & Transport', icon: 'bus-outline' },
  { key: 'StudentScholarships', label: 'Scholarships', icon: 'trophy-outline' },
  { key: 'StudentDirectory', label: 'Authorities & Teachers', icon: 'people-outline' },
  { key: 'StudentTimetable', label: 'Time Table', icon: 'time-outline' },
  { key: 'StudentLeaves', label: 'Leave Application', icon: 'document-attach-outline' },
  { key: 'StudentSupport', label: 'Help & Support', icon: 'chatbox-ellipses-outline' },
  { key: 'StudentProfile', label: 'My Profile', icon: 'person-outline' },
  { key: 'Holidays', label: 'Holidays', icon: 'sunny-outline' },
  { key: 'AccountCompliance', label: 'Privacy & Account', icon: 'shield-checkmark-outline' },
];

export function StudentDrawerModal({ visible, onClose, onNavigate, activeRouteName }) {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const slideAnim = useRef(new Animated.Value(-330)).current;

  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-330);
    }
  }, [visible, slideAnim]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MENU_ITEMS;
    return MENU_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleSelectItem = (item) => {
    onClose();
    onNavigate(item);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onClose();
    } finally {
      setLoggingOut(false);
    }
  };

  const fullName = user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Student';
  const rollLabel = user?.rollNumber || user?.studentCode || user?.userId || 'N/A';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlayRow}>
        <Animated.View
          style={[
            styles.drawerPanel,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          {/* Gold Top Banner */}
          <LinearGradient
            colors={[COLORS.goldBright, COLORS.goldSoft]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.headerBanner, { paddingTop: Math.max(insets.top, 16) + 8 }]}
          >
            <View style={styles.headerTopRow}>
              {user?.photoUrl ? (
                <Image source={{ uri: user.photoUrl }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitials}>{getInitials(fullName)}</Text>
                </View>
              )}
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={COLORS.navy} />
              </TouchableOpacity>
            </View>

            <Text style={styles.studentName} numberOfLines={1}>
              {fullName}
            </Text>
            <Text style={[styles.studentMeta, TYPOGRAPHY.tabular]} numberOfLines={1}>
              Roll: {rollLabel}
              {user?.studentCode && user.studentCode !== rollLabel ? ` • ${user.studentCode}` : ''}
            </Text>
            <View style={styles.classPill}>
              <Text style={styles.classPillText}>
                Class {user?.className || '-'} — Section {user?.section || '-'}
              </Text>
            </View>
          </LinearGradient>

          {/* Search Box */}
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color={COLORS.goldDark} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search student menu..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
              {searchQuery.length > 0 ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* Menu Items */}
          <ScrollView
            style={styles.menuScroll}
            contentContainerStyle={styles.menuContent}
            showsVerticalScrollIndicator={false}
          >
            {filteredItems.length === 0 ? (
              <Text style={styles.emptySearchText}>No matching menu items</Text>
            ) : (
              filteredItems.map((item) => {
                const isActive = activeRouteName === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.menuRow, isActive ? styles.menuRowActive : null]}
                    onPress={() => handleSelectItem(item)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.menuIconWrap, isActive ? styles.menuIconActive : null]}>
                      <Ionicons
                        name={item.icon}
                        size={17}
                        color={isActive ? COLORS.navy : COLORS.goldDark}
                      />
                    </View>
                    <Text
                      style={[styles.menuLabel, isActive ? styles.menuLabelActive : null]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color="#CBD5E1" />
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {/* Pinned Logout Button */}
          <View
            style={[
              styles.footerWrap,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              disabled={loggingOut}
              activeOpacity={0.85}
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.goldLight} />
              <Text style={styles.logoutText}>
                {loggingOut ? 'SIGNING OUT...' : 'LOGOUT'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Pressable style={styles.backdropTap} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRow: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(8, 26, 51, 0.56)',
  },
  drawerPanel: {
    width: '82%',
    maxWidth: 325,
    height: '100%',
    backgroundColor: COLORS.surface,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  backdropTap: {
    flex: 1,
  },
  headerBanner: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.goldBorder,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: COLORS.navy,
    backgroundColor: COLORS.white,
  },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.goldLight,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },
  studentMeta: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navyLight,
  },
  classPill: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  classPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldLight,
  },
  searchWrap: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.canvas,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: COLORS.navy,
    paddingVertical: 4,
  },
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    padding: SPACING.sm,
    paddingBottom: 16,
  },
  emptySearchText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 12,
    paddingVertical: 20,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    marginBottom: 2,
    gap: 10,
  },
  menuRowActive: {
    backgroundColor: COLORS.cream,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.gold,
  },
  menuIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconActive: {
    backgroundColor: COLORS.goldSoft,
  },
  menuLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  menuLabelActive: {
    color: COLORS.navy,
    fontWeight: '700',
  },
  footerWrap: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  logoutBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: COLORS.white,
  },
});
