import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect, Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Receipt, ShoppingBag, UserRound, UtensilsCrossed } from 'lucide-react-native';
import { useAuth } from '@/store/auth';
import { useCartCount } from '@/services/hooks';
import { colors, fonts, radius } from '@/constants/theme';

export function CartButton() {
  const { data: count = 0 } = useCartCount();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={count ? `Cart, ${count} items` : 'Cart'} onPress={() => router.push('/(tabs)/cart')} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primaryTint, borderWidth: 1, borderColor: colors.border }}>
      <ShoppingBag size={21} color={colors.primary} strokeWidth={1.9} />
      {count > 0 && <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1, borderColor: colors.cream }}><Text style={{ color: colors.charcoal, fontSize: 10, fontFamily: fonts.bold }}>{count > 99 ? '99+' : count}</Text></View>}
    </Pressable>
  );
}

function CartTabIcon({ focused }: { focused: boolean }) {
  const { data: count = 0 } = useCartCount();
  return (
    <View style={{ width: 42, height: 38, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 36, height: 36, borderRadius: radius.input, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', transform: [{ scale: focused ? 1.06 : 1 }] }}>
        <ShoppingBag size={19} color={colors.charcoal} strokeWidth={2} />
      </View>
      {count > 0 && <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}><Text style={{ color: colors.charcoal, fontSize: 9, fontFamily: fonts.bold }}>{count > 9 ? '9+' : count}</Text></View>}
    </View>
  );
}

export default function TabsLayout() {
  const user = useAuth((s) => s.user);
  const insets = useSafeAreaInsets();
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 10, marginTop: 2 },
      tabBarItemStyle: { paddingTop: 3 },
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        height: 66 + insets.bottom,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 6,
        shadowColor: colors.primary,
        shadowOpacity: 0.08,
        shadowRadius: 14,
        elevation: 14,
      },
      tabBarHideOnKeyboard: true,
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, focused }) => <Home size={21} color={focused ? colors.primary : color} strokeWidth={focused ? 2.2 : 1.8} /> }} />
      <Tabs.Screen name="menu" options={{ title: 'Menu', tabBarIcon: ({ color, focused }) => <UtensilsCrossed size={21} color={focused ? colors.primary : color} strokeWidth={focused ? 2.2 : 1.8} /> }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarIcon: ({ focused }) => <CartTabIcon focused={focused} />, tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 10, marginTop: 0 } }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: ({ color, focused }) => <Receipt size={21} color={focused ? colors.primary : color} strokeWidth={focused ? 2.2 : 1.8} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, focused }) => <UserRound size={21} color={focused ? colors.primary : color} strokeWidth={focused ? 2.2 : 1.8} /> }} />
      <Tabs.Screen name="chat" options={{ href: null }} />
    </Tabs>
  );
}
