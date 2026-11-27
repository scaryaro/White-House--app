import React from 'react';
import { Text, View } from 'react-native';
import { H1, Body } from '@/components/ui';
import { BrandMark } from '@/components/Brand';
import { useRestaurant } from '@/services/hooks';
import { colors, fonts, radius } from '@/constants/theme';

export function AuthHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  const restaurant = useRestaurant();
  return (
    <View style={{ backgroundColor: colors.charcoal, borderRadius: 26, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 34, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 190, height: 190, borderRadius: radius.round, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', right: -70, top: 34 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 122, height: 122, borderRadius: radius.round, borderWidth: 1, borderColor: 'rgba(199,164,106,0.25)', right: -35, top: 68 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 27 }}>
        <BrandMark size={42} logoUrl={restaurant.data?.restaurant?.logoUrl} />
        <View>
          <Text numberOfLines={1} style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.5 }}>{restaurant.data?.restaurant?.name?.toUpperCase() ?? 'WHITE HOUSE'}</Text>
          <Text style={{ color: colors.muted, fontFamily: fonts.medium, fontSize: 9, letterSpacing: 1.2, marginTop: 3 }}>RESTAURANT &amp; CAFE</Text>
        </View>
      </View>
      <Text style={{ color: colors.gold, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.5, marginBottom: 9 }}>{eyebrow.toUpperCase()}</Text>
      <H1 style={{ color: colors.white, fontSize: 30, lineHeight: 36, marginBottom: 8 }}>{title}</H1>
      <Body style={{ color: colors.muted, maxWidth: 280 }}>{description}</Body>
    </View>
  );
}
