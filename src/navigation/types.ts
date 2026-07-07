/** Rotas do stack público (não autenticado). */
export type AuthStackParamList = {
  Login: { successMessage?: string } | undefined;
  Register: undefined;
};

/** Rotas do stack autenticado. */
export type AppStackParamList = {
  Championships: undefined;
  ChampionshipDetail: { id: number | string; name?: string };
};
