import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Bike, CheckCircle2, Store, Upload } from 'lucide-react-native';
import { api, errMsg } from '@/services/api';
import { useCart, useRestaurant } from '@/services/hooks';
import { useAuth } from '@/store/auth';
import { Body, Button, Card, Field, H2, Img, Loading, Screen } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { naira } from '@/utils/format';

export default function Checkout() {
  const user = useAuth((s) => s.user); const { data: cart, isLoading } = useCart(); const rest = useRestaurant(); const qc = useQueryClient();
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: async () => (await api.get('/users/me/addresses')).data as any[] });
  const s = rest.data?.restaurant?.settings;
  const [mode, setMode] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const { control, handleSubmit, setValue, watch } = useForm({ defaultValues: { customerName: user?.fullName ?? '', customerPhone: user?.phone ?? '', deliveryAddress: '', deliveryInstructions: '', notes: '' } });
  const place = useMutation({
    mutationFn: async (v: any) => (await api.post('/orders', { ...v, fulfillment: mode, paymentProofUrl: proofUrl })).data,
    onSuccess: (order) => { qc.invalidateQueries({ queryKey: ['cart'] }); qc.invalidateQueries({ queryKey: ['orders'] }); router.replace({ pathname: '/order/[id]', params: { id: order.id, placed: '1' } }); },
    onError: (e) => Alert.alert('Could not place order', errMsg(e)),
  });
  const chooseProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
    if (result.canceled) return;
    const asset = result.assets[0];
    const file = { uri: asset.uri, name: asset.fileName ?? 'payment-receipt.jpg', type: asset.mimeType ?? 'image/jpeg' };
    const data = new FormData();
    data.append('file', file as any);
    setUploadingProof(true);
    try {
      const { data: uploaded } = await api.post('/uploads/image', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProofUrl(uploaded.url);
    } catch (e) {
      Alert.alert('Receipt upload failed', errMsg(e));
    } finally {
      setUploadingProof(false);
    }
  };
  if (isLoading || rest.isLoading) return <Loading />;
  const fee = mode === 'DELIVERY' ? Number(s?.deliveryFee ?? 0) : 0;
  const subtotal = Number(cart?.subtotal ?? 0); const total = subtotal + fee;
  const closed = s && s.status !== 'OPEN';
  const Opt = ({ m, label, Icon, off }: { m: 'DELIVERY' | 'PICKUP'; label: string; Icon: any; off?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === m, disabled: off }} disabled={off} onPress={() => setMode(m)} style={{ flex: 1, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: mode === m ? colors.primary : colors.border, backgroundColor: mode === m ? colors.primaryTint : colors.surface, alignItems: 'center', gap: 6, opacity: off ? 0.4 : 1 }}>
      <Icon size={22} color={colors.primary} /><Text style={{ fontFamily: fonts.semibold, color: colors.deep }}>{label}</Text>{off && <Text style={{ fontSize: 11, color: colors.muted }}>Unavailable</Text>}</Pressable>);
  return (
    <Screen keyboard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}><Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back"><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>Checkout</H2></View>
      {closed && <Card style={{ marginBottom: 14, backgroundColor: colors.errorTint, borderColor: colors.error }}><Text style={{ color: colors.error, fontFamily: fonts.medium }}>{s?.statusMessage || 'The restaurant is not accepting orders right now.'}</Text></Card>}
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
        <Opt m="DELIVERY" label="Delivery" Icon={Bike} off={s?.deliveryEnabled === false} /><Opt m="PICKUP" label="Pickup" Icon={Store} off={s?.pickupEnabled === false} />
      </View>
      <Field control={control} name="customerName" label="Name" />
      <Field control={control} name="customerPhone" label="Phone number" keyboardType="phone-pad" />
      {mode === 'DELIVERY' && (<>
        {!!addresses.data?.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>{addresses.data.map((a) => (
          <Pressable key={a.id} onPress={() => setValue('deliveryAddress', `${a.line1}, ${a.city}${a.landmark ? ` (near ${a.landmark})` : ''}`)} style={{ paddingHorizontal: 12, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.primary, justifyContent: 'center' }}><Text style={{ color: colors.primary, fontFamily: fonts.medium, fontSize: 12 }}>{a.label}</Text></Pressable>))}</View>}
        <Field control={control} name="deliveryAddress" label="Delivery address" multiline />
        <Field control={control} name="deliveryInstructions" label="Delivery instructions (optional)" />
      </>)}
      <Field control={control} name="notes" label="Order notes (optional)" />
      <Card style={{ marginVertical: 8, gap: 8 }}>
        <H2 style={{ fontSize: 17 }}>Pay by bank transfer</H2>
        {s?.paymentBankName && s?.paymentAccountName && s?.paymentAccountNumber ? <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Body muted>Bank</Body><Body style={{ flex: 1, textAlign: 'right' }}>{s.paymentBankName}</Body></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Body muted>Account name</Body><Body style={{ flex: 1, textAlign: 'right' }}>{s.paymentAccountName}</Body></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Body muted>Account number</Body><Text selectable style={{ color: colors.deep, fontFamily: fonts.bold }}>{s.paymentAccountNumber}</Text></View>
          <Body muted style={{ fontSize: 12, marginTop: 4 }}>Transfer the order total, then attach your receipt. We’ll confirm payment before preparing your order.</Body>
        </> : <Body style={{ color: colors.error }}>Bank transfer details are not available yet. Please contact the restaurant before placing your order.</Body>}
      </Card>
      <Card style={{ marginBottom: 8, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {proofUrl ? <CheckCircle2 size={20} color={colors.success} /> : <Upload size={20} color={colors.primary} />}
          <View style={{ flex: 1 }}><Text style={{ color: colors.deep, fontFamily: fonts.semibold }}>Payment receipt</Text><Body muted style={{ fontSize: 12 }}>{proofUrl ? 'Receipt attached for review' : 'Upload an image of your transfer receipt'}</Body></View>
        </View>
        {proofUrl && <Img uri={proofUrl} style={{ width: '100%', height: 150, borderRadius: 12 }} />}
        <Button title={proofUrl ? 'Choose a different receipt' : 'Upload receipt'} variant="outline" loading={uploadingProof} disabled={uploadingProof} onPress={chooseProof} />
      </Card>
      <Card style={{ marginVertical: 8, gap: 8 }}>
        {cart?.items.map((i: any) => <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body style={{ flex: 1 }}>{i.quantity}× {i.name}</Body><Body>{naira(i.lineTotal)}</Body></View>)}
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Subtotal</Body><Body>{naira(subtotal)}</Body></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>Delivery fee</Body><Body>{naira(fee)}</Body></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.bold, fontSize: 16 }}>Total</Text><Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.primary }}>{naira(total)}</Text></View>
      </Card>
      <Body muted style={{ fontSize: 12, marginBottom: 16 }}>Your order will remain unaccepted until the restaurant verifies your receipt.</Body>
      <Button title="Place Order" loading={place.isPending} disabled={!!closed || !cart?.items.length || !proofUrl || uploadingProof || !s?.paymentBankName || !s?.paymentAccountName || !s?.paymentAccountNumber} onPress={handleSubmit((v) => place.mutate(v))} />
    </Screen>
  );
}
