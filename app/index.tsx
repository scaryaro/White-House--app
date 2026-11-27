import React, { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInUp, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/store/auth';
import { useRestaurant } from '@/services/hooks';
import { animation, colors, fonts } from '@/constants/theme';
import { BrandMark } from '@/components/Brand';
import { useReducedMotionPreference } from '@/components/ui';

/** Short animated handoff while auth and onboarding state resolve. */
export default function Splash() {
  const user = useAuth((s) => s.user);
  const restaurant = useRestaurant();
  const [target, setTarget] = React.useState<string | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const pulse = useSharedValue(0);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 0.28 - pulse.value * 0.2, transform: [{ scale: 0.92 + pulse.value * 0.28 }] }));

  useEffect(() => {
    if (reduceMotion) return undefined;
    pulse.value = withRepeat(withTiming(1, { duration: animation.smooth * 3, easing: Easing.out(Easing.quad) }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (user) return setTarget('/(tabs)');
      const seen = await SecureStore.getItemAsync('wh_onboarded');
      setTarget(seen ? '/(auth)/login' : '/onboarding');
    }, 1250);
    return () => clearTimeout(timer);
  }, [user]);

  if (target) return <Redirect href={target as never} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
        {!reduceMotion && <Animated.View style={[{ position: 'absolute', width: 124, height: 124, borderRadius: 62, borderWidth: 1, borderColor: colors.primary }, pulseStyle]} />}
        <Animated.View entering={FadeIn.duration(550)}><BrandMark size={88} logoUrl={restaurant.data?.restaurant?.logoUrl} /></Animated.View>
      </View>
      <Animated.Text entering={FadeInUp.delay(220).duration(480)} numberOfLines={1} style={{ marginTop: 12, fontFamily: fonts.heading, fontSize: 30, color: colors.text, letterSpacing: 2.4 }}>{restaurant.data?.restaurant?.name?.toUpperCase() ?? 'WHITE HOUSE'}</Animated.Text>
      <Animated.Text entering={FadeIn.delay(430).duration(450)} style={{ marginTop: 7, fontFamily: fonts.medium, fontSize: 12, color: colors.muted, letterSpacing: 0.4 }}>Fresh food, ready when you are.</Animated.Text>
      <Animated.View entering={FadeIn.delay(570).duration(350)} style={{ flexDirection: 'row', gap: 5, marginTop: 22 }}>
        {[0, 1, 2].map((dot) => <View key={dot} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, opacity: dot === 1 ? 0.62 : 1 }} />)}
      </Animated.View>
    </View>
  );
}
