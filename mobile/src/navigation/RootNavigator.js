import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { LoadingView } from '../components/LoadingView';
import { useAuth } from '../context/AuthContext';
import { UnifiedLoginScreen } from '../screens/auth/UnifiedLoginScreen';
import { AdminTabs } from './AdminTabs';
import { StaffTabs } from './StaffTabs';
import { StudentNavigator } from './StudentNavigator';

export function RootNavigator() {
  const { loading, isAuthenticated, role } = useAuth();

  if (loading) {
    return <LoadingView message="Restoring RMS ERP session..." />;
  }

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <UnifiedLoginScreen />
      ) : role === 'STUDENT' ? (
        <StudentNavigator />
      ) : role === 'STAFF' ? (
        <StaffTabs />
      ) : role === 'ADMIN' ? (
        <AdminTabs />
      ) : (
        <UnifiedLoginScreen />
      )}
    </NavigationContainer>
  );
}
