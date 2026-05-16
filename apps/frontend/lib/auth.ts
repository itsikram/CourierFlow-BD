import Cookies from 'js-cookie';
import { setAuthToken } from './api';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'user';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export function saveAuth(tokens: AuthTokens, user: AuthUser) {
  Cookies.set(ACCESS_TOKEN_KEY, tokens.accessToken, { expires: 7 });
  Cookies.set(REFRESH_TOKEN_KEY, tokens.refreshToken, { expires: 30 });
  Cookies.set(USER_KEY, JSON.stringify(user), { expires: 7 });
  setAuthToken(tokens.accessToken);
}

export function clearAuth() {
  Cookies.remove(ACCESS_TOKEN_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
  Cookies.remove(USER_KEY);
  setAuthToken(null);
}

export function getAccessToken(): string | undefined {
  return Cookies.get(ACCESS_TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = Cookies.get(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function initAuthFromCookies() {
  const token = getAccessToken();
  if (token) setAuthToken(token);
}
