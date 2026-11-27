import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { Button, Field, H2, Img, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function EditProfile() {
  const { user, setUser } = useAuth(); const [avatar, setAvatar] = useState(user?.avatarUrl); const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm({ defaultValues: { fullName: user?.fullName ?? '', phone: user?.phone ?? '' } });
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (r.canceled) return; const a = r.assets[0]; const fd = new FormData();
    fd.append('file', { uri: a.uri, name: 'avatar.jpg', type: a.mimeType ?? 'image/jpeg' } as any);
    try { setAvatar((await api.post('/uploads/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url); } catch (e) { Alert.alert('Upload failed', errMsg(e)); }
  };
  const save = handleSubmit(async (v) => {
    setLoading(true);
    try { const { data } = await api.patch('/users/me', { ...v, avatarUrl: avatar ?? undefined }); setUser({ ...user!, ...data }); router.back(); } catch (e) { Alert.alert('Could not save', errMsg(e)); } finally { setLoading(false); }
  });
  return (
    <Screen keyboard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 }}><Pressable onPress={() => router.back()} hitSlop={10}><ArrowLeft size={24} color={colors.deep} /></Pressable><H2 style={{ fontSize: 22 }}>Edit profile</H2></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={pick} style={{ alignSelf: 'center', marginBottom: 24 }}><Img uri={avatar} style={{ width: 96, height: 96, borderRadius: 48 }} /><View style={{ position: 'absolute', right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Camera size={16} color={colors.charcoal} /></View></Pressable>
      <Field control={control} name="fullName" label="Full name" /><Field control={control} name="phone" label="Phone number" keyboardType="phone-pad" />
      <Text style={{ color: colors.muted, marginBottom: 16, fontSize: 12 }}>Email: {user?.email} (contact support to change)</Text>
      <Button title="Save changes" onPress={save} loading={loading} />
    </Screen>
  );
}
