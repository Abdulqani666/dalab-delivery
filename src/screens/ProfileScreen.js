import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import { Avatar, Button, Card, Pill } from '../ui';
import { radius, type } from '../theme';
import { APP_NAME } from '../config';

function Row({ icon, label, value }) {
  const { colors } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={s.row}>
      <View style={s.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.orange} />
      </View>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// A row of choices; the chosen one is highlighted.
function Choice({ icon, label, value, options, onChange }) {
  const { colors } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={s.choiceWrap}>
      <View style={s.row}>
        <View style={s.rowIcon}>
          <Ionicons name={icon} size={18} color={colors.orange} />
        </View>
        <Text style={s.rowLabel}>{label}</Text>
      </View>
      <View style={s.seg}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <TouchableOpacity key={o.value} style={[s.segBtn, on && s.segOn]} onPress={() => onChange(o.value)} activeOpacity={0.85}>
              {o.icon ? <Ionicons name={o.icon} size={16} color={on ? colors.onAccent : colors.muted} style={{ marginRight: 6 }} /> : null}
              <Text style={[s.segText, on && { color: colors.onAccent }]}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { profile, signOut } = useAuth();
  const { colors, t, lang, setLang, mode, setMode } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const role = profile?.role || 'customer';
  const roleLabel = role === 'admin' ? t('admin') : role === 'rider' ? t('riderRole') : t('customer');

  const confirmLogout = () =>
    Alert.alert(t('logOutAsk'), t('logOutMsg'), [
      { text: t('stay'), style: 'cancel' },
      { text: t('logOut'), style: 'destructive', onPress: signOut },
    ]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>{t('profile')}</Text>

        <Card style={s.hero}>
          <Avatar name={profile?.name} size={72} />
          <Text style={s.name}>{profile?.name || t('yourAccount')}</Text>
          {role !== 'customer' ? (
            <Pill label={roleLabel} color={colors.orange} bg={colors.orangeSoft} icon={role === 'admin' ? 'shield-checkmark' : 'bicycle'} style={{ marginTop: 8 }} />
          ) : null}
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          <Row icon="call" label={t('phone')} value={profile?.phone ? `+${profile.phone}` : '—'} />
          <View style={s.sep} />
          <Row icon="person" label={t('accountType')} value={roleLabel} />
          <View style={s.sep} />
          <Row icon="cash" label={t('payment')} value={t('cashOnly')} />
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          <Choice
            icon="language"
            label={t('language')}
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'English' },
              { value: 'so', label: 'Soomaali' },
            ]}
          />
          <View style={s.sep} />
          <Choice
            icon="contrast"
            label={t('appearance')}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'light', label: t('light'), icon: 'sunny' },
              { value: 'dark', label: t('dark'), icon: 'moon' },
            ]}
          />
        </Card>

        <Button title={t('logOut')} icon="log-out-outline" variant="danger" onPress={confirmLogout} />

        <Text style={s.version}>
          {APP_NAME} · {t('version')} 1.0.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    title: { ...type.title, color: colors.text },
    hero: { alignItems: 'center', paddingVertical: 24 },
    name: { ...type.h1, color: colors.text, marginTop: 12 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, flex: 1 },
    rowIcon: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
      backgroundColor: colors.orangeSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    rowLabel: { color: colors.muted, fontSize: 15, flex: 1 },
    rowValue: { color: colors.text, fontWeight: '700', fontSize: 15, maxWidth: '55%' },
    sep: { height: 1, backgroundColor: colors.border },
    choiceWrap: { paddingBottom: 14 },
    seg: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: radius.md, padding: 4, gap: 4 },
    segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: radius.sm },
    segOn: { backgroundColor: colors.orange },
    segText: { color: colors.muted, fontWeight: '700', fontSize: 14 },
    version: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 4 },
  });
