import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, ChevronRight, FileText, Heart, HelpCircle, Info, LogOut, MapPin, Receipt, UserCog } from 'lucide-react-native';
import { useAuth } from '@/store/auth';
import { Body, Card, H1, Img, Screen } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';

export default function Profile() {
  const { user, signOut } = useAuth();
  const Row = ({ Icon, label, to }: { Icon: any; label: string; to: string }) => (
    <Pressable onPress={() => router.push(to as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
      <Icon size={20} color={colors.primary} /><Text style={{ flex: 1, fontFamily: fonts.medium, color: colors.text }}>{label}</Text><ChevronRight size={18} color={colors.muted} /></Pressable>);
  return (
    <Screen>
      <H1>Profile</H1>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 }}>
        <Img uri={user?.avatarUrl} style={{ width: 64, height: 64, borderRadius: 32 }} />
        <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.deep }}>{user?.fullName}</Text><Body muted>{user?.email}</Body><Body muted>{user?.phone}</Body></View>
      </Card>
      <Card style={{ marginTop: 16, paddingVertical: 4 }}>
        <Row Icon={UserCog} label="Edit profile" to="/edit-profile" /><Row Icon={MapPin} label="Saved addresses" to="/addresses" />
        <Row Icon={Receipt} label="Order history" to="/(tabs)/orders" /><Row Icon={Heart} label="Favourite food" to="/favorites" /><Row Icon={Bell} label="Notifications" to="/notifications" />
      </Card>
      <Card style={{ marginTop: 16, paddingVertical: 4 }}>
        <Row Icon={HelpCircle} label="Help and support" to="/(tabs)/chat" /><Row Icon={Info} label="About White House" to="/about" /><Row Icon={FileText} label="Terms and privacy" to="/about" />
      </Card>
      <Pressable onPress={() => Alert.alert('Log out?', undefined, [{ text: 'Cancel' }, { text: 'Log out', style: 'destructive', onPress: () => signOut() }])} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 24, padding: 14 }}>
        <LogOut size={20} color={colors.error} /><Text style={{ color: colors.error, fontFamily: fonts.semibold }}>Logout</Text></Pressable>
    </Screen>
  );
}
