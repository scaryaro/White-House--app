import { io, Socket } from 'socket.io-client';
import { SOCKET_URL, tokens } from './api';

let socket: Socket | null = null;
export async function connectSocket(): Promise<Socket> {
  if (socket?.connected) return socket;
  const { access } = await tokens.get();
  socket?.disconnect();
  socket = io(SOCKET_URL, { auth: { token: access }, transports: ['websocket'], reconnection: true });
  return socket;
}
export const getSocket = () => socket;
export function disconnectSocket() { socket?.disconnect(); socket = null; }
export const emitAck = <T = any>(ev: string, data: unknown) =>
  new Promise<T>((resolve) => socket?.emit(ev, data, (res: T) => resolve(res)) ?? resolve({ ok: false, error: 'Not connected' } as T));
