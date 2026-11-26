import React, { useEffect, useMemo, useState } from 'react';
import { useSettings } from '../settings';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../AuthContext';
import { Button, Field } from '../ui';
import { radius, type } from '../theme';
import { APP_NAME, SUPPORT_WHATSAPP } from '../config';

export default function LoginScreen() {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { signIn, signUp } = useAuth();
  const { lang, setLang } = useSettings();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [kb, setKb] = useState(false); // keyboard is open

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  const [busy, setBusy] = useState(false);

  const forgot = () => {
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 7) return Alert.alert(t('forgotTitle'), t('forgotNeedPhone'));
    const text = t('forgotMsg', { phone: digits });
    if (!SUPPORT_WHATSAPP) {
      return Alert.alert(t('resetTitle'), t('resetNoSupport'));
    }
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
      else if (m.includes('confirm email'))
        msg = t('errSetup');
      else if (m.includes('network') || m.includes('fetch')) msg = t('errNet');
      Alert.alert(t('couldNotContinue'), msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={[s.wrap, kb && { paddingBottom: 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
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

          <View style={s.tabs}>
            {[
              ['login', t('logIn')],
              ['signup', t('createAccount')],
            ].map(([key, label]) => (
              <TouchableOpacity
                key={key}
                onPress={() => setMode(key)}
                style={[s.tab, mode === key && s.tabOn]}
                activeOpacity={0.85}
              >
                <Text style={[s.tabText, mode === key && s.tabTextOn]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ gap: 12 }}>
            {mode === 'signup' && (
              <Field icon="person-outline" placeholder={t('yourName')} value={name} onChangeText={setName} />
            )}
            <Field
              icon="call-outline"
              placeholder={t('phoneNumber')}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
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

          {mode === 'login' && (
            <TouchableOpacity onPress={forgot} style={s.forgot} hitSlop={8}>
              <Text style={s.footLink}>{t('forgotPassword')}</Text>
            </TouchableOpacity>
          )}

          <Button
            title={mode === 'signup' ? t('createAccount') : t('logIn')}
            onPress={submit}
            loading={busy}
            style={{ marginTop: mode === 'login' ? 14 : 22 }}
          />

          <Text style={s.foot}>
            {mode === 'login' ? t('newToApp') : t('haveAccount')}
            <Text style={s.footLink} onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? t('createAnAccount') : t('logIn')}
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  langRow: { flexDirection: 'row', alignSelf: 'flex-end', gap: 8, marginBottom: 12 },
  langBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  langOn: { backgroundColor: colors.orange, borderColor: colors.orange },
  langText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  brand: { alignItems: 'center', marginBottom: 32 },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { ...type.title, color: colors.text },
  tagline: { color: colors.muted, marginTop: 4, fontSize: 15 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.surface2 },
  tabText: { color: colors.muted, fontWeight: '700' },
  tabTextOn: { color: colors.text },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  foot: { color: colors.muted, textAlign: 'center', marginTop: 22, fontSize: 14 },
  footLink: { color: colors.orange, fontWeight: '700' },
});
