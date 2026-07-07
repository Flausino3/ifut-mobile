import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../services/api';
import { useCachedResource } from '../hooks/useCachedResource';
import {
  championshipTypeLabel,
  formatDateRange,
  formatDateTime,
} from '../utils/format';
import { colors, radius, spacing } from '../theme';
import { ErrorView, LoadingView, OfflineBanner } from '../components/StateViews';
import type { AppStackParamList } from '../navigation/types';
import type { Championship, Match, Standing } from '../types';

type Props = NativeStackScreenProps<AppStackParamList, 'ChampionshipDetail'>;

interface DetailData {
  championship: Championship;
  standings: Standing[];
  matches: Match[];
}

/** Ordena partidas por data/hora crescente. */
function byDate(a: Match, b: Match) {
  return new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime();
}

function isFinished(m: Match) {
  return m.golsTimeCasa != null && m.golsTimeVisitante != null;
}

export default function ChampionshipDetailScreen({ route }: Props) {
  const { id } = route.params;

  const fetcher = useCallback(async (): Promise<DetailData> => {
    const [championship, standings, matches] = await Promise.all([
      api.getChampionship(id),
      api.getStandings(id),
      api.getMatches(id),
    ]);
    return { championship, standings, matches };
  }, [id]);

  const { data, loading, error, fromCache, slow, reload } =
    useCachedResource<DetailData>(`ifut_cache_detail_${id}`, fetcher);

  if (loading) return <LoadingView slow={slow} />;
  if (error || !data) {
    return <ErrorView message={error || 'Dados indisponíveis.'} onRetry={reload} />;
  }

  const { championship, standings, matches } = data;
  // "Próximas" primeiro (agendadas por data), depois as já finalizadas.
  const sorted = [...matches].sort(byDate);
  const upcoming = sorted.filter((m) => !isFinished(m));
  const finished = sorted.filter(isFinished);
  const orderedMatches = [...upcoming, ...finished];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={undefined}
    >
      {fromCache && <OfflineBanner onRetry={reload} />}

      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.title}>{championship.name}</Text>
        <View style={styles.headerRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {championshipTypeLabel(championship.type)}
            </Text>
          </View>
          <Text style={styles.headerDates}>
            {formatDateRange(championship.startDate, championship.endDate)}
          </Text>
        </View>
      </View>

      {/* Classificação */}
      <Text style={styles.sectionTitle}>Classificação</Text>
      {standings.length === 0 ? (
        <Text style={styles.emptySection}>Classificação ainda não disponível.</Text>
      ) : (
        <View style={styles.table}>
          <View style={[styles.row, styles.headRow]}>
            <Text style={[styles.cellPos, styles.headCell]}>#</Text>
            <Text style={[styles.cellTeam, styles.headCell]}>Time</Text>
            <Text style={[styles.cellNum, styles.headCell]}>P</Text>
            <Text style={[styles.cellNum, styles.headCell]}>J</Text>
            <Text style={[styles.cellNum, styles.headCell]}>V</Text>
            <Text style={[styles.cellNum, styles.headCell]}>SG</Text>
          </View>
          {standings.map((s) => (
            <View key={s.timeId} style={styles.row}>
              <Text style={styles.cellPos}>{s.posicao}</Text>
              <Text style={styles.cellTeam} numberOfLines={1}>
                {s.nomeTime}
              </Text>
              <Text style={[styles.cellNum, styles.pts]}>{s.pontos}</Text>
              <Text style={styles.cellNum}>{s.jogos}</Text>
              <Text style={styles.cellNum}>{s.vitorias}</Text>
              <Text style={styles.cellNum}>
                {s.saldoGols > 0 ? `+${s.saldoGols}` : s.saldoGols}
              </Text>
            </View>
          ))}
          <Text style={styles.legend}>
            P: pontos · J: jogos · V: vitórias · SG: saldo de gols
          </Text>
        </View>
      )}

      {/* Próximas Partidas */}
      <Text style={styles.sectionTitle}>Próximas Partidas</Text>
      {orderedMatches.length === 0 ? (
        <Text style={styles.emptySection}>Nenhuma partida agendada.</Text>
      ) : (
        orderedMatches.map((m) => {
          const home = m.timeCasa?.nome ?? `Time ${m.timeCasaId}`;
          const away = m.timeVisitante?.nome ?? `Time ${m.timeVisitanteId}`;
          const finished = isFinished(m);
          return (
            <View key={m.id} style={styles.matchCard}>
              <View style={styles.matchTeams}>
                <Text style={styles.matchTeam} numberOfLines={1}>
                  {home}
                </Text>
                {finished ? (
                  <Text style={styles.matchScore}>
                    {m.golsTimeCasa} × {m.golsTimeVisitante}
                  </Text>
                ) : (
                  <Text style={styles.matchVs}>×</Text>
                )}
                <Text style={[styles.matchTeam, styles.matchTeamRight]} numberOfLines={1}>
                  {away}
                </Text>
              </View>
              <Text style={styles.matchMeta}>
                {finished ? 'Encerrada' : formatDateTime(m.dataHora)}
                {m.local ? ` · ${m.local}` : ''}
              </Text>
            </View>
          );
        })
      )}

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  header: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  headerDates: { color: colors.textMuted, fontSize: 13, flex: 1 },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  emptySection: { color: colors.textMuted, fontStyle: 'italic' },
  table: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headRow: { backgroundColor: colors.surfaceAlt },
  headCell: { color: colors.textMuted, fontWeight: '700', fontSize: 13 },
  cellPos: { width: 28, color: colors.text, fontSize: 14 },
  cellTeam: { flex: 1, color: colors.text, fontSize: 14, paddingRight: spacing.sm },
  cellNum: { width: 34, textAlign: 'center', color: colors.text, fontSize: 14 },
  pts: { fontWeight: '700', color: colors.primary },
  legend: {
    color: colors.textMuted,
    fontSize: 11,
    padding: spacing.sm,
  },
  matchCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  matchTeams: { flexDirection: 'row', alignItems: 'center' },
  matchTeam: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  matchTeamRight: { textAlign: 'right' },
  matchVs: { color: colors.textMuted, marginHorizontal: spacing.md, fontSize: 15 },
  matchScore: {
    color: colors.primary,
    marginHorizontal: spacing.md,
    fontSize: 16,
    fontWeight: '800',
  },
  matchMeta: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
});
