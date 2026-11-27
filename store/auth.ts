import { create } from 'zustand';
import { api, tokens, setLogoutHandler } from '@/services/api';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { registerForPush } from '@/services/push';

export interface User { id: string; fullName: string; email: string; phone: string; avatarUrl?: string | null; type: string }
interface AuthState {
  user: User | null; ready: boolean;
  bootstrap: () => Promise<void>;
  signIn: (d: { user: User; accessToken: string; refreshToken: string }) => Promise<void>;
  signOut: () => Promise<void>; setUser: (u: User) => void;
}
export const useAuth = create<AuthState>((set, get) => ({
  user: null, ready: false,
  bootstrap: async () => {
    setLogoutHandler(() => { void get().signOut(); });
    try {
      const { access, refresh } = await tokens.get();
      if (access || refresh) {
        const { data } = await api.get('/auth/me');
        if (data.type !== 'CUSTOMER') { await tokens.clear(); } else { set({ user: data }); void connectSocket(); void registerForPush(); }
      }
    } catch { /* not signed in */ }
    set({ ready: true });
  },
  signIn: async ({ user, accessToken, refreshToken }) => {
    if (user.type !== 'CUSTOMER') throw new Error('Staff accounts must use the admin dashboard.');
    await tokens.set(accessToken, refreshToken); set({ user }); void connectSocket(); void registerForPush();
  },
  signOut: async () => {
    const { refresh } = await tokens.get();
    if (refresh) api.post('/auth/logout', { refreshToken: refresh }).catch(() => undefined);
    await tokens.clear(); disconnectSocket(); set({ user: null });
  },
  setUser: (user) => set({ user }),
}));
