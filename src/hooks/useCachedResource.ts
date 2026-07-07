import { useCallback, useEffect, useRef, useState } from 'react';
import { getCache, setCache } from '../services/storage';
import { ApiError } from '../services/api';
import { SLOW_REQUEST_HINT_MS } from '../config';

interface State<T> {
  data: T | null;
  loading: boolean;
  /** true quando os dados exibidos vêm do cache (API falhou / offline). */
  fromCache: boolean;
  /** mensagem de erro APENAS quando não há nada para exibir. */
  error: string | null;
  /** true quando a requisição está demorando (cold start do Render). */
  slow: boolean;
}

/**
 * Padrão central do trabalho: busca online, salva no AsyncStorage em sucesso e,
 * se a requisição falhar, cai para os dados salvos exibindo aviso "dados salvos".
 */
export function useCachedResource<T>(cacheKey: string, fetcher: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({
    data: null,
    loading: true,
    fromCache: false,
    error: null,
    slow: false,
  });
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (slowTimer.current) clearTimeout(slowTimer.current);
    };
  }, []);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null, slow: false }));
    if (slowTimer.current) clearTimeout(slowTimer.current);
    slowTimer.current = setTimeout(() => {
      if (mounted.current) setState((s) => (s.loading ? { ...s, slow: true } : s));
    }, SLOW_REQUEST_HINT_MS);

    try {
      const data = await fetcher();
      await setCache(cacheKey, data);
      if (mounted.current) {
        setState({ data, loading: false, fromCache: false, error: null, slow: false });
      }
    } catch (e) {
      // API falhou: tenta exibir cache salvo (offline / API dormindo).
      const cached = await getCache<T>(cacheKey);
      if (!mounted.current) return;
      if (cached != null) {
        setState({ data: cached, loading: false, fromCache: true, error: null, slow: false });
      } else {
        const msg =
          e instanceof ApiError ? e.message : 'Não foi possível carregar os dados.';
        setState({ data: null, loading: false, fromCache: false, error: msg, slow: false });
      }
    } finally {
      if (slowTimer.current) clearTimeout(slowTimer.current);
    }
  }, [cacheKey, fetcher]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
