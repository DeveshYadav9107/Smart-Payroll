import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ForceUpdateModal } from './src/components/ForceUpdateModal';
import { OfflineBanner } from './src/components/OfflineBanner';
import { AuthProvider } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { COLORS } from './src/theme/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
          <StatusBar style="dark" />
          <OfflineBanner />
          <ForceUpdateModal />
          <RootNavigator />
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
