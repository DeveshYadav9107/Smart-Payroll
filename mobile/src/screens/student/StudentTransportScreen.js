import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bus, CaretDown, CaretUp, Phone, X } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { studentApi } from '../../api/studentApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatInr } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

export function StudentTransportScreen({ navigation }) {
  const [routes, setRoutes] = useState([]);
  const [allocation, setAllocation] = useState(null);
  const [expandedIds, setExpandedIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [optInTarget, setOptInTarget] = useState(null);
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [optingOut, setOptingOut] = useState(false);

  const loadTransport = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await studentApi.getTransportRoutes();
      const loadedRoutes = res.data?.routes || [];
      setRoutes(loadedRoutes);
      setAllocation(res.data?.allocation || null);
      if (loadedRoutes.length > 0) {
        setExpandedIds((prev) =>
          Object.keys(prev).length > 0 ? prev : { [loadedRoutes[0].id]: true }
        );
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load transport routes.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTransport(false);
  }, [loadTransport]);

  const toggleRoute = (id) => {
    triggerLight();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openOptInModal = (route, stop) => {
    setOptInTarget({ route, stop });
    setBillingCycle(allocation?.status === 'ACTIVE' ? allocation.billingCycle : 'MONTHLY');
    setModalError('');
  };

  const handleConfirmOptIn = async () => {
    if (!optInTarget) return;
    setModalError('');
    setSubmitting(true);
    setNotice('');
    try {
      const res = await studentApi.optInTransport({
        routeId: optInTarget.route.id,
        stopId: optInTarget.stop.id,
        billingCycle,
      });
      triggerSuccess();
      setOptInTarget(null);
      setNotice(
        res.message || 'Transport facility opted in and synced with Fee Management.'
      );
      await loadTransport(false);
    } catch (err) {
      triggerWarning();
      setModalError(extractApiError(err, 'Unable to opt into selected stop.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOptOut = () => {
    Alert.alert(
      'Opt Out of School Transport?',
      'Your transport allocation will be marked OPTED_OUT and unpaid pending transport fees will be adjusted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Opt Out',
          style: 'destructive',
          onPress: async () => {
            setOptingOut(true);
            setError('');
            setNotice('');
            try {
              const res = await studentApi.optOutTransport();
              triggerSuccess();
              setNotice(res.message || 'Opted out of transport facility.');
              await loadTransport(false);
            } catch (err) {
              triggerWarning();
              setError(extractApiError(err, 'Unable to opt out of transport.'));
            } finally {
              setOptingOut(false);
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading transport routes and stops..." />;
  }

  const activeAlloc = allocation?.status === 'ACTIVE' ? allocation : null;
  const computedFee = optInTarget
    ? Number(optInTarget.stop.monthlyFee || 0) * (billingCycle === 'QUARTERLY' ? 3 : 1)
    : 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadTransport(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      {notice ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{notice}</Text>
        </View>
      ) : null}

      {/* Current Allocation Card */}
      <Card accentColor={COLORS.gold} style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={styles.busIconWrap}>
            <Bus size={22} color={COLORS.goldDark} weight="duotone" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>My Transport Status</Text>
          </View>
          <StatusBadge
            label={activeAlloc ? 'ACTIVE' : 'NOT OPTED'}
            tone={activeAlloc ? 'success' : 'neutral'}
          />
        </View>

        {activeAlloc ? (
          <View style={styles.allocBody}>
            <Text style={styles.allocLine}>
              Route:{' '}
              <Text style={styles.bold}>
                {activeAlloc.route?.routeCode} — {activeAlloc.route?.routeName}
              </Text>
            </Text>
            <Text style={styles.allocLine}>
              Stop: <Text style={styles.bold}>{activeAlloc.stop?.stopName}</Text>
            </Text>
            <Text style={[styles.allocLine, TYPOGRAPHY.tabular]}>
              Timings: {activeAlloc.stop?.pickupTime} / {activeAlloc.stop?.dropTime}
            </Text>
            <Text style={[styles.allocLine, TYPOGRAPHY.tabular]}>
              Bus #: {activeAlloc.route?.vehicleNumber || 'TBA'} • Driver:{' '}
              {activeAlloc.route?.driverName || 'TBA'}
            </Text>

            {activeAlloc.route?.driverPhone ? (
              <TouchableOpacity
                style={styles.callDriverBtn}
                onPress={() =>
                  Linking.openURL(`tel:${activeAlloc.route.driverPhone}`).catch(() => {})
                }
              >
                <Phone size={15} color={COLORS.navy} weight="duotone" />
                <Text style={[styles.callDriverText, TYPOGRAPHY.tabularSemi]}>
                  Call Driver: {activeAlloc.route.driverPhone}
                </Text>
              </TouchableOpacity>
            ) : null}

            <Text style={[styles.allocFee, TYPOGRAPHY.tabularSemi]}>
              Fee ({activeAlloc.billingCycle}): {formatInr(activeAlloc.optedFeeAmount)}
            </Text>

            <View style={styles.allocActions}>
              <Button
                title="Go to Pay Fee"
                icon="card-outline"
                variant="navy"
                onPress={() => navigation.navigate('StudentFees')}
                style={{ flex: 1 }}
              />
              <Button
                title={optingOut ? 'Wait...' : 'Opt Out'}
                icon="close-circle-outline"
                variant="danger"
                loading={optingOut}
                onPress={handleOptOut}
              />
            </View>
          </View>
        ) : (
          <Text style={styles.noAllocText}>
            You have not opted into school bus transport yet. Expand any route below to
            select your pickup/drop stop.
          </Text>
        )}
      </Card>

      {/* Route Explorer */}
      <Text style={styles.sectionTitle}>AVAILABLE BUS ROUTES ({routes.length})</Text>

      {routes.length === 0 ? (
        <EmptyState
          icon="bus-outline"
          title="No Active Routes"
          subtitle="School bus routes configured by Administration will appear here."
        />
      ) : (
        <View style={styles.listGap}>
          {routes.map((route) => {
            const isOpen = Boolean(expandedIds[route.id]);
            const stops = route.stops || [];
            return (
              <Card key={route.id} style={styles.routeCard}>
                <TouchableOpacity
                  style={styles.routeHeader}
                  onPress={() => toggleRoute(route.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.routeCodePill}>
                    <Text style={[styles.routeCodeText, TYPOGRAPHY.tabularSemi]}>
                      {route.routeCode}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.routeName}>{route.routeName}</Text>
                    <Text style={[styles.routeMeta, TYPOGRAPHY.tabular]}>
                      {route.campusName || 'Campus'} • Bus: {route.vehicleNumber || 'TBA'} •{' '}
                      {stops.length} stops
                    </Text>
                  </View>
                  {isOpen ? (
                    <CaretUp size={18} color={COLORS.navy} weight="bold" />
                  ) : (
                    <CaretDown size={18} color={COLORS.navy} weight="bold" />
                  )}
                </TouchableOpacity>

                {isOpen ? (
                  <View style={styles.stopsContainer}>
                    {stops.length === 0 ? (
                      <Text style={styles.noStopsText}>No stops configured yet.</Text>
                    ) : (
                      stops.map((stop) => {
                        const isSelectedStop = activeAlloc?.stopId === stop.id;
                        return (
                          <View
                            key={stop.id}
                            style={[
                              styles.stopRow,
                              isSelectedStop ? styles.stopRowSelected : null,
                            ]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={styles.stopName}>{stop.stopName}</Text>
                              <Text style={[styles.stopTimes, TYPOGRAPHY.tabular]}>
                                Pickup {stop.pickupTime} • Drop {stop.dropTime}
                              </Text>
                              <Text style={[styles.stopFee, TYPOGRAPHY.tabularSemi]}>
                                {formatInr(stop.monthlyFee)} / month
                              </Text>
                            </View>
                            {isSelectedStop ? (
                              <StatusBadge label="CURRENT STOP" tone="success" />
                            ) : (
                              <Button
                                title="Opt In"
                                variant="gold"
                                onPress={() => openOptInModal(route, stop)}
                                style={styles.optInBtn}
                                textStyle={{ fontSize: 11 }}
                              />
                            )}
                          </View>
                        );
                      })
                    )}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}

      {/* Opt-In Modal */}
      <Modal
        visible={Boolean(optInTarget)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOptInTarget(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setOptInTarget(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Bus Stop Selection</Text>
              <TouchableOpacity onPress={() => setOptInTarget(null)}>
                <X size={20} color={COLORS.navy} weight="bold" />
              </TouchableOpacity>
            </View>

            <View style={styles.summaryBox}>
              <Text style={styles.allocLine}>
                Route:{' '}
                <Text style={styles.bold}>
                  {optInTarget?.route?.routeCode} — {optInTarget?.route?.routeName}
                </Text>
              </Text>
              <Text style={styles.allocLine}>
                Stop: <Text style={styles.bold}>{optInTarget?.stop?.stopName}</Text>
              </Text>
              <Text style={[styles.allocLine, TYPOGRAPHY.tabular]}>
                Timings: {optInTarget?.stop?.pickupTime} / {optInTarget?.stop?.dropTime}
              </Text>
            </View>

            <Text style={styles.cycleLabel}>Select Billing Cycle</Text>
            <View style={styles.cycleRow}>
              {['MONTHLY', 'QUARTERLY'].map((cycle) => {
                const active = billingCycle === cycle;
                return (
                  <TouchableOpacity
                    key={cycle}
                    onPress={() => {
                      triggerLight();
                      setBillingCycle(cycle);
                    }}
                    style={[styles.cycleBtn, active ? styles.cycleBtnActive : null]}
                  >
                    <Text
                      style={[
                        styles.cycleText,
                        active ? styles.cycleTextActive : null,
                      ]}
                    >
                      {cycle === 'MONTHLY' ? 'Monthly (1x)' : 'Quarterly (3x)'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.payableBox}>
              <Text style={styles.payableLabel}>Synced Transport Fee</Text>
              <Text style={[styles.payableVal, TYPOGRAPHY.tabularSemi]}>
                {formatInr(computedFee)}
              </Text>
            </View>

            {modalError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{modalError}</Text>
              </View>
            ) : null}

            <Button
              title={submitting ? 'Confirming...' : 'Confirm & Sync to Fee Management'}
              variant="navy"
              loading={submitting}
              onPress={handleConfirmOptIn}
            />
          </Pressable>
        </Pressable>
      </Modal>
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
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  errorText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  successBox: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: SPACING.md,
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  statusCard: {
    marginBottom: SPACING.lg,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  busIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.navy,
  },
  allocBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    gap: 5,
  },
  allocLine: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bold: {
    fontFamily: FONTS.bodySemi,
    color: COLORS.navy,
  },
  callDriverBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  callDriverText: {
    fontSize: 12,
    color: COLORS.navy,
  },
  allocFee: {
    marginTop: 4,
    fontSize: 14,
    color: COLORS.navy,
  },
  allocActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  noAllocText: {
    marginTop: 10,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  listGap: {
    gap: 10,
  },
  routeCard: {
    padding: 0,
    overflow: 'hidden',
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: 10,
  },
  routeCodePill: {
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  routeCodeText: {
    fontSize: 11,
    color: COLORS.goldLight,
  },
  routeName: {
    fontFamily: FONTS.headingBold,
    fontSize: 13,
    color: COLORS.navy,
  },
  routeMeta: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  stopsContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderHairline,
    backgroundColor: COLORS.canvas,
    padding: SPACING.md,
    gap: 8,
  },
  noStopsText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 10,
  },
  stopRowSelected: {
    borderColor: COLORS.successBorder,
    backgroundColor: COLORS.successBg,
  },
  stopName: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.navy,
  },
  stopTimes: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  stopFee: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.goldDark,
  },
  optInBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 26, 51, 0.65)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.lg,
    ...SHADOWS.soft,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 16,
    color: COLORS.navy,
  },
  summaryBox: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
    marginBottom: SPACING.md,
  },
  cycleLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  cycleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  cycleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
  },
  cycleBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  cycleText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cycleTextActive: {
    color: COLORS.goldLight,
  },
  payableBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: SPACING.md,
  },
  payableLabel: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  payableVal: {
    fontSize: 16,
    color: COLORS.navy,
  },
});
