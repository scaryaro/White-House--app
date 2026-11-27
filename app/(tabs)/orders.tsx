import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Badge, Body, Card, Empty, ErrorState, H1, Loading, Screen } from '@/components/ui';
import { colors, fonts, STATUS_LABEL } from '@/constants/theme';
import { dateOf, naira } from '@/utils/format';

export const statusTone = (s: string) => (s === 'DELIVERED' ? 'success' : s === 'REJECTED' || s === 'CANCELLED' ? 'error' : 'primary') as 'success' | 'error' | 'primary';

export default function Orders() {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['orders'], queryFn: async () => (await api.get('/orders/mine')).data as any[] });
  return (
    <Screen scroll={false} padded={false}>
      <View style={{ padding: 20, paddingBottom: 8 }}><H1>My Orders</H1></View>
      {isLoading ? <Loading /> : isError ? <ErrorState onRetry={refetch} /> : (
        <FlatList data={data} keyExtractor={(o) => o.id} contentContainerStyle={{ padding: 20, gap: 12 }} onRefresh={refetch} refreshing={isRefetching}
          ListEmptyComponent={<Empty title="No orders yet" hint="Your orders will show up here." />}
          renderItem={({ item: o }) => (
            <Card onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ fontFamily: fonts.bold, color: colors.deep }}>{o.orderNumber}</Text><Badge text={STATUS_LABEL[o.status]} tone={statusTone(o.status)} /></View>
              <Body muted numberOfLines={1}>{o.items.map((i: any) => `${i.quantity}× ${i.productName}`).join(', ')}</Body>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body muted>{dateOf(o.createdAt)}</Body><Text style={{ fontFamily: fonts.bold, color: colors.primary }}>{naira(o.total)}</Text></View>
            </Card>)} />)}
    </Screen>
  );
}
