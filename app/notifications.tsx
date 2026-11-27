import React from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react-native';
import { api } from '@/services/api';
import { Body, Card, Empty, H2, Loading, Screen } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { dateOf, timeOf } from '@/utils/format';

export default function Notifications() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['notifications'], queryFn: async () => (await api.get('/notifications')).data as any[] });
  const readAll = useMutation({ mutationFn: async () => api.patch('/notifications/read-all'), onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['notifications', 'count'] }); } });
  React.useEffect(() => { if (data?.some((n) => !n.readAt)) readAll.mutate(); /* eslint-disable-next-line */ }, [data?.length]);
  return (
    <Screen scroll={false} padded={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20 }}><Pressable onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>Notifications</H2></View>
      {isLoading ? <Loading /> : <FlatList data={data} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 20, gap: 10 }} ListEmptyComponent={<Empty title="You're all caught up" />}
        renderItem={({ item: n }) => (
          <Card onPress={() => n.data?.orderId && router.push({ pathname: '/order/[id]', params: { id: n.data.orderId } })} style={{ gap: 4, borderLeftWidth: n.readAt ? 0 : 3, borderLeftColor: colors.primary }}>
            <Text style={{ fontFamily: fonts.semibold, color: colors.deep }}>{n.title}</Text><Body>{n.body}</Body><Body muted style={{ fontSize: 11 }}>{dateOf(n.createdAt)} · {timeOf(n.createdAt)}</Body></Card>)} />}
    </Screen>
  );
}
