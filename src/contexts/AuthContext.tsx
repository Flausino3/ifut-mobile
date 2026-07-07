import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import { api, setUnauthorizedHandler } from '../services/api';
import {
  clearAuth,
  getToken,
  getUser,
  setToken,
  setUser,
} from '../services/storage';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  /** true enquanto verificamos a sessão salva na abertura do app. */
  initializing: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    nome: string,
    email: string,
    password: string,
    tipo: 'organizador' | 'tecnico',
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(async () => {
    await clearAuth();
    setUserState(null);
  }, []);

  // Verificação inicial de sessão: se houver token+user salvos, entra direto.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [token, savedUser] = await Promise.all([getToken(), getUser()]);
        if (active && token && savedUser) {
          setUserState(savedUser);
        }
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Se qualquer requisição retornar 401, a sessão expirou → desloga.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const auth = await api.login(email, password);
    // Persiste token e user via JSON.stringify (chaves ifut_token / ifut_user).
    await Promise.all([setToken(auth.token), setUser(auth.user)]);
    setUserState(auth.user);
  }, []);

  const register = useCallback(
    async (
      nome: string,
      email: string,
      password: string,
      tipo: 'organizador' | 'tecnico',
    ) => {
      const auth = await api.register(nome, email, password, tipo);
      // A API já retorna token no registro → persistimos e entramos direto,
      // igual ao login (mesmas chaves ifut_token / ifut_user).
      await Promise.all([setToken(auth.token), setUser(auth.user)]);
      setUserState(auth.user);
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      isAuthenticated: !!user,
      login,
      register,
      logout,
    }),
    [user, initializing, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
