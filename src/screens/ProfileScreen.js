import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ScrollView, Switch, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../supabase';
import { Avatar, Button, Card, MenuRow, Pill, Shell } from '../ui';
import { radius, type } from '../theme';
import { APP_NAME, SUPPORT_WHATSAPP } from '../config';

export default function ProfileScreen({ navigation }) {
  const { profile, signOut, isStaff, user, refreshProfile } = useAuth();
  const { colors, t, lang, setLang, mode, setMode } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const role = profile?.role || 'customer';
  const roleLabel = role === 'admin' ? t('admin') : role === 'rider' ? t('riderRole') : t('customer');
  const letter = (profile?.name || '?').trim()[0]?.toUpperCase() || '?';

  const confirmLogout = () =>
    Alert.alert(t('logOutAsk'), t('logOutMsg'), [
      { text: t('stay'), style: 'cancel' },
      { text: t('logOut'), style: 'destructive', onPress: signOut },
    ]);

  const changePhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.5 });
      if (r.canceled || !r.assets?.[0]) return;
      const buf = await (await fetch(r.assets[0].uri)).arrayBuffer();
      const path = `${user.id}/avatar-${Date.now()}.jpg`;
      const up = await supabase.storage.from('avatars').upload(path, buf, { contentType: 'image/jpeg', upsert: true });
      if (up.error) throw up.error;
      const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
      if (error) throw error;
      refreshProfile();
    } catch (e) {
      Alert.alert(t('changePhoto'), t('photoFail'));
    }
  };

  const help = () => {
    if (SUPPORT_WHATSAPP) Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`);
    else Alert.alert(t('helpSupport'), t('helpMsg'));
  };

  const header = (
    <View style={s.hero}>
      <TouchableOpacity onPress={changePhoto} activeOpacity={0.85}>
        <Avatar name={profile?.name || ''} size={84} uri={profile?.avatar_url} />
        <View style={s.cam}>
          <Ionicons name="camera" size={14} color={colors.onAccent} />
        </View>
      </TouchableOpacity>
      <Text style={s.name}>{profile?.name || t('yourAccount')}</Text>
      <Text style={s.phone}>{profile?.phone ? `+${profile.phone}` : ''}</Text>
      {role !== 'customer' ? (
        <Pill label={roleLabel} color={colors.orange} bg="rgba(247,148,29,0.18)" icon={role === 'admin' ? 'shield-checkmark' : 'bicycle'} style={{ marginTop: 10, alignSelf: 'center' }} />
      ) : null}
    </View>
  );

  return (
    <Shell header={header}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <Card style={{ paddingVertical: 2 }}>
          <MenuRow icon="time" label={t('myRides')} onPress={() => navigation.navigate('Orders')} />
          {isStaff ? <MenuRow icon="cube" label={t('rides')} onPress={() => navigation.navigate('Deliveries')} /> : null}
          <MenuRow icon="wallet" label={t('wallet')} onPress={() => navigation.navigate('Wallet')} />
          <MenuRow icon="person" label={t('accountType')} value={roleLabel} />
          <MenuRow icon="cash" label={t('payment')} value={t('cashOnly')} last />
        </Card>

        <Card style={{ paddingVertical: 2 }}>
          <View style={[s.langRow, s.sep]}>
            <View style={s.langIcon}>
              <Ionicons name="language" size={18} color={colors.orangeText} />
            </View>
            <Text style={s.langLabel}>{t('language')}</Text>
            <View style={s.seg}>
              {[['en', 'English'], ['so', 'Soomaali']].map(([k, label]) => (
                <TouchableOpacity key={k} style={[s.segBtn, lang === k && s.segOn]} onPress={() => setLang(k)} activeOpacity={0.85}>
                  <Text style={[s.segText, lang === k && { color: colors.onAccent }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <MenuRow
            icon="moon"
            label={t('darkMode')}
            right={
              <Switch
                value={mode === 'dark'}
                onValueChange={(v) => setMode(v ? 'dark' : 'light')}
                trackColor={{ false: colors.border, true: colors.orange }}
                thumbColor="#ffffff"
              />
            }
          />
          <MenuRow icon="help-circle" label={t('helpSupport')} onPress={help} />
          <MenuRow icon="information-circle" label={t('aboutApp')} onPress={() => Alert.alert(APP_NAME, `${t('aboutMsg')}\n\n${t('version')} 1.1.0`)} last />
        </Card>

        <Button title={t('logOut')} icon="log-out-outline" variant="secondary" onPress={confirmLogout} style={{ borderColor: colors.orange }} />

        <Text style={s.version}>
          {APP_NAME} · {t('version')} 1.1.0
        </Text>
      </ScrollView>
    </Shell>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    hero: { alignItems: 'center', paddingTop: 4 },
    avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: colors.onAccent, fontSize: 36, fontWeight: '800' },
    cam: { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.header },
    name: { ...type.h1, color: colors.headerText, marginTop: 12 },
    phone: { color: colors.headerMuted, marginTop: 3, fontSize: 15 },
    sep: { borderBottomWidth: 1, borderBottomColor: colors.border },
    langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
    langIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    langLabel: { color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 },
    seg: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: radius.md, padding: 3, gap: 3 },
    segBtn: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.sm },
    segOn: { backgroundColor: colors.orange },
    segText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
    version: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 4 },
  });
