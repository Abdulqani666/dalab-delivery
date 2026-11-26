import React, { useMemo, useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../settings';
import { View, Text, StyleSheet, FlatList, Alert, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { supabase } from '../supabase';
import { useLive } from '../useLive';
import { useAuth } from '../AuthContext';
import { Button, Card, EmptyState, Pill } from '../ui';
import { radius, type } from '../theme';
import { money, statusInfo, formatDate } from '../utils';

export default function RiderScreen() {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const watchRef = useRef(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .in('status', ['new', 'accepted', 'ontrip'])
      .order('created_at', { ascending: true });
    if (error) {
      setOrders([]);
      return;
    }
    // New orders are for every rider; accepted ones only for the rider who took them.
    setOrders(data.filter((o) => o.status === 'new' || o.rider_id === user.id));
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  useLive('rider-rides', 'rides', null, load);

  // While I have an active order, send my location so the customer can follow the moto.
  const activeIds = (orders || []).filter((o) => o.rider_id === user.id).map((o) => o.id);
  const activeKey = activeIds.join(',');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (watchRef.current) {
        watchRef.current.remove();
        watchRef.current = null;
      }
      if (activeIds.length === 0) return;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 15 },
        (pos) => {
          const rider_location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          activeIds.forEach((id) => {
            supabase.from('rides').update({ rider_location }).eq('id', id).then(() => {});
          });
        }
      );
      if (cancelled) sub.remove();
      else watchRef.current = sub;
    })();
    return () => {
      cancelled = true;
      if (watchRef.current) {
        watchRef.current.remove();
        watchRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  const setStatus = async (order, patch) => {
    const { error } = await supabase.from('rides').update(patch).eq('id', order.id);
    if (error) Alert.alert(t('couldNotUpdate'), t('tryAgain'));
    load();
  };

  const accept = async (o) => {
    const { data, error } = await supabase.rpc('accept_ride', { p_ride: o.id });
    if (error) Alert.alert(t('couldNotAccept'), t('tryAgain'));
    else if (!data) Alert.alert(t('tooLate'), t('tooLateMsg'));
    load();
  };

  const navigate = (loc) => {
    if (!loc) return;
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}`);
  };

  const available = (orders || []).filter((o) => o.status === 'new').length;
  const mine = (orders || []).filter((o) => o.rider_id === user.id).length;

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <Text style={s.title}>{t('rides')}</Text>
      <View style={s.stats}>
        <View style={[s.stat, { backgroundColor: colors.orangeSoft }]}>
          <Text style={[s.statNum, { color: colors.orange }]}>{available}</Text>
          <Text style={s.statLabel}>{t('newRequests')}</Text>
        </View>
        <View style={[s.stat, { backgroundColor: colors.tealSoft }]}>
          <Text style={[s.statNum, { color: colors.teal }]}>{mine}</Text>
          <Text style={s.statLabel}>{t('myActive')}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {orders === null ? (
        <ActivityIndicator color={colors.orange} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onRefresh={load}
          refreshing={false}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState icon="bicycle-outline" title={t('noRequests')} text={t('noRequestsText')} />
          }
          renderItem={({ item: o }) => {
            const st = statusInfo(o.status, colors, t);
            return (
              <Card>
                <View style={s.rowBetween}>
                  <Text style={s.shop} numberOfLines={1}>
                    {o.kind === 'parcel' ? t('parcel') : t('motoRide')}
                  </Text>
                  <Pill label={st.short} color={st.color} bg={st.bg} icon={st.icon} />
                </View>
                <Text style={s.date}>{formatDate(o.created_at, t)}</Text>

                <View style={s.items}>
                  <Text style={s.item}>{t('from')}: {o.pickup_text || (o.pickup ? t('customerGps') : '—')}</Text>
                  <Text style={s.item}>{t('to')}: {o.dest_text}</Text>
                </View>

                <View style={s.person}>
                  <Ionicons name="person-circle-outline" size={20} color={colors.muted} />
                  <Text style={s.personText} numberOfLines={1}>
                    {o.customer_name} · {o.customer_phone}
                  </Text>
                </View>
                {o.note ? (
                  <View style={s.person}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.muted} />
                    <Text style={s.personText}>{o.note}</Text>
                  </View>
                ) : null}

                <View style={s.cash}>
                  <Text style={s.cashLabel}>{t('priceCash')}</Text>
                  <Text style={s.cashValue}>{money(o.price)}</Text>
                </View>

                <View style={s.actions}>
                  {o.status === 'new' && <Button title={t('acceptRide')} icon="checkmark" onPress={() => accept(o)} style={{ flex: 1 }} />}

                  {o.status === 'accepted' && (
                    <>
                      <Button title={t('goCustomer')} icon="navigate" variant="ghost" onPress={() => navigate(o.pickup)} style={{ flex: 1 }} />
                      <Button title={t('startTrip')} icon="play" onPress={() => setStatus(o, { status: 'ontrip' })} style={{ flex: 1 }} />
                    </>
                  )}

                  {o.status === 'ontrip' && (
                    <Button
                      title={t('tripFinished')}
                      icon="checkmark-done"
                      variant="success"
                      onPress={() =>
                        Alert.alert(t('finishedAsk'), t('finishedMsg', { price: money(o.price) }), [
                          { text: t('notYet'), style: 'cancel' },
                          { text: t('yesFinished'), onPress: () => setStatus(o, { status: 'completed' }) },
                        ])
                      }
                      style={{ flex: 1 }}
                    />
                  )}
                </View>

                {o.status !== 'new' && o.customer_phone ? (
                  <Button
                    title={t('callCustomer')}
                    icon="call"
                    small
                    variant="secondary"
                    onPress={() => Linking.openURL(`tel:${o.customer_phone}`)}
                    style={{ marginTop: 10 }}
                  />
                ) : null}
              </Card>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { ...type.title, color: colors.text },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: radius.lg, padding: 14 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { color: colors.muted, marginTop: 2, fontSize: 13 },

  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  shop: { color: colors.text, fontWeight: '800', fontSize: 17, flexShrink: 1 },
  date: { color: colors.muted, fontSize: 13, marginTop: 2 },
  items: { marginTop: 12, backgroundColor: colors.surface2, borderRadius: radius.sm, padding: 10, gap: 3 },
  item: { color: colors.text, fontSize: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  personText: { color: colors.muted, fontSize: 14, flex: 1 },
  cash: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cashLabel: { color: colors.text, fontWeight: '700', fontSize: 15 },
  cashValue: { color: colors.orange, fontWeight: '800', fontSize: 22 },
  breakdown: { color: colors.muted, fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
