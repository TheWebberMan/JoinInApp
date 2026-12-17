import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "./api";
import { tokenStorage } from "./storage";
import type { LoginResponse, SignupInput, User, UserRole } from "./types";

// Porteret fra JoinInWeb/lib/auth.tsx.
// Forskel: web læste tokenet synkront fra localStorage. SecureStore er asynkron,
// så vi læser det én gang ved opstart (ready = false indtil da) og holder det i state.

// Det backenden lægger i JWT'en (se AuthService.signIn)
export interface Session {
  token: string;
  id: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number; // sekunder siden 1970
}

const STORAGE_KEY = "joinin_token";

// base64url → tekst (UTF-8), så navne med æøå afkodes korrekt
function base64UrlDecode(part: string) {
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64 + "===".slice((b64.length + 3) % 4));
  return decodeURIComponent(
    Array.from(binary, (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""),
  );
}

// Afkoder JWT-payloaden (uden at verificere – det gør backenden)
function decodeToken(token: string): Session | null {
  try {
    const payload = JSON.parse(base64UrlDecode(token.split(".")[1]));
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    return { token, id: payload.sub, name: payload.name, email: payload.email, role: payload.role, exp: payload.exp };
  } catch {
    return null;
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

interface AuthContextValue {
  session: Session | null;
  isAdmin: boolean;
  /** false indtil tokenet er læst fra SecureStore */
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  /** Opretter brugeren. Logger IKKE ind – emailen skal bekræftes først. */
  signup: (input: SignupInput) => Promise<{ verificationEmailSent: boolean }>;
  logout: () => void;
  /** api-kald med brugerens token. Logger ud automatisk ved 401. */
  request: <T>(path: string, opts?: { method?: Method; body?: unknown }) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const session = useMemo(() => (token ? decodeToken(token) : null), [token]);

  const setToken = useCallback((value: string | null) => {
    setTokenState(value);
    (value ? tokenStorage.set(STORAGE_KEY, value) : tokenStorage.remove(STORAGE_KEY)).catch(() => {});
  }, []);

  // Læs et gemt token ved opstart. Et udløbet/ugyldigt token slettes i stedet for at blive brugt.
  useEffect(() => {
    tokenStorage
      .get(STORAGE_KEY)
      .then((saved) => {
        if (saved && decodeToken(saved)) setTokenState(saved);
        else if (saved) tokenStorage.remove(STORAGE_KEY);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const logout = useCallback(() => setToken(null), [setToken]);

  // Log ud når tokenet udløber (30 min i backenden)
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => setToken(null), Math.max(session.exp * 1000 - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [session, setToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api<LoginResponse>("/auth/login", { method: "POST", body: { email, password } });
      setToken(res.accesToken);
    },
    [setToken],
  );

  const signup = useCallback(async (input: SignupInput) => {
    const res = await api<User & { verificationEmailSent: boolean }>("/auth/signup", { method: "POST", body: input });
    return { verificationEmailSent: res.verificationEmailSent };
  }, []);

  const request = useCallback(
    async <T,>(path: string, opts: { method?: Method; body?: unknown } = {}) => {
      try {
        return await api<T>(path, { ...opts, token: session?.token });
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && session) {
          setToken(null);
          throw new ApiError("Din session er udløbet – log ind igen.", 401);
        }
        throw err;
      }
    },
    [session, setToken],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ session, isAdmin: session?.role === "ADMIN", ready, login, signup, logout, request }),
    [session, ready, login, signup, logout, request],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth skal bruges inden i <AuthProvider>");
  return ctx;
}
