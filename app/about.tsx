import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useRestaurant } from '@/services/hooks';
import { Body, Card, H2, Loading, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function About() {
  const { data, isLoading } = useRestaurant();
  if (isLoading) return <Loading />;
  const r = data?.restaurant;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 }}><Pressable onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>About {r?.name ?? 'White House'}</H2></View>
      <Body>{r?.description}</Body>
      <Card style={{ marginTop: 16, gap: 6 }}>{!!r?.address && <Body>📍 {r.address}</Body>}{!!r?.phone && <Body>☎ {r.phone}</Body>}{!!r?.email && <Body>✉ {r.email}</Body>}<Body muted>Hours: {r?.settings?.openingTime} – {r?.settings?.closingTime}</Body></Card>
      {!!data?.faqs?.length && <><H2 style={{ marginTop: 24, marginBottom: 10 }}>FAQs</H2>{data.faqs.map((f: any) => <Card key={f.id} style={{ marginBottom: 10 }}><H2 style={{ fontSize: 15 }}>{f.question}</H2><Body muted style={{ marginTop: 4 }}>{f.answer}</Body></Card>)}</>}
      <H2 style={{ marginTop: 24, marginBottom: 8 }}>Terms and privacy</H2>
      <Body muted>Placeholder: replace with your real Terms of Service and Privacy Policy. We store your name, contact details, addresses and order history to fulfil your orders. No card or payment details are collected in this app.</Body>
    </Screen>
  );
}
