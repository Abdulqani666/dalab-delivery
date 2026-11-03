import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { supabase } from '../supabase';
import { useLive } from '../useLive';
import { useAuth } from '../AuthContext';
import { colors, radius, type } from '../theme';
import { Button, Card, Field, Pill } from '../ui';
import { money, firstName, STATUS } from '../utils';

const KINDS = [
  { key: 'passenger', label: 'Ride', icon: 'person' },
  { key: 'parcel', label: 'Parcel', icon: 'cube' },
];
const STEP = 0.25;

export default function HomeScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [kind, setKind] = useState('passenger');
  const [pin, setPin] = useState(null);
  const [locState, setLocState] = useState('loading'); // loading | ok | denied | error
  const [pickupText, setPickupText] = useState('');
  const [dest, setDest] = useState('');
  const [note, setNote] = useState('');
  const [price, setPrice] = useState(1);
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
    if (dest.trim().length < 2) return Alert.alert('Where to?', 'Please write where you want to go.');
    if (!pin && pickupText.trim().length < 2)
      return Alert.alert('Pick-up', 'Turn on your location, or write where the rider should meet you.');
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
          status: 'new',
        })
        .select('id')
        .single();
      if (error) throw error;
      setDest('');
      setNote('');
      navigation.navigate('OrderDetail', { orderId: data.id });
    } catch (e) {
      Alert.alert('Could not request a moto', 'Check your internet connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const st = active ? STATUS[active.status] : null;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.top}>
            <View>
              <Text style={s.hello}>{firstName(profile?.name) ? `Hello, ${firstName(profile.name)}` : 'Welcome'}</Text>
              <Text style={s.sub}>Where do you want to go?</Text>
            </View>
            <View style={s.badge}>
              <Ionicons name="bicycle" size={22} color={colors.onAccent} />
            </View>
          </View>

          {active && st ? (
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('OrderDetail', { orderId: active.id })}>
              <View style={[s.active, { backgroundColor: st.bg, borderColor: st.color }]}>
                <Ionicons name={st.icon} size={24} color={st.color} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.activeTitle, { color: st.color }]}>{st.label}</Text>
                  <Text style={s.activeSub} numberOfLines={1}>To {active.dest_text}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={st.color} />
              </View>
            </TouchableOpacity>
          ) : null}

          <View style={s.kinds}>
            {KINDS.map((k) => {
              const on = kind === k.key;
              return (
                <TouchableOpacity key={k.key} style={[s.kind, on && s.kindOn]} onPress={() => setKind(k.key)} activeOpacity={0.85}>
                  <Ionicons name={k.icon} size={20} color={on ? colors.onAccent : colors.muted} />
                  <Text style={[s.kindText, on && { color: colors.onAccent }]}>{k.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Card>
            <Text style={s.label}>Pick-up</Text>
            <View style={s.locRow}>
              <Ionicons name={locState === 'ok' ? 'location' : 'location-outline'} size={22} color={locState === 'ok' ? colors.ok : colors.muted} />
              <Text style={s.locText}>
                {locState === 'ok' ? 'My current location' : locState === 'loading' ? 'Finding your location…' : 'Location is off'}
              </Text>
              <TouchableOpacity onPress={locate} hitSlop={8}>
                <Text style={s.link}>{locState === 'ok' ? 'Update' : 'Turn on'}</Text>
              </TouchableOpacity>
            </View>
            <Field
              icon="flag-outline"
              placeholder="Landmark or area (optional)"
              value={pickupText}
              onChangeText={setPickupText}
              style={{ marginTop: 10 }}
            />

            <Text style={[s.label, { marginTop: 18 }]}>Destination</Text>
            <Field
              icon="navigate-outline"
              placeholder={kind === 'parcel' ? 'Where should we take the parcel?' : 'Where are you going?'}
              value={dest}
              onChangeText={setDest}
              style={{ marginTop: 8 }}
            />
            <Field
              icon="create-outline"
              placeholder={kind === 'parcel' ? 'What is it, who receives it? (optional)' : 'Note for the rider (optional)'}
              value={note}
              onChangeText={setNote}
              style={{ marginTop: 10 }}
            />
          </Card>

          <Card>
            <Text style={s.label}>Your price</Text>
            <View style={s.priceRow}>
              <TouchableOpacity style={s.pBtn} onPress={() => setPrice((p) => Math.max(STEP, p - STEP))} hitSlop={8}>
                <Ionicons name="remove" size={24} color={colors.text} />
              </TouchableOpacity>
              <Text style={s.price}>{money(price)}</Text>
              <TouchableOpacity style={[s.pBtn, { backgroundColor: colors.orange }]} onPress={() => setPrice((p) => p + STEP)} hitSlop={8}>
                <Ionicons name="add" size={24} color={colors.onAccent} />
              </TouchableOpacity>
            </View>
            <Text style={s.hint}>Pay the rider in cash at the end. A higher price gets a rider faster.</Text>
          </Card>

          <Button title="Request moto" icon="bicycle" onPress={request} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hello: { ...type.title, color: colors.text },
  sub: { color: colors.muted, marginTop: 2, fontSize: 15 },
  badge: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  active: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: 14 },
  activeTitle: { fontWeight: '800', fontSize: 16 },
  activeSub: { color: colors.muted, marginTop: 2, fontSize: 14 },
  kinds: { flexDirection: 'row', gap: 12 },
  kind: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14,
    borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  kindOn: { backgroundColor: colors.orange, borderColor: colors.orange },
  kindText: { color: colors.muted, fontWeight: '800', fontSize: 16 },
  label: { ...type.label, color: colors.muted },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  locText: { color: colors.text, fontSize: 15, flex: 1 },
  link: { color: colors.orange, fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  pBtn: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  price: { color: colors.orange, fontSize: 34, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 13, marginTop: 12, textAlign: 'center' },
});
