import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { api, errMsg } from '@/services/api';
import { Badge, Body, Button, Card, Empty, Field, H2, Loading, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function Addresses() {
  const qc = useQueryClient(); const [adding, setAdding] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ['addresses'], queryFn: async () => (await api.get('/users/me/addresses')).data as any[] });
  const { control, handleSubmit, reset } = useForm({ defaultValues: { label: '', line1: '', city: '', landmark: '' } });
  const add = useMutation({ mutationFn: async (v: any) => api.post('/users/me/addresses', { ...v, isDefault: !data?.length }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['addresses'] }); reset(); setAdding(false); }, onError: (e) => Alert.alert('Error', errMsg(e)) });
  const del = useMutation({ mutationFn: async (id: string) => api.delete(`/users/me/addresses/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }) });
  return (
    <Screen keyboard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 }}><Pressable onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>Saved addresses</H2></View>
      {isLoading ? <Loading /> : !data?.length && !adding ? <Empty title="No saved addresses" /> : data?.map((a) => (
        <Card key={a.id} style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 2 }}><H2 style={{ fontSize: 16 }}>{a.label}</H2><Body>{a.line1}, {a.city}</Body>{!!a.landmark && <Body muted>Near {a.landmark}</Body>}{a.isDefault && <Badge text="Default" tone="success" />}</View>
          <Pressable onPress={() => Alert.alert('Delete address?', undefined, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => del.mutate(a.id) }])}><Trash2 size={18} color={colors.error} /></Pressable>
        </Card>))}
      {adding ? (<View style={{ marginTop: 8 }}>
        <Field control={control} name="label" label="Label" placeholder="Home, Work…" /><Field control={control} name="line1" label="Street address" /><Field control={control} name="city" label="City" /><Field control={control} name="landmark" label="Landmark (optional)" />
        <Button title="Save address" loading={add.isPending} onPress={handleSubmit((v) => add.mutate(v))} /><Button title="Cancel" variant="ghost" onPress={() => setAdding(false)} style={{ marginTop: 8 }} /></View>)
        : <Button title="Add new address" variant="outline" onPress={() => setAdding(true)} />}
    </Screen>
  );
}
