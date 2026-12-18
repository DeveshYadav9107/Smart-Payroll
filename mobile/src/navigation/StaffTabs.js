import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountComplianceScreen } from '../screens/common/AccountComplianceScreen';
import { ChangePasswordScreen } from '../screens/common/ChangePasswordScreen';
import { HolidaysScreen } from '../screens/common/HolidaysScreen';
import { StaffAnnouncementsScreen } from '../screens/staff/StaffAnnouncementsScreen';
import { StaffAttendanceScreen } from '../screens/staff/StaffAttendanceScreen';
import { StaffDashboardScreen } from '../screens/staff/StaffDashboardScreen';
import { StaffDocumentsScreen } from '../screens/staff/StaffDocumentsScreen';
import { StaffLeavesScreen } from '../screens/staff/StaffLeavesScreen';
import { StaffMarksScreen } from '../screens/staff/StaffMarksScreen';
import { StaffMoreScreen } from '../screens/staff/StaffMoreScreen';
import { StaffPayrollScreen } from '../screens/staff/StaffPayrollScreen';
import { StaffProfileScreen } from '../screens/staff/StaffProfileScreen';
import { StaffSupportScreen } from '../screens/staff/StaffSupportScreen';
import { COLORS } from '../theme/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function StaffBottomTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 58 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const iconMap = {
            StaffHomeTab: focused ? 'home' : 'home-outline',
            StaffAttendanceTab: focused ? 'calendar' : 'calendar-outline',
            StaffMarksTab: focused ? 'clipboard' : 'clipboard-outline',
            StaffPayrollTab: focused ? 'wallet' : 'wallet-outline',
            StaffMoreTab: focused ? 'menu' : 'menu-outline',
          };
          return (
            <Ionicons
              name={iconMap[route.name] || 'ellipse-outline'}
              size={size || 20}
              color={focused ? COLORS.goldDark : color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="StaffHomeTab"
        component={StaffDashboardScreen}
        options={{ title: 'Home', headerTitle: 'RMS Staff Portal' }}
      />
      <Tab.Screen
        name="StaffAttendanceTab"
        component={StaffAttendanceScreen}
        options={{ title: 'Attendance', headerTitle: 'Attendance & Corrections' }}
      />
      <Tab.Screen
        name="StaffMarksTab"
        component={StaffMarksScreen}
        options={{ title: 'Marks', headerTitle: 'Student Marks Entry' }}
      />
      <Tab.Screen
        name="StaffPayrollTab"
        component={StaffPayrollScreen}
        options={{ title: 'Payroll', headerTitle: 'Salary & Payslips' }}
      />
      <Tab.Screen
        name="StaffMoreTab"
        component={StaffMoreScreen}
        options={{ title: 'More', headerTitle: 'Staff Menu' }}
      />
    </Tab.Navigator>
  );
}

export function StaffTabs() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        headerBackTitleVisible: false,
      }}
    >
      <Stack.Screen
        name="StaffBottomTabs"
        component={StaffBottomTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StaffAnnouncements"
        component={StaffAnnouncementsScreen}
        options={{ title: 'Class Announcements' }}
      />
      <Stack.Screen
        name="StaffLeaves"
        component={StaffLeavesScreen}
        options={{ title: 'Leave Management' }}
      />
      <Stack.Screen
        name="StaffDocuments"
        component={StaffDocumentsScreen}
        options={{ title: 'My Documents' }}
      />
      <Stack.Screen
        name="StaffProfile"
        component={StaffProfileScreen}
        options={{ title: 'Personal Information' }}
      />
      <Stack.Screen
        name="StaffSupport"
        component={StaffSupportScreen}
        options={{ title: 'Help & Support' }}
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
      <Stack.Screen
        name="StaffCompliance"
        component={AccountComplianceScreen}
        options={{ title: 'Privacy & Account' }}
      />
    </Stack.Navigator>
  );
}
