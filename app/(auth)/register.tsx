import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { AtSign, LockKeyhole, Phone, UserRound } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { Body, Button, Field, H2, Screen } from '@/components/ui';
import { AuthHeader } from '@/components/AuthHeader';
import { colors, fonts, radius, shadows, spacing } from '@/constants/theme';

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number (digits only)'),
  password: z.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/, '8+ characters with upper, lower case and a number'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export default function Register() {
  const { control, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: '', email: '', phone: '', password: '', confirm: '' } });
  const signIn = useAuth((s) => s.signIn);
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const submit = handleSubmit(async ({ confirm, ...v }) => {
    setLoading(true); setError('');
    try { await signIn((await api.post('/auth/register', v)).data); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  });
  return (
    <Screen keyboard>
      <View style={{ gap: spacing.md }}>
        <AuthHeader eyebrow="Good food, gathered" title={'Make yourself\nat home.'} description="Create your account for a smoother way to order and stay up to date." />
        <View style={{ marginTop: -22, padding: 20, backgroundColor: colors.surface, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.border, ...shadows.card }}>
          <H2 style={{ marginBottom: 3 }}>Create account</H2>
          <Body muted style={{ marginBottom: 18 }}>A few details and you’re all set.</Body>
          <Field control={control} name="fullName" label="Full name" error={errors.fullName?.message} placeholder="Your name" leftIcon={<UserRound size={18} color={colors.muted} />} />
          <Field control={control} name="email" label="Email address" autoCapitalize="none" keyboardType="email-address" error={errors.email?.message} placeholder="you@example.com" leftIcon={<AtSign size={18} color={colors.muted} />} />
          <Field control={control} name="phone" label="Phone number" keyboardType="phone-pad" error={errors.phone?.message} placeholder="08012345678" leftIcon={<Phone size={18} color={colors.muted} />} />
          <Field control={control} name="password" label="Password" secure error={errors.password?.message} leftIcon={<LockKeyhole size={18} color={colors.muted} />} />
          <Field control={control} name="confirm" label="Confirm password" secure error={errors.confirm?.message} leftIcon={<LockKeyhole size={18} color={colors.muted} />} />
          {!!error && <View accessibilityRole="alert" style={{ backgroundColor: colors.errorTint, borderRadius: radius.sm, padding: 12, marginBottom: spacing.md }}><Text style={{ color: colors.error, fontFamily: fonts.medium, lineHeight: 19 }}>{error}</Text></View>}
          <Button title="Create account" onPress={submit} loading={loading} size="large" />
        </View>
        <Link href="/(auth)/login" asChild><Pressable style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}><Body muted>Already have an account? <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Sign in</Text></Body></Pressable></Link>
      </View>
    </Screen>
  );
}
