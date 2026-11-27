import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const expoHostUri = Constants.expoConfig?.hostUri;
const expoHost = expoHostUri ? new URL(`http://${expoHostUri}`).hostname : undefined;
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
const localApiUrl = expoHost && !loopbackHosts.has(expoHost)
  ? `http://${expoHost}:5000/api/v1`
  : undefined;

export const API_URL = localApiUrl || process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
export const SOCKET_URL = API_URL.replace(/\/api\/v1\/?$/, '');

export function resolveImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  try {
    const api = new URL(API_URL);
    const image = new URL(url, api.origin);
    if (['localhost', '127.0.0.1', '[::1]'].includes(image.hostname.toLowerCase())) {
      image.protocol = api.protocol;
      image.host = api.host;
    }
    return image.href;
  } catch {
    return url;
  }
}

export const tokens = {
  get: async () => ({ access: await SecureStore.getItemAsync('wh_access'), refresh: await SecureStore.getItemAsync('wh_refresh') }),
  set: async (access: string, refresh: string) => { await SecureStore.setItemAsync('wh_access', access); await SecureStore.setItemAsync('wh_refresh', refresh); },
  clear: async () => { await SecureStore.deleteItemAsync('wh_access'); await SecureStore.deleteItemAsync('wh_refresh'); },
};

export const api = axios.create({ baseURL: API_URL, timeout: 20000 });
let onLogout: (() => void) | null = null;
export const setLogoutHandler = (fn: () => void) => { onLogout = fn; };

api.interceptors.request.use(async (cfg: InternalAxiosRequestConfig) => {
  const { access } = await tokens.get();
  if (access) cfg.headers.Authorization = `Bearer ${access}`;
  return cfg;
});

let refreshing: Promise<string | null> | null = null;
async function refreshAccess(): Promise<string | null> {
  const { refresh } = await tokens.get();
  if (!refresh) return null;
  try {
    const r = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: refresh });
    await tokens.set(r.data.accessToken, r.data.refreshToken);
    return r.data.accessToken;
  } catch { await tokens.clear(); return null; }
}

api.interceptors.response.use((r) => r, async (error: AxiosError) => {
  const cfg = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
  if (error.response?.status === 401 && cfg && !cfg._retry && !cfg.url?.includes('/auth/')) {
    cfg._retry = true;
    refreshing = refreshing ?? refreshAccess().finally(() => { refreshing = null; });
    const token = await refreshing;
    if (token) { cfg.headers.Authorization = `Bearer ${token}`; return api(cfg); }
    onLogout?.();
  }
  return Promise.reject(error);
});

export const errMsg = (e: unknown): string => {
  const d = (e as AxiosError<{ message?: string | string[] }>)?.response?.data?.message;
  if (Array.isArray(d)) return d[0];
  if (d) return d;
  if ((e as AxiosError)?.code === 'ERR_NETWORK' || (e as AxiosError)?.code === 'ECONNABORTED') return 'Cannot reach the server. Check your connection and API URL.';
  return 'Something went wrong. Please try again.';
};
