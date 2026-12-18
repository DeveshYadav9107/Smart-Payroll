import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Bell, List, Newspaper, SquaresFour } from 'phosphor-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { studentApi } from '../api/studentApi';
import { StudentDrawerModal } from '../components/StudentDrawerModal';
import { AccountComplianceScreen } from '../screens/common/AccountComplianceScreen';
import { ChangePasswordScreen } from '../screens/common/ChangePasswordScreen';
import { HolidaysScreen } from '../screens/common/HolidaysScreen';
import { StudentAnnouncementsScreen } from '../screens/student/StudentAnnouncementsScreen';
import { StudentAttendanceScreen } from '../screens/student/StudentAttendanceScreen';
import { StudentDashboardScreen } from '../screens/student/StudentDashboardScreen';
import { StudentDirectoryScreen } from '../screens/student/StudentDirectoryScreen';
import { StudentExamsScreen } from '../screens/student/StudentExamsScreen';
import { StudentFeesScreen } from '../screens/student/StudentFeesScreen';
import { StudentFeeStatementsScreen } from '../screens/student/StudentFeeStatementsScreen';
import { StudentHappeningsScreen } from '../screens/student/StudentHappeningsScreen';
import { StudentLeavesScreen } from '../screens/student/StudentLeavesScreen';
import { StudentMarksScreen } from '../screens/student/StudentMarksScreen';
import { StudentProfileScreen } from '../screens/student/StudentProfileScreen';
import { StudentResultsScreen } from '../screens/student/StudentResultsScreen';
import { StudentScholarshipsScreen } from '../screens/student/StudentScholarshipsScreen';
import { StudentSupportScreen } from '../screens/student/StudentSupportScreen';
import { StudentTimetableScreen } from '../screens/student/StudentTimetableScreen';
import { StudentTransportScreen } from '../screens/student/StudentTransportScreen';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { triggerLight } from '../utils/haptics';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function StudentTopBar({ title, badgeCount, onOpenDrawer, onOpenNotifications }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 10) }]}>
      <TouchableOpacity
        onPress={() => {
          triggerLight();
          onOpenDrawer();
        }}
        style={styles.topIconBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <List size={22} color={COLORS.navy} weight="bold" />
      </TouchableOpacity>

      <Text style={styles.topTitle}>{title}</Text>

      <TouchableOpacity
        onPress={() => {
          triggerLight();
          onOpenNotifications();
        }}
        style={styles.topIconBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Bell size={21} color={COLORS.navy} weight="duotone" />
        {badgeCount > 0 ? (
          <View style={styles.bellBadge}>
            <Text style={[styles.bellBadgeText, TYPOGRAPHY.tabularSemi]}>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </View>
  );
}

function StudentTabsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [announcementsCount, setAnnouncementsCount] = useState(0);
  const [activeTab, setActiveTab] = useState('DashboardTab');

  useEffect(() => {
    studentApi
      .getDashboard()
      .then((res) => {
        if (res?.data) {
          setAnnouncementsCount(Number(res.data.announcementsCount || 0));
        }
      })
      .catch(() => {});
  }, []);

  const handleDrawerNavigate = useCallback(
    (item) => {
      if (item.isTab) {
        setActiveTab(item.key);
        navigation.navigate('StudentTabs', { screen: item.key });
      } else {
        navigation.navigate(item.key);
      }
    },
    [navigation]
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <Tab.Navigator
        screenListeners={{
          tabPress: () => triggerLight(),
        }}
        screenOptions={({ route }) => ({
          header: () => (
            <StudentTopBar
              title={route.name === 'HappeningsTab' ? 'Happenings' : 'Dashboard'}
              badgeCount={announcementsCount}
              onOpenDrawer={() => {
                setActiveTab(route.name);
                setDrawerOpen(true);
              }}
              onOpenNotifications={() => navigation.navigate('StudentAnnouncements')}
            />
          ),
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
            const IconComp = route.name === 'HappeningsTab' ? Newspaper : SquaresFour;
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
        <Tab.Screen name="DashboardTab" options={{ title: 'Dashboard' }}>
          {(tabProps) => (
            <StudentDashboardScreen
              {...tabProps}
              navigation={navigation}
              onBadgeUpdate={setAnnouncementsCount}
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="HappeningsTab"
          component={StudentHappeningsScreen}
          options={{ title: 'Happenings' }}
        />
      </Tab.Navigator>

      <StudentDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={handleDrawerNavigate}
        activeRouteName={activeTab}
      />
    </View>
  );
}

export function StudentNavigator() {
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
        name="StudentTabs"
        component={StudentTabsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ChangePassword"
        component={ChangePasswordScreen}
        options={{ title: 'Change Password' }}
      />
      <Stack.Screen
        name="StudentAnnouncements"
        component={StudentAnnouncementsScreen}
        options={{ title: 'Announce & Notices' }}
      />
      <Stack.Screen
        name="StudentMarks"
        component={StudentMarksScreen}
        options={{ title: 'My Marks' }}
      />
      <Stack.Screen
        name="StudentAttendance"
        component={StudentAttendanceScreen}
        options={{ title: 'My Attendance' }}
      />
      <Stack.Screen
        name="StudentResults"
        component={StudentResultsScreen}
        options={{ title: 'Academic Results' }}
      />
      <Stack.Screen
        name="StudentExams"
        component={StudentExamsScreen}
        options={{ title: 'Exams (Datesheet)' }}
      />
      <Stack.Screen
        name="StudentFees"
        component={StudentFeesScreen}
        options={{ title: 'Fee Details & Pay' }}
      />
      <Stack.Screen
        name="StudentFeeStatements"
        component={StudentFeeStatementsScreen}
        options={{ title: 'Fee Statements' }}
      />
      <Stack.Screen
        name="StudentTransport"
        component={StudentTransportScreen}
        options={{ title: 'Facilities & Transport' }}
      />
      <Stack.Screen
        name="StudentScholarships"
        component={StudentScholarshipsScreen}
        options={{ title: 'Scholarships' }}
      />
      <Stack.Screen
        name="StudentDirectory"
        component={StudentDirectoryScreen}
        options={{ title: 'Authorities & Teachers' }}
      />
      <Stack.Screen
        name="StudentTimetable"
        component={StudentTimetableScreen}
        options={{ title: 'Class Time Table' }}
      />
      <Stack.Screen
        name="StudentLeaves"
        component={StudentLeavesScreen}
        options={{ title: 'Leave Application' }}
      />
      <Stack.Screen
        name="StudentSupport"
        component={StudentSupportScreen}
        options={{ title: 'Help & Support' }}
      />
      <Stack.Screen
        name="StudentProfile"
        component={StudentProfileScreen}
        options={{ title: 'My Profile' }}
      />
      <Stack.Screen
        name="Holidays"
        component={HolidaysScreen}
        options={{ title: 'Holiday Calendar' }}
      />
      <Stack.Screen
        name="AccountCompliance"
        component={AccountComplianceScreen}
        options={{ title: 'Privacy & Account' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  topBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 12,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  topTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 17,
    letterSpacing: -0.3,
    color: COLORS.navy,
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.gold,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9,
    color: COLORS.navy,
  },
});
