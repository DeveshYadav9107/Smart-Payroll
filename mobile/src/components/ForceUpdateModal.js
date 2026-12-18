import React, { useEffect, useState } from 'react';
import { Linking, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { ArrowRight, CloudArrowDown, Wrench } from 'phosphor-react-native';
import { isApiConfigured } from '../api/apiClient';
import { authApi } from '../api/authApi';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../theme/theme';
import { triggerLight } from '../utils/haptics';

function compareSemver(current = '1.0.0', minimum = '1.0.0') {
  const a = String(current)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const b = String(minimum)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < 3; i += 1) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff < 0) return -1;
    if (diff > 0) return 1;
  }
  return 0;
}

export function ForceUpdateModal() {
  const [gateState, setGateState] = useState(null);

  useEffect(() => {
    let active = true;

    async function checkConfig() {
      if (!isApiConfigured()) return;
      try {
        const res = await authApi.getAppConfig();
        const cfg = res?.data;
        if (!active || !cfg) return;

        if (cfg.maintenanceMode) {
          setGateState({ mode: 'maintenance', latestVersion: cfg.latestAndroidVersion });
          return;
        }

        const currentVersion = Constants.expoConfig?.version || '1.0.0';
        const needsMinUpdate =
          Platform.OS === 'android' &&
          cfg.minAndroidVersion &&
          compareSemver(currentVersion, cfg.minAndroidVersion) < 0;

        if (cfg.forceUpdate || needsMinUpdate) {
          setGateState({
            mode: 'update',
            latestVersion: cfg.latestAndroidVersion || cfg.minAndroidVersion,
          });
        }
      } catch {
        // Silent fallback if offline or API unreachable on splash
      }
    }

    checkConfig();
    return () => {
      active = false;
    };
  }, []);

  if (!gateState) return null;

  const isMaintenance = gateState.mode === 'maintenance';
  const androidPackage = Constants.expoConfig?.android?.package || 'com.rmsworldschool.erp';

  const openStore = () => {
    triggerLight();
    const storeUrl =
      Platform.OS === 'android'
        ? `https://play.google.com/store/apps/details?id=${androidPackage}`
        : 'https://apps.apple.com';
    Linking.openURL(storeUrl).catch(() => {});
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            {isMaintenance ? (
              <Wrench size={30} color={COLORS.navy} weight="duotone" />
            ) : (
              <CloudArrowDown size={30} color={COLORS.navy} weight="duotone" />
            )}
          </View>
          <Text style={styles.title}>
            {isMaintenance ? 'Scheduled Maintenance' : 'App Update Required'}
          </Text>
          <Text style={styles.body}>
            {isMaintenance
              ? 'RMS World School ERP is undergoing scheduled server maintenance. Please check back in a few minutes.'
              : `A newer version (${gateState.latestVersion || 'Latest'}) of RMS World School ERP is required to continue. Please update the app from the store.`}
          </Text>

          {!isMaintenance && (
            <TouchableOpacity style={styles.btn} onPress={openStore} activeOpacity={0.85}>
              <Text style={styles.btnText}>Update App</Text>
              <ArrowRight size={16} color={COLORS.navy} weight="bold" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.xxl,
    alignItems: 'center',
    ...SHADOWS.soft,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    fontFamily: FONTS.headingBold,
    fontSize: 18,
    color: COLORS.navy,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  btn: {
    width: '100%',
    backgroundColor: COLORS.gold,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 14,
    color: COLORS.navy,
  },
});
