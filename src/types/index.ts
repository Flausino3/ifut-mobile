/**
 * Tipos baseados nas RESPOSTAS REAIS da API (validadas via chamadas diretas),
 * não apenas no Swagger. A API é "mista": alguns recursos vêm em inglês
 * (Championship) e outros em português (Standing, Match). Refletimos isso aqui.
 */

// ---- Auth ----------------------------------------------------------------

export interface User {
  id: string | number;
  name: string;
  email: string;
  role?: string; // ex.: "ORGANIZER"
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthData {
  user: User;
  token: string;
}

// ---- Championship (vem em INGLÊS) ---------------------------------------

/** Tipos possíveis: o front/back real usa inglês; o Swagger usa português. */
export type ChampionshipType =
  | 'ROUND_ROBIN'
  | 'KNOCKOUT'
  | 'MIXED'
  | 'pontos_corridos'
  | 'mata_mata'
  | 'misto'
  | string;

export interface Championship {
  id: number | string;
  name: string;
  description?: string | null;
  type: ChampionshipType;
  startDate?: string | null;
  endDate?: string | null;
  minTeams?: number;
  maxTeams?: number;
  started?: boolean;
  organizer?: { id: string | number; name: string; email: string } | null;
  inscriptionCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

// ---- Standing / Classificação (vem em PORTUGUÊS) ------------------------

export interface Standing {
  posicao: number;
  timeId: number;
  nomeTime: string;
  escudo?: string | null;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldoGols: number;
}

/** Payload de criação/edição de campeonato (campos em INGLÊS). */
export interface ChampionshipInput {
  name: string;
  type: string; // pontos_corridos | mata_mata | misto (a API normaliza p/ ROUND_ROBIN)
  startDate: string; // ISO date (yyyy-mm-dd)
  endDate?: string;
  description?: string;
}

// ---- Team / Time (vem em PORTUGUÊS) ------------------------------------

export interface Team {
  id: number;
  nome: string;
  cidade: string;
  escudo?: string | null;
  fundadoEm?: string | null;
  responsavelId?: number;
  responsavel?: { id: number; nome: string; email?: string } | null;
  jogadores?: Player[];
}

// ---- Player / Jogador (vem em PORTUGUÊS) --------------------------------

export interface Player {
  id: number;
  nome: string;
  apelido?: string | null;
  dataNascimento: string;
  posicao: string;
  numeroCamisa: number;
  documento: string; // CPF — EXATAMENTE 11 dígitos
  timeId: number;
  ativo?: boolean;
}

// ---- Registration / Inscrição (vem em PORTUGUÊS) -----------------------

export type RegistrationStatus = 'pendente' | 'aprovada' | 'rejeitada' | string;

export interface Registration {
  id: number;
  campeonatoId: number;
  timeId: number;
  status: RegistrationStatus;
  motivoRejeicao?: string | null;
  time?: { id: number; nome: string; cidade?: string } | null;
  campeonato?: { id: number; nome: string } | null;
  criadoEm?: string;
}

// ---- Match / Partida (vem em PORTUGUÊS, com objetos aninhados) ----------

export interface Match {
  id: number;
  campeonatoId: number;
  timeCasaId: number;
  timeVisitanteId: number;
  rodada: number;
  dataHora: string;
  local?: string | null;
  status: string; // ex.: "agendada", "finalizada"
  golsTimeCasa: number | null;
  golsTimeVisitante: number | null;
  timeCasa?: { id: number; nome: string } | null;
  timeVisitante?: { id: number; nome: string } | null;
  campeonato?: { id: number; nome: string } | null;
}
