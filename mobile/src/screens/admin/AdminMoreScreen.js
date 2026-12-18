import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CaretRight } from 'phosphor-react-native';
import { AppIcon } from '../../components/AppIcon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS, SPACING } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { triggerLight } from '../../utils/haptics';

const MENU_ITEMS = [
  { route: 'AdminSupport', label: 'Support Tickets', icon: 'chat' },
  { route: 'AdminTodayAttendance', label: "Today's Staff Attendance", icon: 'users' },
  { route: 'AdminHolidays', label: 'Holidays', icon: 'sun' },
  { route: 'AdminChangePassword', label: 'Change Password', icon: 'key' },
  { route: 'AdminCompliance', label: 'Privacy & Account', icon: 'shield' },
];

export function AdminMoreScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    triggerLight();
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      <Card accentColor={COLORS.navy} style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatarFallback}>
            <Text style={styles.initials}>{getInitials(user?.name || 'Admin')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name || 'Administrator'}</Text>
            <Text style={styles.email}>{user?.email || user?.userId || 'Admin'}</Text>
            <Text style={styles.roleTag}>SCHOOL ADMINISTRATION</Text>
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
            onPress={() => {
              triggerLight();
              navigation.navigate(item.route);
            }}
            activeOpacity={0.75}
          >
            <View style={styles.iconBox}>
              <AppIcon name={item.icon} size={18} color={COLORS.goldDark} weight="duotone" />
            </View>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <CaretRight size={16} color="#CBD5E1" weight="bold" />
          </TouchableOpacity>
        ))}
      </Card>

      <Button
        title={loggingOut ? 'Signing Out...' : 'Logout'}
        icon="log-out-outline"
        iconWeight="duotone"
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
    fontFamily: FONTS.headingExtra,
    fontSize: 17,
    color: COLORS.goldLight,
  },
  name: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  email: {
    marginTop: 2,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  roleTag: {
    marginTop: 3,
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    color: COLORS.goldDark,
    letterSpacing: 0.5,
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
    borderBottomColor: COLORS.borderHairline,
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
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.navy,
  },
});
