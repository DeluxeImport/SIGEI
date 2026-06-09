import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/auth.store';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/v1`
  : '/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Filtros vacíos no deben viajar como query params: el backend valida enums
  // (estado, prioridad...) y '' no es un valor válido → 400 "Error de validación".
  // Un filtro sin valor = ausente. (Solo aplica a params; el body queda intacto.)
  if (config.params && typeof config.params === 'object') {
    config.params = Object.fromEntries(
      Object.entries(config.params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    );
  }
  return config;
});

// Endpoints que NO deben disparar auto-refresh (evita bucles de refresh).
// Ojo: aquí va solo login/refresh/logout — NO todo "/auth/", porque /auth/me
// es un endpoint protegido normal que sí debe refrescarse en silencio.
const NO_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout'];

// Refresh "single-flight": si varias peticiones reciben 401 a la vez, todas
// esperan al mismo refresh en lugar de lanzar uno cada una.
let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const { refreshToken, setTokens, logout } = useAuthStore.getState();
  if (!refreshToken) throw new Error('no-refresh-token');
  try {
    const { data } = await axios.post<{ data: { accessToken: string; refreshToken: string } }>(
      `${API_BASE}/auth/refresh`,
      { refreshToken },
    );
    setTokens(data.data.accessToken, data.data.refreshToken);
    return data.data.accessToken;
  } catch (e) {
    logout();
    globalThis.location.href = '/login';
    throw e;
  }
}

api.interceptors.response.use(
  r => r,
  async (error: AxiosError<{ message: string | string[] }>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? '';
    const isNoRefresh = NO_REFRESH.some(u => url.includes(u));

    if (error.response?.status === 401 && original && !original._retry && !isNoRefresh) {
      original._retry = true;
      try {
        refreshing ??= refreshAccessToken();
        const newToken = await refreshing;
        original.headers.Authorization = `Bearer ${newToken}`;
        return await api.request(original);
      } catch {
        // refreshAccessToken ya hizo logout + redirect; no mostramos toast.
        throw error;
      } finally {
        refreshing = null;
      }
    }

    const msg = error.response?.data?.message;
    toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error en la solicitud'));
    throw error;
  },
);

export const unwrap = <T>(res: { data: { data: T } }): T => res.data.data;
