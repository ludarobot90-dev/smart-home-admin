import { create } from "zustand";
import { api, signIn, signOut, TOKEN_KEY } from "@/lib/api";
import { stream } from "@/lib/stream";
import type { ApiCurrentUser } from "@/api/stub_new";

interface AuthState {
  token: string | null;
  user: ApiCurrentUser | null;
  loading: boolean;
  error: string | null;
  login: (login: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  loading: false,
  error: null,

  login: async (login, password) => {
    set({ loading: true, error: null });
    try {
      const data = await signIn(login, password);
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) stream.connect(token);
      set({ token, user: data.currentUser ?? null, loading: false });
      return true;
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Ошибка авторизации";
      set({ loading: false, error: msg });
      return false;
    }
  },

  logout: async () => {
    stream.disconnect();
    await signOut();
    set({ token: null, user: null });
  },
}));

// восстановление сессии при загрузке страницы
{
  const saved = localStorage.getItem(TOKEN_KEY);
  if (saved) {
    stream.connect(saved);
  }
}

// маленький хелпер для страниц
export const isAuthenticated = () => Boolean(useAuth.getState().token);
export { api };
