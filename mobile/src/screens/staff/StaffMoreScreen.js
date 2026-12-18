import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';

const MENU_ITEMS = [
  { route: 'StaffAnnouncements', label: 'Class Announcements', icon: 'megaphone-outline' },
  { route: 'StaffLeaves', label: 'Leave Management', icon: 'calendar-outline' },
  { route: 'StaffDocuments', label: 'My Documents', icon: 'folder-open-outline' },
  { route: 'StaffProfile', label: 'Personal Information', icon: 'person-outline' },
  { route: 'StaffSupport', label: 'Help & Support', icon: 'chatbox-ellipses-outline' },
  { route: 'StaffHolidays', label: 'Holidays', icon: 'sunny-outline' },
  { route: 'StaffChangePassword', label: 'Change Password', icon: 'key-outline' },
  { route: 'StaffCompliance', label: 'Privacy & Account', icon: 'shield-checkmark-outline' },
];

export function StaffMoreScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const fullName = user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Staff';

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card accentColor={COLORS.gold} style={styles.profileCard}>
        <View style={styles.profileRow}>
          {user?.photoUrl ? (
            <Image source={{ uri: user.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.initials}>{getInitials(fullName)}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{fullName}</Text>
            <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
              {user?.staffId || user?.userId || 'STAFF'} •{' '}
              {user?.designation || user?.employeeRole || 'Faculty'}
            </Text>
            {user?.department?.name ? (
              <Text style={styles.dept}>{user.department.name}</Text>
            ) : null}
          </View>
        </View>
      </Card>

      <Card style={styles.menuCard}>
        {MENU_ITEMS.map((item, idx) => (
          <TouchableOpacity
            key={item.route}
            style={[
              styles.menuRow,
              idx < MENU_ITEMS.length - 1 ? styles.menuBorder : null,
            ]}
            onPress={() => navigation.navigate(item.route)}
            activeOpacity={0.75}
          >
            <View style={styles.iconBox}>
              <Ionicons name={item.icon} size={18} color={COLORS.goldDark} />
            </View>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
          </TouchableOpacity>
        ))}
      </Card>

      <Button
        title={loggingOut ? 'Signing Out...' : 'Logout'}
        icon="log-out-outline"
        variant="navy"
        loading={loggingOut}
        onPress={handleLogout}
      />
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
    gap: SPACING.md,
  },
  profileCard: {
    padding: SPACING.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: COLORS.gold,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.goldLight,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  dept: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    gap: 12,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },
});
