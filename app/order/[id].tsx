import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, CheckCircle2, Circle, Upload } from 'lucide-react-native';
import { api, errMsg } from '@/services/api';
import { Badge, Body, Button, Card, ErrorState, H1, H2, Img, Loading, Screen } from '@/components/ui';
import { ORDER_STEPS, STATUS_LABEL, colors, fonts } from '@/constants/theme';
import { naira, timeOf } from '@/utils/format';
import { statusTone } from '../(tabs)/orders';

export default function OrderDetail() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>(); const qc = useQueryClient(); const [uploadingProof, setUploadingProof] = useState(false);
  const { data: o, isLoading, isError, refetch } = useQuery({ queryKey: ['order', id], queryFn: async () => (await api.get(`/orders/${id}`)).data });
  const cancel = useMutation({ mutationFn: async () => api.post(`/orders/mine/${id}/cancel`), onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', id] }); qc.invalidateQueries({ queryKey: ['orders'] }); }, onError: (e) => Alert.alert('Cannot cancel', errMsg(e)) });
  const reorder = useMutation({
    mutationFn: async () => { for (const i of o.items) if (i.productId) await api.post('/cart/items', { productId: i.productId, quantity: i.quantity }).catch(() => undefined); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); router.push('/(tabs)/cart'); },
  });
  const replaceProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
    if (result.canceled) return;
    const asset = result.assets[0];
    const form = new FormData();
    form.append('file', { uri: asset.uri, name: asset.fileName ?? 'payment-receipt.jpg', type: asset.mimeType ?? 'image/jpeg' } as any);
    setUploadingProof(true);
    try {
      const { data } = await api.post('/uploads/image', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      await api.patch(`/orders/mine/${id}/payment-proof`, { paymentProofUrl: data.url });
      await qc.invalidateQueries({ queryKey: ['order', id] });
      await qc.invalidateQueries({ queryKey: ['orders'] });
    } catch (e) {
      Alert.alert('Could not upload receipt', errMsg(e));
    } finally {
      setUploadingProof(false);
    }
  };
  if (isLoading) return <Loading />;
  if (isError || !o) return <ErrorState onRetry={refetch} />;
  const failed = o.status === 'REJECTED' || o.status === 'CANCELLED';
  const steps = ORDER_STEPS.filter((s) => (o.fulfillment === 'PICKUP' ? s !== 'OUT_FOR_DELIVERY' : s !== 'READY_FOR_PICKUP'));
  const reached = (s: string) => o.history.some((h: any) => h.status === s);
  return (
    <Screen>
      <Pressable onPress={() => (placed ? router.replace('/(tabs)/orders') : router.back())} hitSlop={10} accessibilityLabel="Back" style={{ marginBottom: 12 }}><ArrowLeft size={24} color={colors.deep} /></Pressable>
      {placed && <Card style={{ alignItems: 'center', gap: 6, marginBottom: 16, backgroundColor: colors.successTint, borderColor: colors.success }}><CheckCircle2 size={40} color={colors.success} /><H2>Order placed!</H2><Body muted style={{ textAlign: 'center' }}>Your receipt is awaiting restaurant verification before preparation begins.</Body></Card>}
      <Body muted style={{ fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' }}>Order code</Body>
      <H1 style={{ fontSize: 26 }}>{o.orderNumber}</H1>
      <View style={{ marginVertical: 8, flexDirection: 'row', gap: 8 }}><Badge text={STATUS_LABEL[o.status]} tone={statusTone(o.status)} /><Badge text={o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'} tone="muted" /></View>
      {failed && !!o.statusReason && <Card style={{ backgroundColor: colors.errorTint, borderColor: colors.error, marginBottom: 14 }}><Text style={{ color: colors.error, fontFamily: fonts.medium }}>Reason: {o.statusReason}</Text></Card>}
      <Card style={{ marginBottom: 12, gap: 8 }}>
        <H2 style={{ fontSize: 17 }}>Payment: {String(o.paymentStatus ?? 'APPROVED').replaceAll('_', ' ')}</H2>
        {o.paymentStatus === 'UNDER_REVIEW' && <Body muted>Your transfer receipt is being checked. We’ll update you when the restaurant responds.</Body>}
        {o.paymentStatus === 'REJECTED' && <>
          <Body style={{ color: colors.error }}>Receipt not approved: {o.paymentReviewNote || 'Please upload a clearer or correct transfer receipt.'}</Body>
          <Button title="Upload a new receipt" variant="outline" loading={uploadingProof} disabled={uploadingProof} onPress={replaceProof} icon={<Upload size={18} color={colors.primary} />} />
        </>}
        {o.paymentProofUrl && <Img uri={o.paymentProofUrl} style={{ width: '100%', height: 150, borderRadius: 12 }} />}
      </Card>
      {!failed && (
        <Card style={{ marginVertical: 12 }}>
          {steps.map((s, k) => { const done = reached(s); const h = o.history.find((x: any) => x.status === s); return (
            <View key={s} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ alignItems: 'center' }}>{done ? <CheckCircle2 size={22} color={colors.success} /> : <Circle size={22} color={colors.border} />}{k < steps.length - 1 && <View style={{ width: 2, flex: 1, minHeight: 22, backgroundColor: done ? colors.success : colors.border }} />}</View>
              <View style={{ paddingBottom: 14 }}><Text style={{ fontFamily: done ? fonts.semibold : fonts.body, color: done ? colors.text : colors.muted }}>{STATUS_LABEL[s]}</Text>{h && <Body muted style={{ fontSize: 12 }}>{timeOf(h.createdAt)}</Body>}</View>
            </View>); })}
        </Card>)}
      <Card style={{ gap: 8, marginTop: 4 }}>
        {o.items.map((i: any) => <View key={i.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body style={{ flex: 1 }}>{i.quantity}× {i.productName}{i.variationName ? ` (${i.variationName})` : ''}</Body><Body>{naira(i.lineTotal)}</Body></View>{!!i.extrasSnapshot?.length && <Body muted style={{ fontSize: 12 }}>+ {i.extrasSnapshot.map((e: any) => e.name).join(', ')}</Body>}</View>)}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Subtotal</Body><Body>{naira(o.subtotal)}</Body></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Delivery fee</Body><Body>{naira(o.deliveryFee)}</Body></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.bold }}>Total</Text><Text style={{ fontFamily: fonts.bold, color: colors.primary }}>{naira(o.total)}</Text></View>
        {o.fulfillment === 'DELIVERY' && <Body muted style={{ marginTop: 6 }}>Deliver to: {o.deliveryAddress}</Body>}
        {!!o.delivery?.driver && <Body muted>Rider: {o.delivery.driver.fullName} · {o.delivery.driver.phone}</Body>}
      </Card>
      <View style={{ gap: 10, marginTop: 20 }}>
        {o.status === 'PENDING' && <Button title="Cancel Order" variant="outline" loading={cancel.isPending} onPress={() => Alert.alert('Cancel order?', 'This cannot be undone.', [{ text: 'Keep order' }, { text: 'Cancel order', style: 'destructive', onPress: () => cancel.mutate() }])} />}
        <Button title="Reorder" variant={o.status === 'PENDING' ? 'ghost' : 'primary'} loading={reorder.isPending} onPress={() => reorder.mutate()} />
        <Button title="Contact restaurant" variant="outline" onPress={() => router.push('/(tabs)/chat')} />
      </View>
    </Screen>
  );
}
