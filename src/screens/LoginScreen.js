import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import { Button, Field, Shell } from '../ui';
import { radius, type } from '../theme';
import { APP_NAME, SUPPORT_WHATSAPP } from '../config';

export default function LoginScreen() {
  const { colors, t, lang, setLang } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [kb, setKb] = useState(false); // keyboard is open

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  const forgot = () => {
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 7) return Alert.alert(t('forgotTitle'), t('forgotNeedPhone'));
    const text = t('forgotMsg', { phone: digits });
    if (!SUPPORT_WHATSAPP) return Alert.alert(t('resetTitle'), t('resetNoSupport'));
    Alert.alert(t('resetTitle'), t('resetAsk'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('openWhatsApp'), onPress: () => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`) },
    ]);
  };

  const submit = async () => {
    const digits = phone.replace(/[^0-9]/g, '');
    if (mode === 'signup' && name.trim().length < 2) return Alert.alert(t('nameTitle'), t('nameMsg'));
    if (digits.length < 7) return Alert.alert(t('phoneNumber'), t('phoneMsg'));
    if (password.length < 6) return Alert.alert(t('password'), t('pwMsg'));

    setBusy(true);
    try {
      if (mode === 'signup') await signUp(name, phone, password);
      else await signIn(phone, password);
    } catch (e) {
      const m = String(e?.message || '').toLowerCase();
      let msg = t('errGeneric');
      if (m.includes('already registered')) msg = t('errExists');
      else if (m.includes('invalid login')) msg = t('errWrong');
      else if (m.includes('confirm email')) msg = t('errSetup');
      else if (m.includes('network') || m.includes('fetch')) msg = t('errNet');
      Alert.alert(t('couldNotContinue'), msg);
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <View>
      <View style={s.langRow}>
        {[['en', 'English'], ['so', 'Soomaali']].map(([k, label]) => (
          <TouchableOpacity key={k} onPress={() => setLang(k)} style={[s.langBtn, lang === k && s.langOn]} hitSlop={6}>
            <Text style={[s.langText, lang === k && { color: colors.onAccent }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {!kb && (
        <View style={s.brand}>
          <View style={s.logo}>
            <Ionicons name="bicycle" size={40} color={colors.onAccent} />
          </View>
          <Text style={s.title}>{APP_NAME}</Text>
          <Text style={s.tagline}>{t('tagline')}</Text>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.header }} behavior="padding">
      <Shell header={header} headStyle={{ paddingBottom: kb ? 14 : 30 }}>
        <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.tabs}>
            {[
              ['login', t('logIn')],
              ['signup', t('createAccount')],
            ].map(([key, label]) => (
              <TouchableOpacity key={key} onPress={() => setMode(key)} style={s.tab} activeOpacity={0.85}>
                <Text style={[s.tabText, mode === key && s.tabTextOn]}>{label}</Text>
                <View style={[s.tabBar, mode === key && { backgroundColor: colors.orange }]} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ gap: 12, marginTop: 22 }}>
            {mode === 'signup' && <Field icon="person-outline" placeholder={t('yourName')} value={name} onChangeText={setName} />}
            <Field icon="call-outline" placeholder={t('phoneNumber')} keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
            <View>
              <Field
                icon="lock-closed-outline"
                placeholder={t('password')}
                secureTextEntry={!showPw}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPw(!showPw)} style={s.eye} hitSlop={10}>
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
          </View>

          <Button title={mode === 'signup' ? t('createAccount') : t('logIn')} onPress={submit} loading={busy} style={{ marginTop: 22 }} />

          <View style={s.orRow}>
            <View style={s.orLine} />
            <Text style={s.orText}>{t('or')}</Text>
            <View style={s.orLine} />
          </View>
          {[['logo-google', t('contGoogle'), '#ea4335'], ['logo-apple', t('contApple'), colors.text]].map(([ic, label, col]) => (
            <TouchableOpacity key={ic} style={s.social} activeOpacity={0.85} onPress={() => Alert.alert(label, t('soonMsg'))}>
              <Ionicons name={ic} size={20} color={col} />
              <Text style={s.socialText}>{label}</Text>
            </TouchableOpacity>
          ))}

          {mode === 'login' && (
            <TouchableOpacity onPress={forgot} style={s.forgot} hitSlop={8}>
              <Text style={s.link}>{t('forgotPassword')}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </Shell>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    langRow: { flexDirection: 'row', alignSelf: 'flex-end', gap: 8, marginBottom: 6 },
    langBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.headerChip },
    langOn: { backgroundColor: colors.orange },
    langText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
    brand: { alignItems: 'center', marginTop: 8 },
    logo: {
      width: 84,
      height: 84,
      borderRadius: 26,
      backgroundColor: colors.orange,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: { ...type.title, color: colors.headerText },
    tagline: { color: colors.headerMuted, marginTop: 4, fontSize: 15 },
    form: { padding: 22, paddingTop: 20, paddingBottom: 30 },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
    tab: { flex: 1, alignItems: 'center', paddingTop: 8 },
    tabText: { color: colors.muted, fontWeight: '700', fontSize: 16, paddingBottom: 10 },
    tabTextOn: { color: colors.text },
    tabBar: { height: 3, alignSelf: 'stretch', borderRadius: 3, backgroundColor: 'transparent' },
    eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
    orRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, marginBottom: 4 },
    orLine: { flex: 1, height: 1, backgroundColor: colors.border },
    orText: { color: colors.muted, fontSize: 13 },
    social: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginTop: 10 },
    socialText: { color: colors.text, fontWeight: '700', fontSize: 15 },
    forgot: { alignSelf: 'center', marginTop: 16 },
    link: { color: colors.orangeText, fontWeight: '700', fontSize: 15 },
  });
