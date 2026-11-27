import { PermissionsAndroid, Platform } from 'react-native';
import { create } from 'zustand';
import { router } from 'expo-router';
import type { Socket } from 'socket.io-client';
import { callsSupported, getInCall, getWebRTC } from './webrtc';

const InCallManager: any = new Proxy({}, { get: (_t, k) => (getInCall() as any)[k as string].bind(getInCall()) });
type MediaStream = any; type RTCPeerConnection = any;
import { api } from './api';
import { emitAck, getSocket } from './socket';

type Status = 'idle' | 'outgoing' | 'incoming' | 'connecting' | 'active';
interface CallState {
  status: Status; callId?: string; type: 'VOICE'; peerName: string; error?: string;
  localStream?: MediaStream; remoteStream?: MediaStream; muted: boolean; speaker: boolean; seconds: number;
  start: (conversationId: string, type: 'VOICE') => Promise<void>;
  accept: () => Promise<void>; reject: () => Promise<void>; end: () => Promise<void>;
  toggleMute: () => void; toggleSpeaker: () => void;
  bindSocket: (s: Socket) => () => void;
}

let pc: RTCPeerConnection | null = null;
let pendingIce: unknown[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let disconnectTimer: ReturnType<typeof setTimeout> | null = null;

async function ensurePermissions() {
  if (Platform.OS !== 'android') return true;
  const wanted = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
  const res = await PermissionsAndroid.requestMultiple(wanted);
  return wanted.every((p) => res[p] === PermissionsAndroid.RESULTS.GRANTED);
}

async function getLocal() {
  return getWebRTC().mediaDevices.getUserMedia({ audio: true, video: false });
}

async function createPc(set: (p: Partial<CallState>) => void, get: () => CallState) {
  const { data } = await api.get('/calls/ice-servers');
  const conn = new (getWebRTC().RTCPeerConnection)({ iceServers: data.iceServers });
  const remote = new (getWebRTC().MediaStream)();
  (conn as any).addEventListener('icecandidate', (e: any) => { if (e.candidate) getSocket()?.emit('call:signal', { callId: get().callId, data: { candidate: e.candidate } }); });
  (conn as any).addEventListener('track', (e: any) => { e.streams?.[0]?.getTracks().forEach((t: any) => remote.addTrack(t)); set({ remoteStream: e.streams?.[0] ?? remote }); });
  (conn as any).addEventListener('connectionstatechange', () => {
    const st = (conn as any).connectionState;
    if (st === 'connected') { if (disconnectTimer) clearTimeout(disconnectTimer); set({ status: 'active' }); if (!timer) timer = setInterval(() => set({ seconds: get().seconds + 1 }), 1000); }
    if (st === 'failed') { set({ error: 'Connection failed. Check your network and try again.' }); void get().end(); }
    if (st === 'disconnected') disconnectTimer = setTimeout(() => { if ((conn as any).connectionState !== 'connected') void get().end(); }, 8000);
  });
  pc = conn;
  const local = get().localStream!;
  local.getTracks().forEach((t: any) => conn.addTrack(t, local));
  return conn;
}

function cleanup(set: (p: Partial<CallState>) => void) {
  if (timer) clearInterval(timer); timer = null;
  if (disconnectTimer) clearTimeout(disconnectTimer);
  pc?.close(); pc = null; pendingIce = [];
  useCall.getState().localStream?.getTracks().forEach((t: any) => t.stop());
  try { InCallManager.stop(); } catch { /* noop */ }
  set({ status: 'idle', callId: undefined, localStream: undefined, remoteStream: undefined, muted: false, speaker: false, seconds: 0 });
}

export const useCall = create<CallState>((set, get) => ({
  status: 'idle', type: 'VOICE', peerName: 'White House', muted: false, speaker: false, seconds: 0,

  start: async (conversationId, type) => {
    if (get().status !== 'idle') return;
    if (!callsSupported()) { set({ error: 'Calls need the White House development build (not Expo Go). Please use chat for now.' }); return; }
    if (type !== 'VOICE') { set({ error: 'Only voice calls are supported.' }); return; }
    if (!(await ensurePermissions())) { set({ error: 'Microphone permission is required for calls.' }); return; }
    try {
      const local = await getLocal();
      set({ localStream: local, type: 'VOICE', status: 'outgoing', peerName: 'White House', error: undefined, seconds: 0, speaker: false });
      InCallManager.start({ media: 'audio' });
      const res = await emitAck<{ ok: boolean; callId?: string; error?: string }>('call:start', { conversationId, type });
      if (!res.ok) { set({ error: res.error }); cleanup(set); return; }
      set({ callId: res.callId });
      router.push('/call');
    } catch (e) { set({ error: 'Could not start the call.' }); cleanup(set); }
  },

  accept: async () => {
    const { callId, type } = get(); if (!callId) return;
    if (type !== 'VOICE') { await get().reject(); return; }
    if (!(await ensurePermissions())) { await get().reject(); return; }
    try {
      const local = await getLocal();
      set({ localStream: local, status: 'connecting' });
      InCallManager.stopRingtone?.(); InCallManager.start({ media: 'audio' });
      await createPc(set, get);
      const res = await emitAck<{ ok: boolean; error?: string }>('call:accept', { callId });
      if (!res.ok) { set({ error: res.error }); cleanup(set); }
    } catch { set({ error: 'Could not answer the call.' }); cleanup(set); }
  },

  reject: async () => { const { callId } = get(); if (callId) await emitAck('call:reject', { callId }); cleanup(set); if (router.canGoBack()) router.back(); },
  end: async () => { const { callId } = get(); if (callId) await emitAck('call:end', { callId }); cleanup(set); if (router.canGoBack()) router.back(); },

  toggleMute: () => { const m = !get().muted; get().localStream?.getAudioTracks().forEach((t: any) => { t.enabled = !m; }); set({ muted: m }); },
  toggleSpeaker: () => { const s = !get().speaker; InCallManager.setForceSpeakerphoneOn(s); set({ speaker: s }); },

  bindSocket: (s) => {
    const onIncoming = (p: { callId: string; type: 'VOICE'; from: { name: string } }) => {
      if (!callsSupported()) { s.emit('call:reject', { callId: p.callId }); return; }
      if (p.type !== 'VOICE') { s.emit('call:reject', { callId: p.callId }); return; }
      if (get().status !== 'idle') { s.emit('call:reject', { callId: p.callId }); return; }
      set({ callId: p.callId, type: p.type, peerName: p.from.name || 'White House', status: 'incoming', error: undefined, seconds: 0 });
      try { InCallManager.startRingtone('_DEFAULT_'); } catch { /* noop */ }
      router.push('/call');
    };
    // We are the caller: the callee accepted -> we create the SDP offer.
    const onAccepted = async (p: { callId: string }) => {
      if (p.callId !== get().callId) return;
      set({ status: 'connecting' });
      try {
        const conn = await createPc(set, get);
        const offer = await conn.createOffer({} as any);
        await conn.setLocalDescription(offer);
        s.emit('call:signal', { callId: p.callId, data: { sdp: offer } });
      } catch { set({ error: 'Could not establish the call.' }); void get().end(); }
    };
    const onSignal = async (p: { callId: string; data: any }) => {
      if (p.callId !== get().callId) return;
      try {
        if (p.data.sdp) {
          if (!pc) await createPc(set, get);
          await pc!.setRemoteDescription(new (getWebRTC().RTCSessionDescription)(p.data.sdp));
          for (const c of pendingIce) await pc!.addIceCandidate(new (getWebRTC().RTCIceCandidate)(c as any));
          pendingIce = [];
          if (p.data.sdp.type === 'offer') {
            const answer = await pc!.createAnswer();
            await pc!.setLocalDescription(answer);
            s.emit('call:signal', { callId: p.callId, data: { sdp: answer } });
          }
        } else if (p.data.candidate) {
          if (pc?.remoteDescription) await pc.addIceCandidate(new (getWebRTC().RTCIceCandidate)(p.data.candidate));
          else pendingIce.push(p.data.candidate);
        }
      } catch { /* ignore stray signaling */ }
    };
    const onEnded = (p: { callId: string; status: string }) => {
      if (p.callId !== get().callId) return;
      const msg = p.status === 'REJECTED' ? 'Call declined' : p.status === 'MISSED' ? 'No answer' : undefined;
      cleanup(set); if (msg) set({ error: msg });
      if (router.canGoBack()) router.back();
    };
    s.on('call:incoming', onIncoming); s.on('call:accepted', onAccepted); s.on('call:signal', onSignal); s.on('call:ended', onEnded);
    return () => { s.off('call:incoming', onIncoming); s.off('call:accepted', onAccepted); s.off('call:signal', onSignal); s.off('call:ended', onEnded); };
  },
}));
