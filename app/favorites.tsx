import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useFavorites, useQuickAdd, useToggleFavorite } from '@/services/hooks';
import { Empty, H2, Loading, Screen } from '@/components/ui';
import { ProductTile } from '@/components/ProductCard';
import { colors } from '@/constants/theme';

export default function Favorites() {
  const { data, isLoading } = useFavorites(); const toggle = useToggleFavorite(); const add = useQuickAdd();
  return (
    <Screen scroll={false} padded={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20 }}><Pressable onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>Favourite food</H2></View>
      {isLoading ? <Loading /> : <FlatList data={data} numColumns={2} keyExtractor={(f) => f.product.id} contentContainerStyle={{ padding: 20, gap: 14 }} columnWrapperStyle={{ gap: 14 }} ListEmptyComponent={<Empty title="No favourites yet" hint="Tap the heart on any dish to save it." />}
        renderItem={({ item }) => <ProductTile p={item.product} fav onFavorite={toggle.mutate} onQuickAdd={add} />} />}
    </Screen>
  );
}
