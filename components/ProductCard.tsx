import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Heart, Plus } from 'lucide-react-native';
import { router } from 'expo-router';
import { AnimatedPressable, Badge, Body, Card, Img } from './ui';
import { animation, colors, componentDimensions, fonts, radius, shadows, spacing } from '@/constants/theme';
import { naira } from '@/utils/format';

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl?: string | null;
  price: string;
  isAvailable: boolean;
  category?: { name: string };
  variations: { id: string; name: string; priceDelta: string }[];
  extras: { id: string; name: string; price: string }[];
}

export function ProductCard({
  p,
  fav,
  onFav,
  onAdd,
}: {
  p: Product;
  fav?: boolean;
  onFav?: () => void;
  onAdd: () => void;
}) {
  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const toggleFavourite = () => {
    heartScale.value = withSpring(fav ? 0.88 : 1.2, animation.pressSpring, (finished) => {
      if (finished) heartScale.value = withSpring(1, animation.pressSpring);
    });
    onFav?.();
  };

  return (
    <Card
      onPress={() => router.push(`/product/${p.id}`)}
      accessibilityLabel={`${p.name}, ${naira(p.price)}${p.isAvailable ? '' : ', unavailable'}. View details.`}
      style={{ padding: 0, overflow: 'hidden', flex: 1, borderRadius: radius.card }}
    >
      <View>
        <Img uri={p.imageUrl} style={{ width: '100%', aspectRatio: componentDimensions.productImageRatio }} />
        {!p.isAvailable && <View pointerEvents="none" style={{ ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.34)' }}><Badge text="Currently unavailable" tone="muted" /></View>}
        {onFav && (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={fav ? `Remove ${p.name} from favourites` : `Add ${p.name} to favourites`}
            accessibilityState={{ selected: fav }}
            onPress={(event) => {
              event.stopPropagation();
              toggleFavourite();
            }}
            haptic
            style={{ position: 'absolute', top: spacing.sm, right: spacing.sm, width: 44, height: 44, borderRadius: radius.round, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', ...shadows.card }}
          >
            <Animated.View style={heartStyle}><Heart size={19} color={colors.primary} fill={fav ? colors.primary : 'transparent'} strokeWidth={1.9} /></Animated.View>
          </AnimatedPressable>
        )}
      </View>
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text }}>{p.name}</Text>
        <Body numberOfLines={2} muted style={{ fontSize: 12, lineHeight: 17, minHeight: 34 }}>{p.description}</Body>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.primary }}>{naira(p.price)}</Text>
          {p.isAvailable
            ? <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${p.name} to cart`}
                onPress={(event) => {
                  event.stopPropagation();
                  onAdd();
                }}
                haptic
                style={{ width: 44, height: 44, flexShrink: 0, borderRadius: radius.input, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.card }}
              ><Plus size={21} color={colors.charcoal} strokeWidth={2.1} /></AnimatedPressable>
            : <Badge text="Unavailable" tone="error" />}
        </View>
      </View>
    </Card>
  );
}

/** Keeps product cards still when unrelated screen state changes. */
export const ProductTile = React.memo(function ProductTile({
  p,
  fav = false,
  onFavorite,
  onQuickAdd,
}: {
  p: Product;
  fav?: boolean;
  onFavorite: (value: { id: string; on: boolean }) => void;
  onQuickAdd: (product: Product) => void;
}) {
  return (
    <ProductCard
      p={p}
      fav={fav}
      onFav={() => onFavorite({ id: p.id, on: !fav })}
      onAdd={() => onQuickAdd(p)}
    />
  );
});
