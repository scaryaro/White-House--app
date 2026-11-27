import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react-native';
import { api, errMsg } from '@/services/api';
import { useCart } from '@/services/hooks';
import { Badge, Body, Button, Card, Empty, ErrorState, H1, Img, Loading, Screen } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { naira } from '@/utils/format';

export default function CartScreen() {
  const { data, isLoading, isError, refetch } = useCart();
  const qc = useQueryClient();
  const upd = useMutation({ mutationFn: async (v: { id: string; quantity: number }) => (await api.patch(`/cart/items/${v.id}`, { quantity: v.quantity })).data, onSuccess: (d) => qc.setQueryData(['cart'], d), onError: (e) => Alert.alert('Error', errMsg(e)) });
  const del = useMutation({ mutationFn: async (id: string) => (await api.delete(`/cart/items/${id}`)).data, onSuccess: (d) => qc.setQueryData(['cart'], d) });
  const blocked = data?.items?.some((i: any) => !i.available);

  return (
    <Screen scroll={false} padded={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.text} /></Pressable>
        <H1 style={{ fontSize: 26 }}>Your Cart</H1>
      </View>
      {isLoading ? <Loading /> : isError ? <ErrorState onRetry={refetch} /> : !data?.items.length ? <Empty title="Your cart is empty" hint="Add something delicious from the menu." /> : (
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1, paddingHorizontal: 20, gap: 12 }}>
            {data.items.map((i: any) => (
              <Card key={i.id} style={{ flexDirection: 'row', gap: 12, opacity: i.available ? 1 : 0.6 }}>
                <Img uri={i.imageUrl} style={{ width: 72, height: 72, borderRadius: 12 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, color: colors.text }}>{i.name}</Text>
                  {!!i.variation && <Body muted style={{ fontSize: 12 }}>{i.variation.name}</Body>}
                  {!!i.extras.length && <Body muted style={{ fontSize: 12 }}>+ {i.extras.map((e: any) => e.name).join(', ')}</Body>}
                  {!!i.instructions && <Body muted style={{ fontSize: 12 }} numberOfLines={1}>Note: {i.instructions}</Body>}
                  {!i.available && <Badge text="No longer available" tone="error" />}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${i.name}`} hitSlop={8} onPress={() => (i.quantity > 1 ? upd.mutate({ id: i.id, quantity: i.quantity - 1 }) : del.mutate(i.id))}><Minus size={18} color={colors.text} /></Pressable>
                      <Text style={{ color: colors.text, fontFamily: fonts.bold }}>{i.quantity}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${i.name}`} hitSlop={8} onPress={() => upd.mutate({ id: i.id, quantity: Math.min(50, i.quantity + 1) })}><Plus size={18} color={colors.text} /></Pressable>
                    </View>
                    <Text style={{ fontFamily: fonts.bold, color: colors.primary }}>{naira(i.lineTotal)}</Text>
                  </View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${i.name}`} hitSlop={10} onPress={() => del.mutate(i.id)}><Trash2 size={18} color={colors.error} /></Pressable>
              </Card>))}
          </View>
          <View style={{ padding: 20, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Subtotal</Body><Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.text }}>{naira(data.subtotal)}</Text></View>
            <Body muted style={{ fontSize: 12 }}>Delivery fee, if any, is added at checkout.</Body>
            <Button title="Proceed to Checkout" disabled={blocked} onPress={() => router.push('/checkout')} />
            {blocked && <Text style={{ color: colors.error, fontFamily: fonts.body, fontSize: 12 }}>Remove unavailable items to continue.</Text>}
          </View>
        </View>)}
    </Screen>
  );
}
