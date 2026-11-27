import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useCategories, useFavorites, useProducts, useQuickAdd, useToggleFavorite } from '@/services/hooks';
import { Empty, ErrorState, H1, Loading, Screen } from '@/components/ui';
import { ProductTile } from '@/components/ProductCard';
import { CartButton } from './_layout';
import { colors, fonts } from '@/constants/theme';

const FILTERS: [string, string][] = [['Available', 'available'], ['Popular', 'popular'], ['Featured', 'featured'], ['Price up', 'price_asc'], ['Price down', 'price_desc']];

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: on ? colors.primary : colors.surface, borderWidth: 1, borderColor: on ? colors.primary : colors.border, justifyContent: 'center' }}>
    <Text style={{ color: on ? colors.charcoal : colors.text, fontFamily: fonts.medium, fontSize: 13 }}>{label}</Text>
  </Pressable>
);

const MenuSearch = React.memo(function MenuSearch({ onSearch }: { onSearch: (value: string) => void }) {
  const [value, setValue] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => onSearch(value.trim()), 240);
    return () => clearTimeout(timer);
  }, [onSearch, value]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginTop: 10 }}>
      <Search size={20} color={colors.muted} />
      <TextInput value={value} onChangeText={setValue} placeholder="Search the menu" placeholderTextColor={colors.muted} accessibilityLabel="Search the menu" style={{ flex: 1, height: 48, marginLeft: 10, fontFamily: fonts.body, color: colors.text }} />
    </View>
  );
});

export default function Menu() {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const [q, setQ] = useState('');
  const updateSearch = useCallback((value: string) => setQ(value), []);
  const [cat, setCat] = useState<string | undefined>(params.categoryId);
  const [sort, setSort] = useState<string | undefined>();
  const [only, setOnly] = useState<'available' | 'popular' | 'featured' | undefined>();
  useEffect(() => { if (params.categoryId) setCat(params.categoryId); }, [params.categoryId]);
  const cats = useCategories();
  const products = useProducts({ q: q || undefined, categoryId: cat, sort, available: only === 'available' ? 'true' : undefined, popular: only === 'popular' ? 'true' : undefined, featured: only === 'featured' ? 'true' : undefined });
  const favs = useFavorites();
  const toggle = useToggleFavorite();
  const quickAdd = useQuickAdd();
  const favIds = useMemo(() => new Set(favs.data?.map((f) => f.product.id)), [favs.data]);
  const categoryOptions = useMemo(() => [{ id: undefined, name: 'All' }, ...(cats.data ?? [])] as { id?: string; name: string }[], [cats.data]);

  return (
    <Screen scroll={false} padded={false}>
      <View style={{ padding: 20, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><H1>Menu</H1><CartButton /></View>
        <MenuSearch onSearch={updateSearch} />
      </View>
      <View style={{ height: 44 }}><FlatList horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }} data={categoryOptions} keyExtractor={(c) => c.id ?? 'all'}
        renderItem={({ item }) => <Chip label={item.name} on={cat === item.id} onPress={() => setCat(item.id)} />} /></View>
      <View style={{ height: 44 }}><FlatList horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        data={FILTERS} keyExtractor={(x) => x[1]}
        renderItem={({ item: [label, key] }) => {
          const isSort = key.startsWith('price');
          const on = isSort ? sort === key : only === key;
          return <Chip label={label} on={on} onPress={() => (isSort ? setSort(on ? undefined : key) : setOnly(on ? undefined : (key as 'available' | 'popular' | 'featured')))} />;
        }} /></View>
      {products.isLoading ? <Loading /> : products.isError ? <ErrorState onRetry={products.refetch} /> : (
        <FlatList data={products.data} numColumns={2} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} columnWrapperStyle={{ gap: 14 }}
          ListEmptyComponent={<Empty title="Nothing found" hint="Try a different search or filter." />} onRefresh={products.refetch} refreshing={products.isRefetching}
          renderItem={({ item }) => <ProductTile p={item} fav={favIds.has(item.id)} onFavorite={toggle.mutate} onQuickAdd={quickAdd} />} />)}
    </Screen>
  );
}
