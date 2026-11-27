import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mic, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react-native';
import { useCall } from '@/services/call';
import { colors, fonts } from '@/constants/theme';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const Round = ({ children, onPress, bg = 'rgba(255,255,255,0.15)', label }: { children: React.ReactNode; onPress: () => void; bg?: string; label: string }) =>
  <Pressable accessibilityLabel={label} onPress={onPress} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</Pressable>;

export default function CallScreen() {
  const c = useCall();
  const title = c.status === 'incoming' ? 'Incoming voice call' : c.status === 'outgoing' ? 'Calling…' : c.status === 'connecting' ? 'Connecting…' : c.status === 'active' ? mmss(c.seconds) : 'Call ended';
  return (
    <View style={{ flex: 1, backgroundColor: colors.charcoal }}>
      <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', padding: 24 }}>
        <View style={{ alignItems: 'center', marginTop: 40 }}>
          <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><Text style={{ color: colors.charcoal, fontFamily: fonts.heading, fontSize: 48 }}>W</Text></View>
          <Text style={{ color: '#fff', fontFamily: fonts.heading, fontSize: 28 }}>{c.peerName}</Text>
          <Text style={{ color: '#E8D9DB', fontFamily: fonts.medium, marginTop: 6 }}>{title}</Text>
          {!!c.error && <Text style={{ color: '#F5B5B5', marginTop: 10, fontFamily: fonts.body }}>{c.error}</Text>}
        </View>
        {c.status === 'incoming' ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30 }}>
            <Round label="Decline" onPress={c.reject} bg={colors.error}><PhoneOff color="#fff" size={26} /></Round>
            <Round label="Accept" onPress={c.accept} bg={colors.success}><Phone color={colors.charcoal} size={26} /></Round>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30 }}>
            <Round label="Mute" onPress={c.toggleMute} bg={c.muted ? colors.primary : undefined}>{c.muted ? <MicOff color={colors.charcoal} size={24} /> : <Mic color="#fff" size={24} />}</Round>
            <Round label="Speaker" onPress={c.toggleSpeaker} bg={c.speaker ? colors.primary : undefined}><Volume2 color={c.speaker ? colors.charcoal : '#fff'} size={24} /></Round>
            <Round label="End call" onPress={c.end} bg={colors.error}><PhoneOff color="#fff" size={24} /></Round>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
