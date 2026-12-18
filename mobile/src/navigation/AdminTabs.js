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
import { COLORS, SPACING } from '../theme/theme';

const Stack = createNativeStackNavigator();

function AdminPlaceholderHome({ navigation }) {
  const { user, logout } = useAuth();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card accentColor={COLORS.navy}>
        <View style={styles.topRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="shield-outline" size={26} color={COLORS.goldLight} />
          </View>
          <View style={{ flex: 1 }}>
            <StatusBadge label="ADMIN PORTAL" tone="navy" />
            <Text style={styles.name}>{user?.name || 'Administrator'}</Text>
            <Text style={styles.meta}>{user?.email || user?.userId || 'Admin'}</Text>
          </View>
        </View>

        <Text style={styles.desc}>
          You are securely signed in as School Administrator. Mobile Admin approvals,
          payroll controls, and verification tools will arrive in Phase 5B.
        </Text>

        <View style={styles.actions}>
          <Button
            title="Holidays"
            icon="sunny-outline"
            variant="outline"
            onPress={() => navigation.navigate('AdminHolidays')}
          />
          <Button
            title="Change Password"
            icon="key-outline"
            variant="outline"
            onPress={() => navigation.navigate('AdminChangePassword')}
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

export function AdminTabs() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
      }}
    >
      <Stack.Screen
        name="AdminPlaceholderHome"
        component={AdminPlaceholderHome}
        options={{ title: 'RMS Admin Portal' }}
      />
      <Stack.Screen
        name="AdminHolidays"
        component={HolidaysScreen}
        options={{ title: 'Holiday Calendar' }}
      />
      <Stack.Screen
        name="AdminChangePassword"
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
    backgroundColor: COLORS.navy,
    borderWidth: 2,
    borderColor: COLORS.gold,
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
