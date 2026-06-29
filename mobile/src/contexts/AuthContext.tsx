import { useRouter } from "expo-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { authApi } from "../lib/authApi";
import { storage } from "../lib/storage";
import type { LoginPayload, SignupPayload, VerifyOTPPayload } from "../lib/types";

interface AuthState {
  accessToken: string | null;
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    storage.getAccessToken().then((token) => {
      setAccessToken(token);
      setIsLoading(false);
    });
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    await authApi.signup(payload);
    router.push({
      pathname: "/(auth)/verify",
      params: { phone: payload.phone },
    });
  }, [router]);

  const verifyOtp = useCallback(async (payload: VerifyOTPPayload) => {
    const tokens = await authApi.verifyOtp(payload);
    await storage.saveTokens(tokens.access, tokens.refresh);
    setAccessToken(tokens.access);
    router.replace("/(tabs)/home");
  }, [router]);

  const login = useCallback(async (payload: LoginPayload) => {
    const tokens = await authApi.login(payload);
    await storage.saveTokens(tokens.access, tokens.refresh);
    setAccessToken(tokens.access);
    router.replace("/(tabs)/home");
  }, [router]);

  const logout = useCallback(async () => {
    await storage.clearTokens();
    setAccessToken(null);
    router.replace("/(auth)/login");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ accessToken, isLoading, signup, verifyOtp, login, logout }}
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
