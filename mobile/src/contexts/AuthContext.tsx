import * as SplashScreen from "expo-splash-screen";
import { useRouter } from "expo-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { setOnUnauthorized } from "../lib/api";
import { authApi } from "../lib/authApi";
import { storage } from "../lib/storage";
import type {
  LoginPayload,
  SignupPayload,
  UserInfo,
  VerifyOTPPayload,
} from "../lib/types";

SplashScreen.preventAutoHideAsync();

interface AuthState {
  accessToken: string | null;
  user: UserInfo | null;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  signup: (payload: SignupPayload) => Promise<void>;
  verifyOtp: (payload: VerifyOTPPayload) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Register the 401 → logout hook so api.ts can trigger it
  useEffect(() => {
    setOnUnauthorized(() => {
      storage.clearTokens();
      setAccessToken(null);
      setUser(null);
      router.replace("/(auth)/login");
    });
  }, [router]);

  // Boot: load stored token, then fetch user info
  useEffect(() => {
    (async () => {
      try {
        const token = await storage.getAccessToken();
        if (token) {
          setAccessToken(token);
          const info = await authApi.me(token);
          setUser(info);
        }
      } catch {
        // Stale/invalid token — clear it
        await storage.clearTokens();
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
        await SplashScreen.hideAsync();
      }
    })();
  }, []);

  const _saveSession = useCallback(
    async (access: string, refresh: string) => {
      await storage.saveTokens(access, refresh);
      setAccessToken(access);
      const info = await authApi.me(access);
      setUser(info);
    },
    [],
  );

  const signup = useCallback(
    async (payload: SignupPayload) => {
      await authApi.signup(payload);
      router.push({
        pathname: "/(auth)/verify",
        params: { phone: payload.phone },
      });
    },
    [router],
  );

  const verifyOtp = useCallback(
    async (payload: VerifyOTPPayload) => {
      const tokens = await authApi.verifyOtp(payload);
      await _saveSession(tokens.access, tokens.refresh);
      router.replace("/(tabs)/home");
    },
    [router, _saveSession],
  );

  const login = useCallback(
    async (payload: LoginPayload) => {
      const tokens = await authApi.login(payload);
      await _saveSession(tokens.access, tokens.refresh);
      router.replace("/(tabs)/home");
    },
    [router, _saveSession],
  );

  const logout = useCallback(async () => {
    await storage.clearTokens();
    setAccessToken(null);
    setUser(null);
    router.replace("/(auth)/login");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ accessToken, user, isLoading, signup, verifyOtp, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
