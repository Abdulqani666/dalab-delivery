import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { supabase } from '../supabase';
import { useLive } from '../useLive';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import { radius, type } from '../theme';
import { Button, Card, Shell } from '../ui';
import { money, firstName, statusInfo } from '../utils';
import MapBox from '../MapBox';

const STEP = 0.25;

export default function HomeScreen({ navigation }) {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { user, profile } = useAuth();
  const [kind, setKind] = useState('passenger');
  const [pin, setPin] = useState(null);
  const [locState, setLocState] = useState('loading'); // loading | ok | denied | error
  const [pickupText, setPickupText] = useState('');
  const [dest, setDest] = useState('');
  const [note, setNote] = useState('');
  const [price, setPrice] = useState(1);
  const [vehicle, setVehicle] = useState('moto');
  const [payment, setPayment] = useState('cash');
  const pickVehicle = (v) => { setVehicle(v); setPrice(v === 'car' ? 2 : 1); };
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(null);

  const locate = useCallback(async () => {
    setLocState('loading');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setLocState('denied');
      const pos = await Location.getCurrentPositionAsync({});
      setPin({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      setLocState('ok');
    } catch (e) {
      setLocState('error');
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  const loadActive = useCallback(async () => {
    const { data } = await supabase
      .from('rides')
      .select('id, status, dest_text, price')
      .eq('customer_id', user.id)
      .in('status', ['new', 'accepted', 'ontrip'])
      .order('created_at', { ascending: false })
      .limit(1);
    setActive(data && data[0] ? data[0] : null);
  }, [user.id]);

  useEffect(() => {
    loadActive();
    return navigation.addListener('focus', loadActive);
  }, [loadActive, navigation]);

  useLive('home-rides', 'rides', `customer_id=eq.${user.id}`, loadActive);

  const request = async () => {
    if (dest.trim().length < 2) return Alert.alert(t('whereAlertTitle'), t('whereAlertMsg'));
    if (!pin && pickupText.trim().length < 2) return Alert.alert(t('pickup'), t('pickupAlertMsg'));
    setBusy(true);
    try {
      const { data, error } = await supabase
        .from('rides')
        .insert({
          customer_id: user.id,
          customer_name: profile?.name || '',
          customer_phone: profile?.phone || '',
          kind,
          pickup: pin,
          pickup_text: pickupText.trim(),
          dest_text: dest.trim(),
          note: note.trim(),
          price,
          payment: 'cash',
          vehicle: kind === 'parcel' ? 'moto' : vehicle,
          status: 'new',
        })
        .select('id')
        .single();
      if (error) throw error;
      if (payment === 'wallet') {
        const { error: pe } = await supabase.rpc('pay_ride_wallet', { p_ride: data.id });
        if (pe) Alert.alert(t('wallet'), t('notEnough'));
      }
      setDest('');
      setNote('');
      navigation.navigate('OrderDetail', { orderId: data.id });
    } catch (e) {
      Alert.alert(t('couldNotRequest'), t('tryAgain'));
    } finally {
      setBusy(false);
    }
  };

  const st = active ? statusInfo(active.status, colors, t) : null;
  const name = firstName(profile?.name);

  const Tile = ({ k, icon, title, sub }) => {
    const on = kind === k;
    return (
      <TouchableOpacity style={[s.tile, on && s.tileOn]} onPress={() => setKind(k)} activeOpacity={0.9}>
        <Ionicons name={icon} size={34} color={on ? colors.onAccent : colors.info} />
        <Text style={[s.tileTitle, on && { color: colors.onAccent }]}>{title}</Text>
        <Text style={[s.tileSub, on && { color: 'rgba(27,18,4,0.75)' }]}>{sub}</Text>
      </TouchableOpacity>
    );
  };

  const header = (
    <View>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.hello}>{name ? t('hello', { name }) : t('welcome')}</Text>
          <Text style={s.sub}>{t('whereTo')}</Text>
        </View>
        <View style={s.badge}>
          <Ionicons name="bicycle" size={22} color={colors.onAccent} />
        </View>
      </View>
      <View style={s.tiles}>
        <Tile k="passenger" icon="bicycle" title={t('ride')} sub={t('tileRide')} />
        <Tile k="parcel" icon="cube" title={t('parcel')} sub={t('tileParcel')} />
      </View>
    </View>
  );

  const inputRow = ({ icon, iconColor, label, value, onChange, placeholder, last }) => (
    <View style={[s.row, !last && s.rowSep]}>
      <View style={[s.rowIcon, { backgroundColor: colors.surface2 }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowLabel}>{label}</Text>
        <TextInput
          style={s.rowInput}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          selectionColor={colors.orange}
        />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.header }} behavior="padding">
      <Shell header={header}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {active && st ? (
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('OrderDetail', { orderId: active.id })}>
              <View style={[s.active, { backgroundColor: st.bg, borderColor: st.color }]}>
                <Ionicons name={st.icon} size={24} color={st.color} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.activeTitle, { color: st.color }]}>{st.label}</Text>
                  <Text style={s.activeSub} numberOfLines={1}>{t('toPlace', { place: active.dest_text })}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={st.color} />
              </View>
            </TouchableOpacity>
          ) : null}

          {pin ? <MapBox height={150} points={[{ lat: pin.latitude, lng: pin.longitude, color: '#2bb5a0', label: t('myLocation') }]} /> : null}

          <Card style={{ paddingVertical: 4 }}>
            {inputRow({
              icon: locState === 'ok' ? 'location' : 'location-outline',
              iconColor: colors.orangeText,
              label: t('pickupLocation'),
              value: pickupText,
              onChange: setPickupText,
              placeholder: locState === 'ok' ? t('myLocation') : locState === 'loading' ? t('findingLocation') : t('landmark'),
            })}
            <TouchableOpacity onPress={locate} style={s.gps} hitSlop={6}>
              <Ionicons name="locate" size={15} color={locState === 'ok' ? colors.ok : colors.muted} />
              <Text style={[s.gpsText, locState === 'ok' && { color: colors.ok }]}>
                {locState === 'ok' ? `${t('myLocation')} · ${t('update')}` : locState === 'loading' ? t('findingLocation') : `${t('locationOff')} · ${t('turnOn')}`}
              </Text>
            </TouchableOpacity>
            {inputRow({
              icon: 'flag',
              iconColor: colors.info,
              label: t('destination'),
              value: dest,
              onChange: setDest,
              placeholder: kind === 'parcel' ? t('whereParcel') : t('whereGoing'),
            })}
            {inputRow({
              icon: 'create-outline',
              iconColor: colors.muted,
              label: kind === 'parcel' ? t('parcel') : t('ride'),
              value: note,
              onChange: setNote,
              placeholder: kind === 'parcel' ? t('noteParcel') : t('noteRider'),
              last: true,
            })}
          </Card>

          <Card>
            {kind === 'passenger' ? (
              <View style={s.segRow}>
                {[['moto', 'bicycle', t('moto')], ['car', 'car', t('car')]].map(([k, ic, lb]) => (
                  <TouchableOpacity key={k} style={[s.segItem, vehicle === k && s.segItemOn]} onPress={() => pickVehicle(k)} activeOpacity={0.85}>
                    <Ionicons name={ic} size={20} color={vehicle === k ? colors.onAccent : colors.muted} />
                    <Text style={[s.segLabel, vehicle === k && { color: colors.onAccent }]}>{lb}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
            <Text style={[s.label, kind === 'passenger' && { marginTop: 14 }]}>{t('yourPrice')}</Text>
            <View style={s.priceRow}>
              <TouchableOpacity style={s.pBtn} onPress={() => setPrice((p) => Math.max(STEP, p - STEP))} hitSlop={8}>
                <Ionicons name="remove" size={24} color={colors.text} />
              </TouchableOpacity>
              <Text style={s.price}>{money(price)}</Text>
              <TouchableOpacity style={[s.pBtn, { backgroundColor: colors.orange }]} onPress={() => setPrice((p) => p + STEP)} hitSlop={8}>
                <Ionicons name="add" size={24} color={colors.onAccent} />
              </TouchableOpacity>
            </View>
            <Text style={s.hint}>{t('priceHint')}</Text>
            <View style={[s.segRow, { marginTop: 14 }]}>
              {[['cash', 'cash', t('cash')], ['wallet', 'wallet', t('walletPay')]].map(([k, ic, lb]) => (
                <TouchableOpacity key={k} style={[s.segItem, payment === k && s.segItemOn]} onPress={() => setPayment(k)} activeOpacity={0.85}>
                  <Ionicons name={ic} size={18} color={payment === k ? colors.onAccent : colors.muted} />
                  <Text style={[s.segLabel, payment === k && { color: colors.onAccent }]}>{lb}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          <Button title={t('requestMoto')} icon="arrow-forward" onPress={request} loading={busy} />

          <View style={s.banner}>
            <View style={{ flex: 1 }}>
              <Text style={s.bannerTitle}>{t('bannerTitle')}</Text>
              <Text style={s.bannerSub}>{t('bannerSub')}</Text>
            </View>
            <Ionicons name="flash" size={46} color={colors.orange} />
          </View>
        </ScrollView>
      </Shell>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center' },
    hello: { ...type.title, color: colors.headerText },
    sub: { color: colors.headerMuted, marginTop: 2, fontSize: 15 },
    badge: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
    tiles: { flexDirection: 'row', gap: 12, marginTop: 18 },
    tile: { flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: radius.lg, backgroundColor: colors.mode === 'light' ? '#ffffff' : colors.surface },
    tileOn: { backgroundColor: colors.orange },
    tileTitle: { color: colors.mode === 'light' ? '#10223f' : colors.text, fontWeight: '800', fontSize: 17, marginTop: 6 },
    tileSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
    active: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: 14 },
    activeTitle: { fontWeight: '800', fontSize: 16 },
    activeSub: { color: colors.muted, marginTop: 2, fontSize: 14 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    rowSep: { borderBottomWidth: 1, borderBottomColor: colors.border },
    rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    rowLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
    rowInput: { color: colors.text, fontSize: 16, paddingVertical: 2, paddingHorizontal: 0, minHeight: 28 },
    gps: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 10, paddingLeft: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
    gpsText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    label: { ...type.label, color: colors.muted },
    segRow: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: radius.md, padding: 4, gap: 4 },
    segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 11, borderRadius: radius.sm },
    segItemOn: { backgroundColor: colors.orange },
    segLabel: { color: colors.muted, fontWeight: '700', fontSize: 15 },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
    pBtn: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
    price: { color: colors.orangeText, fontSize: 34, fontWeight: '800' },
    hint: { color: colors.muted, fontSize: 13, marginTop: 12, textAlign: 'center' },
    banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.header, borderRadius: radius.lg, padding: 18 },
    bannerTitle: { color: '#ffffff', fontWeight: '800', fontSize: 18 },
    bannerSub: { color: 'rgba(255,255,255,0.7)', marginTop: 3, fontSize: 13 },
  });
