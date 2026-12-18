import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { ChangePasswordScreen } from '../screens/common/ChangePasswordScreen';
import { HolidaysScreen } from '../screens/common/HolidaysScreen';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme/theme';

const Stack = createNativeStackNavigator();

function StaffPlaceholderHome({ navigation }) {
  const { user, logout } = useAuth();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card accentColor={COLORS.gold}>
        <View style={styles.topRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="briefcase-outline" size={26} color={COLORS.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <StatusBadge label="STAFF PORTAL" tone="gold" />
            <Text style={styles.name}>{user?.name || 'Staff Member'}</Text>
            <Text style={[styles.meta, TYPOGRAPHY.tabular]}>
              ID: {user?.staffId || user?.userId || 'N/A'}
            </Text>
          </View>
        </View>

        <Text style={styles.desc}>
          You are securely signed in as Staff. Full mobile GPS attendance, payslips, leave
          management, and marks entry modules are scheduled for Phase 5B.
        </Text>

        <View style={styles.actions}>
          <Button
            title="Holidays"
            icon="sunny-outline"
            variant="outline"
            onPress={() => navigation.navigate('StaffHolidays')}
          />
          <Button
            title="Change Password"
            icon="key-outline"
            variant="outline"
            onPress={() => navigation.navigate('StaffChangePassword')}
          />
          <Button
            title="Sign Out"
            icon="log-out-outline"
            variant="navy"
            onPress={logout}
          />
        </View>
      </Card>
    </ScrollView>
  );
}

export function StaffTabs() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
      }}
    >
      <Stack.Screen
        name="StaffPlaceholderHome"
        component={StaffPlaceholderHome}
        options={{ title: 'RMS Staff Portal' }}
      />
      <Stack.Screen
        name="StaffHolidays"
        component={HolidaysScreen}
        options={{ title: 'Holiday Calendar' }}
      />
      <Stack.Screen
        name="StaffChangePassword"
        component={ChangePasswordScreen}
        options={{ title: 'Change Password' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  content: {
    padding: SPACING.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 4,
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },
  meta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  desc: {
    marginTop: SPACING.lg,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  actions: {
    marginTop: SPACING.lg,
    gap: 10,
  },
});
