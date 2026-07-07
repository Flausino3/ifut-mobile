import type { Championship } from '../types';

/** Rotas do stack público (não autenticado). */
export type AuthStackParamList = {
  Login: { successMessage?: string } | undefined;
  Register: undefined;
};

/** Stack de Campeonatos (dentro da aba Campeonatos). */
export type ChampionshipsStackParamList = {
  ChampionshipsList: undefined;
  ChampionshipDetail: { id: number | string; name?: string };
  /** Sem `championship` = criar; com `championship` = editar. */
  ChampionshipForm: { championship?: Championship } | undefined;
};

/** Stack de Times (dentro da aba Meus Times). */
export type TeamsStackParamList = {
  MyTeams: undefined;
  TeamDetail: { id: number; nome: string };
  TeamForm: undefined;
  PlayerForm: { teamId: number; teamName: string };
  RegisterTeam: { teamId: number; teamName: string };
};

/** Abas principais (usuário autenticado ou visitante). */
export type AppTabsParamList = {
  CampeonatosTab: undefined;
  MeusTimesTab: undefined;
  PerfilTab: undefined;
};

/**
 * Compat: telas antigas referenciavam AppStackParamList. Mantemos um alias
 * para o stack de campeonatos, que contém as rotas de detalhe/form.
 */
export type AppStackParamList = ChampionshipsStackParamList;
