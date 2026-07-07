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
  /** true quando há usuário autenticado (login/cadastro) com token. */
  isAuthenticated: boolean;
  /** true no modo visitante: acesso somente leitura, sem token. */
  isGuest: boolean;
  /** true quando o usuário pode escrever (autenticado e não visitante). */
  canWrite: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    nome: string,
    email: string,
    password: string,
    tipo: 'organizador' | 'tecnico',
  ) => Promise<void>;
  /** Entra como visitante (somente leitura, sem autenticar). */
  enterGuest: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(async () => {
    await clearAuth();
    setUserState(null);
    setIsGuest(false);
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
    setIsGuest(false);
    setUserState(auth.user);
  }, []);

  const enterGuest = useCallback(() => {
    // Visitante não tem token: os GETs de leitura da API são públicos.
    setIsGuest(true);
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
      isGuest,
      canWrite: !!user, // visitante (sem user) nunca escreve
      login,
      register,
      enterGuest,
      logout,
    }),
    [user, isGuest, initializing, login, register, enterGuest, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
