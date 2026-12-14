import { Api } from "@/api/stub_new";

export const TOKEN_KEY = "sh_access_token";

// securityWorker: подставляет токен в Authorization для защищённых запросов
export const api = new Api({
  baseURL: "/",
  securityWorker: (token: string | null) => {
    if (!token) return {};
    return { headers: { Authorization: token } };
  },
});

// восстановление сохранённого токена
const saved = localStorage.getItem(TOKEN_KEY);
if (saved) {
  api.setSecurityData(saved);
}

export async function signIn(login: string, password: string) {
  // первичная аутентификация - Basic header, сервер вернёт jwt
  api.setSecurityData(`Basic ${btoa(`${login}:${password}`)}`);
  const { data } = await api.v1.authServiceSignin();
  const token = data.accessToken;
  localStorage.setItem(TOKEN_KEY, token);
  api.setSecurityData(token);
  return data;
}

export async function signOut() {
  try {
    await api.v1.authServiceSignout();
  } catch {
    // ignore - сервер может быть недоступен
  }
  localStorage.removeItem(TOKEN_KEY);
  api.setSecurityData(null);
}
