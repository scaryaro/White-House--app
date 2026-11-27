import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Bell, ChevronRight, Coffee, Drumstick, GlassWater, Headphones, Search, Sparkles, Utensils, Wheat } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useCategories, useFavorites, useProducts, useQuickAdd, useRestaurant, useToggleFavorite } from '@/services/hooks';
import { useAuth } from '@/store/auth';
import { Badge, Body, Card, ErrorState, H2, Img, Loading, Screen } from '@/components/ui';
import { ProductTile } from '@/components/ProductCard';
import { CartButton } from './_layout';
import { HeaderBrand } from '@/components/Brand';
import { colors, fonts, radius, shadows } from '@/constants/theme';
import { foodPhotos } from '@/constants/media';

const STATUS = { OPEN: ['Open now', 'success'], CLOSED: ['Closed', 'error'], TEMPORARILY_UNAVAILABLE: ['Temporarily unavailable', 'muted'] } as const;

function SectionHeading({ title, onPress }: { title: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 13 }}>
      <H2>{title}</H2>
      {onPress && <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 8 }}><Text style={{ color: colors.primary, fontFamily: fonts.semibold, fontSize: 12 }}>See all</Text><ChevronRight size={16} color={colors.primary} /></Pressable>}
    </View>
  );
}

function CategoryIcon({ name }: { name: string }) {
  const label = name.toLowerCase();
  const Icon = label.includes('drink') || label.includes('beverage') ? GlassWater
    : label.includes('coffee') ? Coffee
    : label.includes('chicken') || label.includes('meat') ? Drumstick
    : label.includes('rice') || label.includes('grain') ? Wheat
    : Utensils;
  return <Icon size={25} color={colors.primary} strokeWidth={1.7} />;
}

function PromoCard({ title, subtitle, image, eyebrow, onPress, width }: { title: string; subtitle?: string; image?: string | null; eyebrow: string; onPress: () => void; width: number | string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Browse menu.`} onPress={onPress} style={{ width, height: 196, borderRadius: 23, overflow: 'hidden', justifyContent: 'space-between', padding: 16, backgroundColor: colors.charcoal, ...shadows.raised }}>
      <Img uri={image || foodPhotos.platedMeal} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.38)' }]} />
      <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, minHeight: 31, borderRadius: radius.pill, backgroundColor: colors.surface }}><Sparkles size={14} color={colors.primary} /><Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.7 }}>{eyebrow.toUpperCase()}</Text></View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: colors.white, fontFamily: fonts.heading, fontSize: 23, lineHeight: 28 }}>{title}</Text>{!!subtitle && <Text numberOfLines={2} style={{ marginTop: 4, color: '#F4E8E2', fontFamily: fonts.body, fontSize: 12, lineHeight: 17 }}>{subtitle}</Text>}</View>
        <View style={{ width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}><ChevronRight size={21} color={colors.primary} /></View>
      </View>
    </Pressable>
  );
}

const HomeSearch = React.memo(function HomeSearch({ onSearch }: { onSearch: (value: string) => void }) {
  const [value, setValue] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => onSearch(value.trim()), 260);
    return () => clearTimeout(timer);
  }, [onSearch, value]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginTop: 17, ...shadows.card }}>
      <Search size={19} color={colors.primary} />
      <TextInput value={value} onChangeText={setValue} placeholder="Search dishes and categories" placeholderTextColor={colors.muted} accessibilityLabel="Search food and categories" returnKeyType="search" style={{ flex: 1, height: 51, marginLeft: 10, fontFamily: fonts.body, fontSize: 14, color: colors.text }} />
      {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setValue('')} hitSlop={10}><Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Clear</Text></Pressable>}
    </View>
  );
});

export default function Home() {
  const user = useAuth((s) => s.user);
  const [q, setQ] = useState('');
  const updateSearch = useCallback((value: string) => setQ(value), []);
  const { width } = useWindowDimensions();
  const rest = useRestaurant(); const cats = useCategories();
  const popular = useProducts({ popular: 'true' }); const specials = useProducts({ special: 'true' });
  const search = useProducts({ q: q.trim() || undefined });
  const favs = useFavorites(); const toggle = useToggleFavorite(); const quickAdd = useQuickAdd();
  const unread = useQuery({ queryKey: ['notifications', 'count'], queryFn: async () => (await api.get('/notifications/unread-count')).data.count as number, refetchInterval: 30_000 });
  const favIds = useMemo(() => new Set(favs.data?.map((f) => f.product.id)), [favs.data]);
  const settings = rest.data?.restaurant?.settings;
  const st = STATUS[(settings?.status ?? 'OPEN') as keyof typeof STATUS];
  const firstName = user?.fullName?.trim()?.split(/\s+/)[0] || 'there';
  const refetch = () => { rest.refetch(); cats.refetch(); popular.refetch(); specials.refetch(); };
  const openMenu = () => router.push('/(tabs)/menu');
  const cardWidth = Math.min(width - 48, 420);

  const grid = (items: any[]) => (
    <FlatList horizontal data={items} keyExtractor={(p) => p.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 3 }}
      renderItem={({ item }) => <View style={{ width: Math.min(width * 0.59, 230) }}><ProductTile p={item} fav={favIds.has(item.id)} onFavorite={toggle.mutate} onQuickAdd={quickAdd} /></View>} />
  );

  return (
    <Screen scroll={false} padded={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 15, paddingBottom: 42 }} refreshControl={<RefreshControl refreshing={rest.isRefetching} onRefresh={refetch} tintColor={colors.primary} />} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <HeaderBrand logoUrl={rest.data?.restaurant?.logoUrl} name={rest.data?.restaurant?.name ?? 'WHITE HOUSE'} />
            <Text numberOfLines={1} style={{ marginTop: 10, color: colors.deep, fontFamily: fonts.heading, fontSize: 24 }}>{`Hello, ${firstName}`}</Text>
            <Body muted style={{ marginTop: 2, fontSize: 12 }}>What sounds good today?</Body>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/notifications')} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <Bell size={20} color={colors.deep} />{!!unread.data && <View style={{ position: 'absolute', top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.error, borderWidth: 1, borderColor: colors.white }} />}
          </Pressable>
          <CartButton />
          <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.push('/(tabs)/profile')} style={{ borderRadius: 22, padding: 2, backgroundColor: colors.surface, ...shadows.card }}><Img uri={user?.avatarUrl} style={{ width: 38, height: 38, borderRadius: 19 }} /></Pressable>
        </View>

        <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          <Badge text={st[0]} tone={st[1]} />
          <Text numberOfLines={2} style={{ flex: 1, color: colors.muted, fontFamily: fonts.body, fontSize: 11, lineHeight: 16 }}>{settings?.status !== 'OPEN' && settings?.statusMessage ? settings.statusMessage : 'Freshly prepared favourites, ready when you are.'}</Text>
        </View>

        <HomeSearch onSearch={updateSearch} />

        {q.trim() ? (
          <View style={{ marginTop: 20, gap: 14 }}>
            <SectionHeading title="Search results" />
            {search.isLoading ? <Loading /> : search.isError ? <ErrorState onRetry={search.refetch} /> : search.data?.length ? search.data.map((product) => <ProductTile key={product.id} p={product} fav={favIds.has(product.id)} onFavorite={toggle.mutate} onQuickAdd={quickAdd} />) : <Body muted style={{ textAlign: 'center', marginTop: 20 }}>No results for “{q}”. Try another dish.</Body>}
          </View>
        ) : <>
          <View style={{ marginTop: 20 }}>
            {!!rest.data?.banners?.length ? (
              <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 13 }}>
                {rest.data.banners.map((banner: any) => <PromoCard key={banner.id} width={cardWidth} image={banner.imageUrl} title={banner.title} subtitle={banner.subtitle} eyebrow="FROM OUR KITCHEN" onPress={openMenu} />)}
              </ScrollView>
            ) : <PromoCard width="100%" image={foodPhotos.platedMeal} title="A little something delicious." subtitle="Explore comforting favourites, freshly made for you." eyebrow="MADE WITH CARE" onPress={openMenu} />}
          </View>

          <SectionHeading title="Explore the menu" onPress={openMenu} />
          {cats.isLoading ? <Loading /> : cats.isError ? <ErrorState onRetry={cats.refetch} /> : (
            <FlatList horizontal data={cats.data} keyExtractor={(category) => category.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 2 }}
              renderItem={({ item }) => (
                <Pressable accessibilityRole="button" accessibilityLabel={`Browse ${item.name}`} onPress={() => router.push({ pathname: '/(tabs)/menu', params: { categoryId: item.id } })} style={{ alignItems: 'center', width: 82 }}>
                  <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', ...shadows.card }}>
                    {item.imageUrl ? <Img uri={item.imageUrl} style={{ width: 64, height: 64, borderRadius: 32 }} /> : <CategoryIcon name={item.name} />}
                  </View>
                  <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 11, marginTop: 8, color: colors.text }}>{item.name}</Text>
                </Pressable>)} />)}

          {popular.isError && <View style={{ marginTop: 16 }}><ErrorState onRetry={popular.refetch} /></View>}
          {!!popular.data?.length && <><SectionHeading title="Popular right now" onPress={openMenu} />{grid(popular.data)}</>}
          {!!specials.data?.length && <><SectionHeading title="Today’s specials" onPress={openMenu} />{grid(specials.data)}</>}

          {settings?.supportChatEnabled !== false && (
            <Card onPress={() => router.push('/(tabs)/chat')} style={{ marginTop: 26, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.charcoal, borderColor: colors.border, borderRadius: 20, padding: 16 }}>
              <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}><Headphones size={22} color={colors.gold} /></View>
              <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.semibold, color: colors.white }}>We’re here to help</Text><Text style={{ color: '#E4D6D4', fontFamily: fonts.body, fontSize: 12, marginTop: 3 }}>Chat or call the restaurant any time.</Text></View>
              <ChevronRight size={19} color={colors.white} />
            </Card>)}
        </>}
      </ScrollView>
    </Screen>
  );
}
