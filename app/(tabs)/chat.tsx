import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Image as RNImage, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, CheckCheck, ImageIcon, Phone, Send } from 'lucide-react-native';
import { api, resolveImageUrl } from '@/services/api';
import { connectSocket, emitAck, getSocket } from '@/services/socket';
import { useCall } from '@/services/call';
import { useAuth } from '@/store/auth';
import { useRestaurant } from '@/services/hooks';
import { Body, ErrorState, Loading } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { timeOf } from '@/utils/format';

interface Msg { id: string; senderId: string; body?: string | null; attachmentUrl?: string | null; readAt?: string | null; createdAt: string; clientId?: string; pending?: boolean }

export default function Chat() {
  const me = useAuth((s) => s.user)!; const startCall = useCall((s) => s.start); const callErr = useCall((s) => s.error);
  const rest = useRestaurant(); const settings = rest.data?.restaurant?.settings;
  const [convId, setConvId] = useState<string>(); const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState('');
  const [typing, setTyping] = useState(false); const [online, setOnline] = useState(false); const [err, setErr] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null); const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const c = (await api.get('/conversations/mine')).data; setConvId(c.id);
      setMsgs((await api.get(`/conversations/${c.id}/messages`)).data); setErr(false);
      const s = await connectSocket();
      s.emit('chat:read', { conversationId: c.id });
      s.emit('support:status', {}, (r: { online: boolean }) => setOnline(r?.online));
    } catch { setErr(true); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  useEffect(() => {
    if (!convId) return;
    let off: (() => void) | undefined;
    const t = setInterval(() => {
      const s = getSocket(); if (!s) return; clearInterval(t);
      const onMsg = (m: Msg) => {
        setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur.filter((x) => !(x.pending && x.clientId && x.clientId === m.clientId)), m]));
        if (m.senderId !== me.id) s.emit('chat:read', { conversationId: convId });
      };
      const onTyping = (p: { conversationId: string; userId: string; typing: boolean }) => { if (p.conversationId === convId && p.userId !== me.id) setTyping(p.typing); };
      const onRead = (p: { conversationId: string; readerId: string; readAt: string }) => { if (p.conversationId === convId && p.readerId !== me.id) setMsgs((cur) => cur.map((x) => (x.senderId === me.id && !x.readAt ? { ...x, readAt: p.readAt } : x))); };
      const onAvail = (p: { online: boolean }) => setOnline(p.online);
      s.on('chat:message', onMsg); s.on('chat:typing', onTyping); s.on('chat:read', onRead); s.on('support:availability', onAvail);
      off = () => { s.off('chat:message', onMsg); s.off('chat:typing', onTyping); s.off('chat:read', onRead); s.off('support:availability', onAvail); };
    }, 300);
    return () => { clearInterval(t); off?.(); };
  }, [convId, me.id]);

  const send = async (body?: string, attachmentUrl?: string) => {
    if (!convId || (!body?.trim() && !attachmentUrl)) return;
    const clientId = `c${Date.now()}`;
    setMsgs((c) => [...c, { id: clientId, clientId, senderId: me.id, body, attachmentUrl, createdAt: new Date().toISOString(), pending: true }]);
    setText('');
    const res = await emitAck<{ ok: boolean; error?: string }>('chat:send', { conversationId: convId, body, attachmentUrl, clientId });
    if (!res.ok) setMsgs((c) => c.filter((m) => m.clientId !== clientId));
  };
  const pickImage = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (r.canceled) return;
    const a = r.assets[0]; const fd = new FormData();
    fd.append('file', { uri: a.uri, name: a.fileName ?? 'photo.jpg', type: a.mimeType ?? 'image/jpeg' } as any);
    try { const { data } = await api.post('/uploads/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } }); await send(undefined, data.url); } catch { /* upload failed */ }
  };
  const onChange = (v: string) => { setText(v); if (!convId) return; getSocket()?.emit('chat:typing', { conversationId: convId, typing: true }); clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => getSocket()?.emit('chat:typing', { conversationId: convId, typing: false }), 1500); };

  if (err) return <ErrorState message="Could not load chat." onRetry={load} />;
  if (!convId) return <Loading />;
  const callsOn = settings?.supportCallEnabled !== false; const chatOn = settings?.supportChatEnabled !== false;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.border, gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.charcoal, fontFamily: fonts.heading, fontSize: 20 }}>W</Text></View>
        <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.semibold, color: colors.deep }}>White House Support</Text><Body style={{ fontSize: 12, color: online ? colors.success : colors.muted }}>{typing ? 'typing…' : online ? 'Online' : 'Offline · we reply when back'}</Body></View>
        {callsOn && <Pressable accessibilityLabel="Voice call" onPress={() => startCall(convId, 'VOICE')} style={{ padding: 8 }}><Phone size={22} color={colors.primary} /></Pressable>}
      </View>
      {!!callErr && <Text style={{ color: colors.error, textAlign: 'center', padding: 6, fontFamily: fonts.body }}>{callErr}</Text>}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList ref={listRef} data={msgs} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 16, gap: 8 }} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={<Body muted style={{ textAlign: 'center', marginTop: 40 }}>Say hello 👋 — we're happy to help with your order.</Body>}
          renderItem={({ item: m }) => { const mine = m.senderId === me.id; return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: mine ? colors.primary : colors.surface, borderWidth: mine ? 0 : 1, borderColor: colors.border, borderRadius: 16, borderBottomRightRadius: mine ? 4 : 16, borderBottomLeftRadius: mine ? 16 : 4, padding: 10, opacity: m.pending ? 0.6 : 1 }}>
              {!!m.attachmentUrl && <RNImage source={{ uri: resolveImageUrl(m.attachmentUrl) }} style={{ width: 200, height: 150, borderRadius: 10, marginBottom: m.body ? 6 : 0 }} />}
              {!!m.body && <Text style={{ color: mine ? colors.charcoal : colors.text, fontFamily: fonts.body, fontSize: 15 }}>{m.body}</Text>}
              <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4, marginTop: 3 }}>
                <Text style={{ fontSize: 10, color: mine ? '#E8D9DB' : colors.muted }}>{timeOf(m.createdAt)}</Text>
                {mine && (m.readAt ? <CheckCheck size={13} color={colors.gold} /> : <Check size={13} color="#E8D9DB" />)}
              </View></View>); }} />
        {chatOn ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border }}>
            <Pressable accessibilityLabel="Attach image" onPress={pickImage} style={{ padding: 6 }}><ImageIcon size={22} color={colors.muted} /></Pressable>
            <TextInput value={text} onChangeText={onChange} placeholder="Type a message" placeholderTextColor={colors.muted} multiline style={{ flex: 1, maxHeight: 100, minHeight: 44, backgroundColor: colors.surfaceSubtle, borderRadius: 22, paddingHorizontal: 16, fontFamily: fonts.body, color: colors.text }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={() => send(text)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Send size={20} color={colors.charcoal} /></Pressable>
          </View>) : <Body muted style={{ textAlign: 'center', padding: 16 }}>Support chat is currently unavailable.</Body>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
