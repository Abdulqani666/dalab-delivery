import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { useSettings } from '../settings';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../supabase';
import { useLive } from '../useLive';
import { radius, type } from '../theme';
import { Button, Card, EmptyState, Avatar } from '../ui';
import { money, statusInfo, formatDate } from '../utils';
import MapBox from '../MapBox';

const STEPS = [
  { label: 'stepRequested', icon: 'megaphone' },
  { label: 'stepAccepted', icon: 'person' },
  { label: 'stepOnWay', icon: 'bicycle' },
  { label: 'stepCompleted', icon: 'checkmark' },
];

export default function OrderDetailScreen({ route }) {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { orderId } = route.params;
  const [order, setOrder] = useState(null); // null = loading, false = not found

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('rides').select('*').eq('id', orderId).maybeSingle();
    setOrder(error || !data ? false : data);
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useLive('ride-detail', 'rides', `id=eq.${orderId}`, load);

  if (order === null) return <ActivityIndicator color={colors.orange} style={{ marginTop: 60 }} />;
  if (order === false)
    return (
      <View style={s.screen}>
        <EmptyState icon="alert-circle-outline" title={t('rideNotFound')} />
      </View>
    );

  const st = statusInfo(order.status, colors, t);
  const step = st.step;
  const cancelled = order.status === 'cancelled';

  const cancel = () =>
    Alert.alert(t('cancelAsk'), t('cancelAskMsg'), [
      { text: t('keepRide'), style: 'cancel' },
      {
        text: t('cancelRide'),
        style: 'destructive',
        onPress: async () => {
          const { data, error } = await supabase.rpc('cancel_ride', { p_ride: order.id });
          if (error || !data) Alert.alert(t('couldNotCancel'), t('couldNotCancelMsg'));
          load();
        },
      },
    ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
      {/* Status */}
      <View style={[s.hero, { backgroundColor: st.bg }]}>
        <View style={[s.heroIcon, { backgroundColor: st.color }]}>
          <Ionicons name={st.icon} size={30} color={colors.bg} />
        </View>
        <Text style={[s.heroTitle, { color: st.color }]}>{st.label}</Text>
        <Text style={s.heroSub}>
          {order.kind === 'parcel' ? t('parcel') : order.vehicle === 'car' ? t('car') : t('moto')} · {formatDate(order.created_at, t)}
        </Text>
      </View>

      {!cancelled && order.pickup ? (
        <MapBox
          height={210}
          points={[
            { lat: order.pickup.latitude, lng: order.pickup.longitude, color: '#2bb5a0', label: t('pickupLocation') },
            ...(order.rider_location && order.status !== 'completed'
              ? [{ lat: order.rider_location.latitude, lng: order.rider_location.longitude, color: '#f7941d', label: t('yourRider') }]
              : []),
          ]}
        />
      ) : null}

      {/* Timeline */}
      {!cancelled && (
        <Card>
          {STEPS.map((x, i) => {
            const done = i <= step;
            const last = i === STEPS.length - 1;
            return (
              <View key={x.label} style={s.stepRow}>
                <View style={s.stepLeft}>
                  <View style={[s.dot, done && { backgroundColor: colors.orange, borderColor: colors.orange }]}>
                    <Ionicons name={done ? 'checkmark' : x.icon} size={14} color={done ? colors.onAccent : colors.muted} />
                  </View>
                  {!last && <View style={[s.line, i < step && { backgroundColor: colors.orange }]} />}
                </View>
                <Text style={[s.stepText, done && { color: colors.text, fontWeight: '700' }]}>{t(x.label)}</Text>
              </View>
            );
          })}
        </Card>
      )}

      {/* Rider */}
      {order.rider_name && !cancelled ? (
        <Card>
          <Text style={s.label}>{t('yourRider')}</Text>
          <View style={s.riderRow}>
            <Avatar name={order.rider_name} size={48} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.riderName}>{order.rider_name}</Text>
              <Text style={s.riderSub}>{order.vehicle === 'car' ? t('carDriver') : t('motoRider')}</Text>
            </View>
            {order.rider_phone && order.status !== 'completed' ? (
              <Button title={t('call')} icon="call" small onPress={() => Linking.openURL(`tel:${order.rider_phone}`)} />
            ) : null}
          </View>
        </Card>
      ) : null}

      {/* Receipt */}
      <Card>
        <Text style={s.label}>{t('trip')}</Text>
        <View style={{ marginTop: 12, gap: 12 }}>
          <View style={s.place}>
            <Ionicons name="radio-button-on" size={18} color={colors.ok} />
            <Text style={s.t}>{order.pickup_text || (order.pickup ? t('myLocation') : '—')}</Text>
          </View>
          <View style={s.place}>
            <Ionicons name="location" size={18} color={colors.orange} />
            <Text style={s.t}>{order.dest_text}</Text>
          </View>
        </View>
        <View style={s.divider} />
        <View style={s.rowLine}>
          <Text style={[s.total, { flex: 1 }]}>{t('priceCash')}</Text>
          <Text style={[s.total, { color: colors.orangeText }]}>{money(order.price)}</Text>
        </View>
        {order.note ? (
          <View style={s.noteBox}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.muted} />
            <Text style={s.note}>{order.note}</Text>
          </View>
        ) : null}
      </Card>

      {order.status === 'new' || order.status === 'accepted' ? <Button title={t('cancelRide')} variant="danger" icon="close" onPress={cancel} /> : null}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { borderRadius: radius.xl, alignItems: 'center', paddingVertical: 24, paddingHorizontal: 16 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { ...type.h1, marginTop: 14, textAlign: 'center' },
  heroSub: { color: colors.muted, marginTop: 4, textAlign: 'center' },

  stepRow: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 44 },
  stepLeft: { alignItems: 'center', width: 30 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2, minHeight: 14 },
  stepText: { color: colors.muted, fontSize: 15, marginLeft: 12, paddingTop: 4 },

  label: { ...type.label, color: colors.muted },
  riderRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  riderName: { color: colors.text, fontWeight: '700', fontSize: 16 },
  riderSub: { color: colors.muted, marginTop: 2, fontSize: 13 },

  place: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  qty: { color: colors.orangeText, fontWeight: '800', width: 34, fontSize: 15 },
  t: { color: colors.text, fontSize: 15 },
  total: { color: colors.text, fontWeight: '800', fontSize: 17 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 10 },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    backgroundColor: colors.surface2,
    borderRadius: radius.sm,
    padding: 10,
  },
  note: { color: colors.muted, flex: 1, fontSize: 14 },
});
