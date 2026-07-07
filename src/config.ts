/**
 * Configuração central do app iFut.
 * Troque a BASE_URL aqui se a API mudar de endereço.
 */
export const API_BASE_URL = 'https://api-ifut.onrender.com/api';

/**
 * A API está no Render (free tier) e hiberna após inatividade.
 * A primeira requisição pode levar até ~50s (cold start), por isso
 * usamos um timeout generoso de 60s.
 */
export const REQUEST_TIMEOUT_MS = 60000;

/**
 * Se a requisição passar deste tempo, mostramos a mensagem
 * "conectando ao servidor…" para o loading não parecer travado.
 */
export const SLOW_REQUEST_HINT_MS = 4000;

/** Chaves usadas no AsyncStorage (mesmas do front web, por consistência). */
export const STORAGE_KEYS = {
  token: 'ifut_token',
  user: 'ifut_user',
  cacheChampionships: 'ifut_cache_championships', // aba "Todos"
  cacheMyChampionships: 'ifut_cache_my_championships', // aba "Meus"
  cacheMyTeams: 'ifut_cache_my_teams',
  // cache de classificação é por campeonato: `ifut_cache_standings_<id>`
  cacheStandingsPrefix: 'ifut_cache_standings_',
  cacheMatchesPrefix: 'ifut_cache_matches_',
} as const;
