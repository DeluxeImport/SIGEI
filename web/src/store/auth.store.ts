import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

function decodePermisos(token: string): string[] {
  try {
    return JSON.parse(atob(token.split('.')[1])).permisos ?? [];
  } catch {
    return [];
  }
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  permisos: string[];
  setAuth: (user: User, tokens: { accessToken: string; refreshToken: string }) => void;
  setTokens: (access: string, refresh: string) => void;
  logout: () => void;
  hasPermiso: (codigo: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      permisos: [],
      setAuth: (user, tokens) => set({
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        permisos: decodePermisos(tokens.accessToken),
      }),
      setTokens: (accessToken, refreshToken) => set({
        accessToken,
        refreshToken,
        permisos: decodePermisos(accessToken),
      }),
      logout: () => set({ user: null, accessToken: null, refreshToken: null, permisos: [] }),
      hasPermiso: (codigo) => {
        const { permisos, accessToken } = get();
        if (permisos.length > 0) return permisos.includes(codigo);
        if (!accessToken) return false;
        return decodePermisos(accessToken).includes(codigo);
      },
    }),
    {
      name: 'sigei-auth',
      partialize: s => ({ accessToken: s.accessToken, refreshToken: s.refreshToken }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          state.permisos = decodePermisos(state.accessToken);
        }
      },
    },
  ),
);
