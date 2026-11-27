// Native calling modules only exist in a development build, NOT in Expo Go.
// They are loaded lazily so the rest of the app (ordering, chat) still runs in Expo Go.
let cached: any; let tried = false;
export function getWebRTC(): any {
  if (!tried) {
    tried = true;
    try { const m = require('react-native-webrtc'); cached = m?.RTCPeerConnection ? m : null; } catch { cached = null; }
  }
  return cached;
}
export const callsSupported = () => !!getWebRTC();

let inCall: any; let inCallTried = false;
export function getInCall(): any {
  if (!inCallTried) {
    inCallTried = true;
    try { const m = require('react-native-incall-manager'); inCall = m?.default ?? m; } catch { inCall = null; }
  }
  return inCall ?? { start() {}, stop() {}, startRingtone() {}, stopRingtone() {}, setForceSpeakerphoneOn() {} };
}
