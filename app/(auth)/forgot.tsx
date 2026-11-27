import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { api, errMsg } from '@/services/api';
import { Body, Button, Field, H1, Screen } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';

export default function Forgot() {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const a = useForm({ defaultValues: { email: '' } });
  const b = useForm({ defaultValues: { token: '', password: '' } });
  const send = a.handleSubmit(async (v) => {
    setLoading(true); setError('');
    try { await api.post('/auth/forgot-password', v); setStep('reset'); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  });
  const reset = b.handleSubmit(async (v) => {
    setLoading(true); setError('');
    try { await api.post('/auth/reset-password', v); Alert.alert('Password updated', 'You can now sign in.'); router.replace('/(auth)/login'); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  });
  return (
    <Screen keyboard>
      <H1 style={{ marginTop: 40 }}>Reset password</H1>
      {step === 'email' ? (<>
        <Body muted style={{ marginTop: 6, marginBottom: 24 }}>Enter your email and we'll send you a reset code.</Body>
        <Field control={a.control} name="email" label="Email address" autoCapitalize="none" keyboardType="email-address" />
        {!!error && <Text style={{ color: colors.error, fontFamily: fonts.body, marginBottom: 10 }}>{error}</Text>}
        <Button title="Send reset code" onPress={send} loading={loading} />
      </>) : (<>
        <Body muted style={{ marginTop: 6, marginBottom: 24 }}>Paste the code from your email (valid for 1 hour) and choose a new password.</Body>
        <Field control={b.control} name="token" label="Reset code" autoCapitalize="none" />
        <Field control={b.control} name="password" label="New password" secure />
        {!!error && <Text style={{ color: colors.error, fontFamily: fonts.body, marginBottom: 10 }}>{error}</Text>}
        <Button title="Update password" onPress={reset} loading={loading} />
      </>)}
      <Button title="Back to login" variant="ghost" onPress={() => router.replace('/(auth)/login')} style={{ marginTop: 12 }} />
    </Screen>
  );
}
