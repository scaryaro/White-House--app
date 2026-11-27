import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { resolveImageUrl } from '@/services/api';
import { colors, fonts } from '@/constants/theme';

export function BrandMark({ size = 48, logoUrl }: { size?: number; logoUrl?: string | null }) {
  const uri = resolveImageUrl(logoUrl);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const showLogo = !!uri && !failed;
  return (
    <View accessibilityRole="image" accessibilityLabel={showLogo ? 'Restaurant logo' : 'White House brand mark'} style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: showLogo ? colors.surface : colors.primary, borderWidth: showLogo ? 1 : 0, borderColor: colors.border, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: showLogo ? size * 0.08 : 0 }}>
      {showLogo ? <Image source={{ uri }} contentFit="contain" cachePolicy="memory-disk" transition={180} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} /> : (
        <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 48 48">
          <Circle cx="24" cy="24" r="21" fill="none" stroke={colors.charcoal} strokeWidth="1.2" opacity="0.5" />
          <Path d="M10 32V16h5l9 11 9-11h5v16h-5V23l-9 10-9-10v9z" fill={colors.charcoal} />
          <Path d="M15 13c4-5 14-5 18 0" fill="none" stroke={colors.charcoal} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}

export function HeaderBrand({ compact = false, logoUrl, name = 'WHITE HOUSE' }: { compact?: boolean; logoUrl?: string | null; name?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <BrandMark size={compact ? 36 : 42} logoUrl={logoUrl} />
      {!compact && (
        <View>
          <Text numberOfLines={1} style={{ color: colors.deep, fontFamily: fonts.heading, fontSize: 16, letterSpacing: 1.4 }}>{name.toUpperCase()}</Text>
          <Text style={{ color: colors.muted, fontFamily: fonts.medium, fontSize: 8, letterSpacing: 1.8, marginTop: 1 }}>RESTAURANT</Text>
        </View>
      )}
    </View>
  );
}
