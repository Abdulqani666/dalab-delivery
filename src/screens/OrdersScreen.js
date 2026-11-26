import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../supabase';
import { useLive } from '../useLive';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import { radius, type } from '../theme';
import { Chip, EmptyState, Pill, Shell } from '../ui';
import { money, statusInfo, formatDate } from '../utils';

const FILTERS = [
  { key: 'all', label: 'all' },
  { key: 'ongoing', label: 'ongoing' },
  { key: 'completed', label: 'completedF' },
  { key: 'cancelled', label: 'cancelledF' },
];
const matches = (f, status) =>
  f === 'all' || (f === 'ongoing' && ['new', 'accepted', 'ontrip'].includes(status)) || f === status;

export default function OrdersScreen({ navigation }) {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('rides')
      .select('id, dest_text, price, status, created_at, kind')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false });
    setOrders(error ? [] : data);
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  useLive('my-rides', 'rides', `customer_id=eq.${user.id}`, load);

  const list = (orders || []).filter((o) => matches(filter, o.status));

  const header = (
    <View>
      <Text style={s.title}>{t('myRides')}</Text>
      <View style={s.chips}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={t(f.label)} on={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>
    </View>
  );

  return (
    <Shell header={header}>
      {orders === null ? (
        <ActivityIndicator color={colors.orange} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onRefresh={load}
          refreshing={false}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            orders.length === 0 ? (
              <EmptyState icon="bicycle-outline" title={t('noRides')} text={t('noRidesText')} />
            ) : (
              <EmptyState icon="list-outline" title={t('noMatch')} text={t('noMatchText')} />
            )
          }
          renderItem={({ item }) => {
            const st = statusInfo(item.status, colors, t);
            const parcel = item.kind === 'parcel';
            return (
              <TouchableOpacity style={s.card} activeOpacity={0.88} onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}>
                <View style={[s.iconBox, { backgroundColor: colors.orangeSoft }]}>
                  <Ionicons name={parcel ? 'cube' : 'bicycle'} size={28} color={colors.orangeText} />
                </View>
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text style={s.shop} numberOfLines={1}>
                    {parcel ? t('parcel') : t('motoRide')}
                  </Text>
                  <Text style={s.date}>{formatDate(item.created_at, t)}</Text>
                  <Text style={s.dest} numberOfLines={1}>
                    {t('toPlace', { place: item.dest_text })}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <Text style={s.total}>{money(item.price)}</Text>
                  <Pill label={st.short} color={st.color} bg={st.bg} />
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </Shell>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    title: { ...type.title, color: colors.headerText },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      ...(colors.mode === 'light'
        ? { elevation: 2, shadowColor: '#14284b', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } }
        : {}),
    },
    iconBox: { width: 58, height: 58, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
    shop: { color: colors.text, fontWeight: '800', fontSize: 16 },
    date: { color: colors.muted, fontSize: 13, marginTop: 2 },
    dest: { color: colors.muted, fontSize: 13, marginTop: 2 },
    total: { color: colors.orangeText, fontWeight: '800', fontSize: 17 },
  });
