import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { AtSign, LockKeyhole } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { Body, Button, Field, H2, Screen } from '@/components/ui';
import { AuthHeader } from '@/components/AuthHeader';
import { colors, fonts, radius, shadows, spacing } from '@/constants/theme';

const schema = z.object({ identifier: z.string().min(3, 'Enter your email or phone'), password: z.string().min(1, 'Enter your password') });
export default function Login() {
  const { control, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { identifier: '', password: '' } });
  const signIn = useAuth((s) => s.signIn);
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const submit = handleSubmit(async (v) => {
    setLoading(true); setError('');
    try { await signIn((await api.post('/auth/login', v)).data); } catch (e) { setError(e instanceof Error && !('response' in e) ? e.message : errMsg(e)); } finally { setLoading(false); }
  });
  return (
    <Screen keyboard>
      <View style={{ gap: spacing.md }}>
        <AuthHeader eyebrow="Your table is ready" title={'Good to have\nyou back.'} description="Sign in to discover your favourites and keep your orders close." />
        <View style={{ marginTop: -22, padding: 20, backgroundColor: colors.surface, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.border, ...shadows.card }}>
          <H2 style={{ marginBottom: 3 }}>Sign in</H2>
          <Body muted style={{ marginBottom: 18 }}>Use your email or phone number to continue.</Body>
          <Field control={control} name="identifier" label="Email or phone number" autoCapitalize="none" keyboardType="email-address" error={errors.identifier?.message} placeholder="you@example.com" leftIcon={<AtSign size={18} color={colors.muted} />} />
          <Field control={control} name="password" label="Password" secure error={errors.password?.message} placeholder="Your password" leftIcon={<LockKeyhole size={18} color={colors.muted} />} />
          {!!error && <View accessibilityRole="alert" style={{ backgroundColor: colors.errorTint, borderRadius: radius.sm, padding: 12, marginBottom: spacing.md }}><Text style={{ color: colors.error, fontFamily: fonts.medium, lineHeight: 19 }}>{error}</Text></View>}
          <Link href="/(auth)/forgot" asChild><Pressable style={{ minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', marginBottom: 12, paddingHorizontal: 2 }}><Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Forgot password?</Text></Pressable></Link>
          <Button title="Sign in" onPress={submit} loading={loading} size="large" />
        </View>
        <Link href="/(auth)/register" asChild><Pressable style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}><Body muted>New to White House? <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Create an account</Text></Body></Pressable></Link>
      </View>
    </Screen>
  );
}
