import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/services/api';
import { useAddToCart } from '@/services/hooks';
import { Badge, Body, Button, ErrorState, H1, Img, Loading } from '@/components/ui';
import type { Product } from '@/components/ProductCard';
import { colors, fonts } from '@/constants/theme';
import { naira } from '@/utils/format';

export default function ProductDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, isLoading, isError, refetch } = useQuery({ queryKey: ['product', id], queryFn: async () => (await api.get(`/products/${id}`)).data as Product });
  const [variation, setVariation] = useState<string>(); const [extras, setExtras] = useState<string[]>([]);
  const [qty, setQty] = useState(1); const [note, setNote] = useState('');
  const add = useAddToCart();
  const unit = useMemo(() => {
    if (!p) return 0;
    const v = p.variations.find((x) => x.id === (variation ?? p.variations[0]?.id));
    return Number(p.price) + Number(v?.priceDelta ?? 0) + p.extras.filter((e) => extras.includes(e.id)).reduce((s, e) => s + Number(e.price), 0);
  }, [p, variation, extras]);
  if (isLoading) return <Loading />;
  if (isError || !p) return <ErrorState onRetry={refetch} />;
  const chosen = variation ?? p.variations[0]?.id;
  const submit = () => add.mutate({ productId: p.id, quantity: qty, variationId: chosen, extraIds: extras, instructions: note.trim() || undefined }, { onSuccess: () => router.back() });
  const Row = ({ on, label, price, onPress }: { on: boolean; label: string; price?: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{on && <Check size={14} color={colors.charcoal} />}</View>
      <Text style={{ flex: 1, fontFamily: fonts.medium, color: colors.text }}>{label}</Text>{!!price && <Text style={{ fontFamily: fonts.medium, color: colors.muted }}>{price}</Text>}
    </Pressable>);
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <View><Img uri={p.imageUrl} style={{ width: '100%', aspectRatio: 4 / 3 }} />
          <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 16 }}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={22} color={colors.text} /></Pressable></SafeAreaView></View>
        <View style={{ padding: 20, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>{!!p.category && <Badge text={p.category.name} tone="muted" />}<Badge text={p.isAvailable ? 'Available' : 'Unavailable'} tone={p.isAvailable ? 'success' : 'error'} /></View>
          <H1>{p.name}</H1>
          <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.primary }}>{naira(p.price)}</Text>
          <Body muted style={{ marginTop: 4 }}>{p.description}</Body>
          {!!p.variations.length && (<><Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.deep, marginTop: 18 }}>Choose size</Text>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>{p.variations.map((v) => (
              <Pressable key={v.id} onPress={() => setVariation(v.id)} style={{ paddingHorizontal: 16, height: 44, borderRadius: 12, justifyContent: 'center', backgroundColor: chosen === v.id ? colors.primary : colors.surface, borderWidth: 1, borderColor: chosen === v.id ? colors.primary : colors.border }}>
                <Text style={{ fontFamily: fonts.medium, color: chosen === v.id ? colors.charcoal : colors.text }}>{v.name}{Number(v.priceDelta) ? ` (+${naira(v.priceDelta)})` : ''}</Text></Pressable>))}</View></>)}
          {!!p.extras.length && (<><Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.deep, marginTop: 18 }}>Extras</Text>
            {p.extras.map((e) => <Row key={e.id} on={extras.includes(e.id)} label={e.name} price={`+${naira(e.price)}`} onPress={() => setExtras((x) => (x.includes(e.id) ? x.filter((i) => i !== e.id) : [...x, e.id]))} />)}</>)}
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.deep, marginTop: 18 }}>Special instructions</Text>
          <TextInput value={note} onChangeText={setNote} multiline placeholder="e.g. less pepper, no onions" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, minHeight: 80, textAlignVertical: 'top', fontFamily: fonts.body, color: colors.text }} />
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable accessibilityLabel="Decrease" onPress={() => setQty((q) => Math.max(1, q - 1))} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Minus size={18} color={colors.deep} /></Pressable>
            <Text style={{ fontFamily: fonts.bold, fontSize: 17, minWidth: 20, textAlign: 'center' }}>{qty}</Text>
            <Pressable accessibilityLabel="Increase" onPress={() => setQty((q) => Math.min(50, q + 1))} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={colors.deep} /></Pressable>
          </View>
          <Button style={{ flex: 1 }} title={p.isAvailable ? `Add · ${naira(unit * qty)}` : 'Unavailable'} disabled={!p.isAvailable} loading={add.isPending} onPress={submit} />
        </View>
      </SafeAreaView>
    </View>
  );
}
