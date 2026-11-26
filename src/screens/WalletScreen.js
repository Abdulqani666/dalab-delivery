import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Alert } from 'react-native';
import { supabase } from '../supabase';
import { useAuth } from '../AuthContext';
import { useSettings } from '../settings';
import { Button, Card, Pill, Shell } from '../ui';
import { type } from '../theme';
import { money, formatDate } from '../utils';

export default function WalletScreen() {
  const { colors, t } = useSettings();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const { user, isAdmin } = useAuth();
  const [balance, setBalance] = useState(0);
  const [reqs, setReqs] = useState([]);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: p } = await supabase.from('profiles').select('wallet_balance').eq('id', user.id).maybeSingle();
    setBalance(Number(p?.wallet_balance || 0));
    const q = supabase.from('wallet_requests').select('*').order('created_at', { ascending: false }).limit(30);
    const { data } = await (isAdmin ? q : q.eq('user_id', user.id));
    setReqs(data || []);
  }, [user.id, isAdmin]);

  useEffect(() => { load(); }, [load]);

  const send = async () => {
    const n = parseFloat(amount.replace(',', '.'));
    if (!(n > 0)) return;
    setBusy(true);
    const { error } = await supabase.from('wallet_requests').insert({ user_id: user.id, amount: n });
    setBusy(false);
    if (error) return Alert.alert(t('wallet'), t('tryAgain'));
    setAmount('');
    Alert.alert(t('wallet'), t('topUpSent'));
    load();
  };

  const approve = async (id) => {
    const { error } = await supabase.rpc('approve_topup', { p_req: id });
    if (error) Alert.alert(t('wallet'), t('tryAgain'));
    load();
  };

  const header = (
    <View>
      <Text style={s.title}>{t('wallet')}</Text>
      <Text style={s.balLabel}>{t('balance')}</Text>
      <Text style={s.bal}>{money(balance)}</Text>
    </View>
  );

  return (
    <Shell header={header}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.label}>{t('topUp')}</Text>
          <Text style={s.hint}>{t('topUpMsg')}</Text>
          <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={t('amount')} placeholderTextColor={colors.muted} />
          <Button title={t('requestTopUp')} onPress={send} loading={busy} />
        </Card>
        <Card>
          <Text style={s.label}>{t('requests')}</Text>
          {reqs.length === 0 ? <Text style={s.hint}>{t('noRequests')}</Text> : null}
          {reqs.map((r) => (
            <View key={r.id} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.amt}>{money(r.amount)}</Text>
                <Text style={s.hint}>{formatDate(r.created_at, t)}</Text>
              </View>
              {isAdmin && r.status === 'pending' ? (
                <Button title={t('approve')} small onPress={() => approve(r.id)} />
              ) : (
                <Pill label={r.status === 'approved' ? t('approved') : t('pending')} color={r.status === 'approved' ? colors.ok : colors.orange} bg={colors.surface2} />
              )}
            </View>
          ))}
        </Card>
      </ScrollView>
    </Shell>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    title: { ...type.title, color: colors.headerText },
    balLabel: { color: colors.headerMuted, marginTop: 10, fontSize: 14 },
    bal: { color: colors.orange, fontSize: 40, fontWeight: '800' },
    label: { ...type.label, color: colors.muted },
    hint: { color: colors.muted, fontSize: 13, marginTop: 4 },
    input: { color: colors.text, backgroundColor: colors.surface2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 18, marginVertical: 12 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10 },
    amt: { color: colors.text, fontWeight: '800', fontSize: 16 },
  });
