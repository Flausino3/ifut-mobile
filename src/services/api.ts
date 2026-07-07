import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config';
import { getToken } from './storage';
import type {
  AuthData,
  Championship,
  ChampionshipInput,
  Match,
  Player,
  Registration,
  Standing,
  Team,
  User,
} from '../types';

/**
 * Cliente HTTP centralizado (fetch nativo — sem axios).
 * - Injeta o token automaticamente no header Authorization.
 * - Aplica timeout de 60s (cold start do Render) via AbortController.
 * - Normaliza a resposta no formato { success, data }.
 * - Em 401, limpa a sessão e avisa o app (callback) para voltar ao login.
 */

/** Erro de API com informação amigável para exibir na UI. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Callback registrado pelo AuthContext para reagir a 401 (sessão expirada).
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Se false, não injeta o token (ex.: login). Default: true. */
  auth?: boolean;
  timeoutMs?: number;
}

/** Faz a requisição, valida e retorna o campo `data` já tipado. */
async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, timeoutMs = REQUEST_TIMEOUT_MS } = opts;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e: any) {
    clearTimeout(timer);
    if (e?.name === 'AbortError') {
      throw new ApiError(
        'O servidor demorou demais para responder. Tente novamente.',
        0,
      );
    }
    throw new ApiError('Falha de conexão. Verifique sua internet.', 0);
  }
  clearTimeout(timer);

  // Tenta parsear JSON mesmo em erro (a API retorna { success:false, error }).
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    // resposta sem corpo JSON
  }

  if (res.status === 401) {
    if (onUnauthorized) onUnauthorized();
    throw new ApiError(json?.error || 'Sessão expirada. Faça login novamente.', 401);
  }

  if (!res.ok || (json && json.success === false)) {
    const msg = json?.error || json?.message || `Erro ${res.status} ao acessar a API.`;
    throw new ApiError(msg, res.status);
  }

  // Formato esperado: { success, data }. Se vier "cru", devolve como está.
  return (json && 'data' in json ? json.data : json) as T;
}

// ---- Endpoints -----------------------------------------------------------

export const api = {
  async login(email: string, password: string): Promise<AuthData> {
    // A API aceita tanto `password` quanto `senha`; enviamos ambos por robustez.
    const data = await request<any>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password, senha: password },
    });
    // Fallback tolerante: o objeto de auth pode vir em `data` ou `data.data`.
    const auth: AuthData = data?.token ? data : data?.data;
    if (!auth?.token || !auth?.user) {
      throw new ApiError('Resposta de login inesperada do servidor.', 0);
    }
    return auth;
  },

  async register(
    nome: string,
    email: string,
    password: string,
    tipo: 'organizador' | 'tecnico',
  ): Promise<AuthData> {
    // A API aceita tanto pt (nome/senha/tipo) quanto en (name/password/role);
    // enviamos ambos por robustez (mesma estratégia do login). O registro
    // retorna { success, data: { user, token } } — mesmo formato do login.
    const data = await request<any>('/auth/register', {
      method: 'POST',
      auth: false,
      body: { nome, name: nome, email, senha: password, password, tipo, role: tipo },
    });
    // Fallback tolerante: o objeto de auth pode vir em `data` ou `data.data`.
    const auth: AuthData = data?.token ? data : data?.data;
    if (!auth?.token || !auth?.user) {
      throw new ApiError('Resposta de cadastro inesperada do servidor.', 0);
    }
    return auth;
  },

  me(): Promise<User> {
    return request<User>('/auth/me');
  },

  // ---- Campeonatos --------------------------------------------------------

  listChampionships(): Promise<Championship[]> {
    return request<Championship[]>('/championships');
  },

  /** Campeonatos criados pelo usuário logado (requer token). */
  listMyChampionships(): Promise<Championship[]> {
    return request<Championship[]>('/championships/my');
  },

  getChampionship(id: number | string): Promise<Championship> {
    return request<Championship>(`/championships/${id}`);
  },

  /** Cria campeonato. Campos em INGLÊS: name/type/startDate (+ opcionais). */
  createChampionship(input: ChampionshipInput): Promise<Championship> {
    return request<Championship>('/championships', { method: 'POST', body: input });
  },

  /** Edita campeonato (só o dono; caso contrário a API retorna 403). */
  updateChampionship(
    id: number | string,
    input: Partial<ChampionshipInput>,
  ): Promise<Championship> {
    return request<Championship>(`/championships/${id}`, { method: 'PUT', body: input });
  },

  // ---- Inscrições ---------------------------------------------------------

  /** Inscrições de um campeonato (usado pelo organizador dono). */
  listRegistrations(championshipId: number | string): Promise<Registration[]> {
    return request<Registration[]>(`/registrations/championship/${championshipId}`);
  },

  /** Inscreve um time num campeonato. Campos em PORTUGUÊS. Nasce "pendente". */
  createRegistration(campeonatoId: number, timeId: number): Promise<Registration> {
    return request<Registration>('/registrations', {
      method: 'POST',
      body: { campeonatoId, timeId },
    });
  },

  approveRegistration(id: number): Promise<Registration> {
    return request<Registration>(`/registrations/${id}/approve`, { method: 'PATCH' });
  },

  rejectRegistration(id: number): Promise<Registration> {
    return request<Registration>(`/registrations/${id}/reject`, { method: 'PATCH' });
  },

  // ---- Times / Jogadores --------------------------------------------------

  /** Times do usuário logado (requer token). */
  listMyTeams(): Promise<Team[]> {
    return request<Team[]>('/teams/my');
  },

  /** Cria time. Campos em PORTUGUÊS: nome/cidade. */
  createTeam(nome: string, cidade: string): Promise<Team> {
    return request<Team>('/teams', { method: 'POST', body: { nome, cidade } });
  },

  /** Jogadores de um time. */
  listPlayers(timeId: number): Promise<Player[]> {
    return request<Player[]>(`/players?timeId=${timeId}`);
  },

  /** Cria jogador. Campos em PORTUGUÊS; `documento` deve ter 11 dígitos. */
  createPlayer(input: {
    nome: string;
    dataNascimento: string;
    posicao: string;
    numeroCamisa: number;
    documento: string;
    timeId: number;
  }): Promise<Player> {
    return request<Player>('/players', { method: 'POST', body: input });
  },

  async getStandings(id: number | string): Promise<Standing[]> {
    // Vem em { data: { classificacao: [...] } }; toleramos data direto também.
    const data = await request<any>(`/championships/${id}/standings`);
    if (Array.isArray(data)) return data as Standing[];
    return (data?.classificacao ?? []) as Standing[];
  },

  getMatches(id: number | string): Promise<Match[]> {
    return request<Match[]>(`/championships/${id}/matches`);
  },
};
