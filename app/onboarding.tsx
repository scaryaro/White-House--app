import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { Button } from '@/components/ui';
import { BrandMark } from '@/components/Brand';
import { useRestaurant } from '@/services/hooks';
import { colors, fonts, radius, shadows, spacing } from '@/constants/theme';
import { foodPhotos } from '@/constants/media';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const slides = [
  { image: foodPhotos.platedMeal, tag: 'FRESH FROM OUR KITCHEN', title: 'Food worth looking forward to.', text: 'Enjoy comforting favourites and freshly prepared meals, made with care.' },
  { image: foodPhotos.kitchenCraft, tag: 'MADE THE WAY YOU LIKE', title: 'Your favourites, just a few taps away.', text: 'Browse the menu, customise your meal, and order with ease.' },
  { image: foodPhotos.gathering, tag: 'GOOD FOOD, GOOD COMPANY', title: 'Here for the moments around the table.', text: 'Need a hand? Chat with our team or call us right from the app.' },
];

export default function Onboarding() {
  const restaurant = useRestaurant();
  const [i, setI] = useState(0);
  const ref = useRef<FlatList<(typeof slides)[number]>>(null);
  const finish = async () => { await SecureStore.setItemAsync('wh_onboarded', '1'); router.replace('/(auth)/register'); };
  const skip = async () => { await SecureStore.setItemAsync('wh_onboarded', '1'); router.replace('/(auth)/login'); };
  const last = i === slides.length - 1;
  const heroHeight = Math.min(500, Math.max(320, screenHeight * 0.53));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BrandMark size={38} logoUrl={restaurant.data?.restaurant?.logoUrl} />
          <View><Text numberOfLines={1} style={{ color: colors.deep, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.3 }}>{restaurant.data?.restaurant?.name?.toUpperCase() ?? 'WHITE HOUSE'}</Text><Text style={{ color: colors.muted, fontFamily: fonts.medium, fontSize: 8, letterSpacing: 1.2, marginTop: 3 }}>RESTAURANT &amp; CAFE</Text></View>
        </View>
        {!last && <Pressable accessibilityRole="button" onPress={skip} hitSlop={8} style={{ minWidth: 52, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' }}><Text style={{ color: colors.primary, fontFamily: fonts.semibold, fontSize: 13 }}>Skip</Text></Pressable>}
      </View>

      <FlatList
        ref={ref}
        style={{ flex: 1 }}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(slide) => slide.tag}
        onMomentumScrollEnd={(event) => setI(Math.round(event.nativeEvent.contentOffset.x / screenWidth))}
        renderItem={({ item, index }) => (
          <View style={{ width: screenWidth, flex: 1, paddingHorizontal: 20, justifyContent: 'center' }}>
            <View style={{ height: heroHeight, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.charcoal, padding: 16, justifyContent: 'space-between', ...shadows.raised }}>
              <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={350} cachePolicy="memory-disk" accessibilityLabel={`${item.tag.toLowerCase()} food photography`} />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.24)' }]} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, minHeight: 32, borderRadius: radius.pill, backgroundColor: colors.surface }}><Sparkles size={14} color={colors.primary} /><Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.6 }}>{item.tag}</Text></View>
                <Text style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 11, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 }}>{String(index + 1).padStart(2, '0')} / 03</Text>
              </View>
              <View style={{ padding: 18, borderRadius: 19, backgroundColor: 'rgba(8,13,15,0.9)' }}>
                <Text style={{ color: colors.white, fontFamily: fonts.heading, fontSize: 25, lineHeight: 31 }}>{item.title}</Text>
                <Text style={{ marginTop: 8, color: colors.white, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 }}>{item.text}</Text>
              </View>
            </View>
          </View>
        )}
      />

      <View style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7, marginTop: 10, marginBottom: 14 }}>
        {slides.map((slide, index) => <View key={slide.tag} style={{ width: index === i ? 24 : 7, height: 7, borderRadius: 8, backgroundColor: index === i ? colors.primary : colors.border }} />)}
      </View>
      <View style={{ paddingHorizontal: 22, paddingBottom: spacing.md }}>
        <Button title={last ? 'Get started' : 'Next'} icon={!last ? <ArrowRight size={18} color={colors.white} /> : undefined} onPress={() => (last ? finish() : ref.current?.scrollToIndex({ index: i + 1, animated: true }))} size="large" />
      </View>
    </SafeAreaView>
  );
}
