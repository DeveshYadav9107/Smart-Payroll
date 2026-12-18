import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ChartBar,
  CheckCircle,
  List,
  Megaphone,
} from 'phosphor-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdminApprovalsScreen } from '../screens/admin/AdminApprovalsScreen';
import { AdminFeedScreen } from '../screens/admin/AdminFeedScreen';
import { AdminMoreScreen } from '../screens/admin/AdminMoreScreen';
import { AdminOverviewScreen } from '../screens/admin/AdminOverviewScreen';
import { AdminSupportScreen } from '../screens/admin/AdminSupportScreen';
import { AdminTodayAttendanceScreen } from '../screens/admin/AdminTodayAttendanceScreen';
import { AccountComplianceScreen } from '../screens/common/AccountComplianceScreen';
import { ChangePasswordScreen } from '../screens/common/ChangePasswordScreen';
import { HolidaysScreen } from '../screens/common/HolidaysScreen';
import { COLORS, FONTS } from '../theme/theme';
import { triggerLight } from '../utils/haptics';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminBottomTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenListeners={{
        tabPress: () => triggerLight(),
      }}
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontFamily: FONTS.headingBold, fontSize: 16 },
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
          fontFamily: FONTS.bodySemi,
          fontSize: 11,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const iconMap = {
            AdminOverviewTab: ChartBar,
            AdminApprovalsTab: CheckCircle,
            AdminFeedTab: Megaphone,
            AdminMoreTab: List,
          };
          const IconComp = iconMap[route.name] || ChartBar;
          return (
            <IconComp
              size={size || 21}
              color={focused ? COLORS.goldDark : color}
              weight={focused ? 'duotone' : 'regular'}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="AdminOverviewTab"
        component={AdminOverviewScreen}
        options={{ title: 'Overview', headerTitle: 'RMS Admin Overview' }}
      />
      <Tab.Screen
        name="AdminApprovalsTab"
        component={AdminApprovalsScreen}
        options={{ title: 'Approvals', headerTitle: 'Admin Approvals' }}
      />
      <Tab.Screen
        name="AdminFeedTab"
        component={AdminFeedScreen}
        options={{ title: 'Feed', headerTitle: 'Broadcasts & Happenings' }}
      />
      <Tab.Screen
        name="AdminMoreTab"
        component={AdminMoreScreen}
        options={{ title: 'More', headerTitle: 'Admin Menu' }}
      />
    </Tab.Navigator>
  );
}

export function AdminTabs() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontFamily: FONTS.headingBold, fontSize: 16 },
        headerBackTitleVisible: false,
      }}
    >
      <Stack.Screen
        name="AdminBottomTabs"
        component={AdminBottomTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AdminSupport"
        component={AdminSupportScreen}
        options={{ title: 'Support Tickets' }}
      />
      <Stack.Screen
        name="AdminTodayAttendance"
        component={AdminTodayAttendanceScreen}
        options={{ title: "Today's Staff Attendance" }}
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
      <Stack.Screen
        name="AdminCompliance"
        component={AccountComplianceScreen}
        options={{ title: 'Privacy & Account' }}
      />
    </Stack.Navigator>
  );
}
