import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useCachedResource } from '../hooks/useCachedResource';
import {
  championshipTypeLabel,
  formatDateRange,
  formatDateTime,
  isChampionshipOwner,
} from '../utils/format';
import { colors, radius, spacing } from '../theme';
import { ErrorView, LoadingView, OfflineBanner } from '../components/StateViews';
import type { ChampionshipsStackParamList } from '../navigation/types';
import type { Championship, Match, Registration, Standing } from '../types';

type Props = NativeStackScreenProps<ChampionshipsStackParamList, 'ChampionshipDetail'>;

interface DetailData {
  championship: Championship;
  standings: Standing[];
  matches: Match[];
}

function byDate(a: Match, b: Match) {
  return new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime();
}
function isFinished(m: Match) {
  return m.golsTimeCasa != null && m.golsTimeVisitante != null;
}

export default function ChampionshipDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const { user, canWrite } = useAuth();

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

  const championship = data?.championship;
  const isOwner = canWrite && isChampionshipOwner(championship, user);

  // ---- Inscrições (só o organizador dono vê/aprova) ----------------------
  const [regs, setRegs] = useState<Registration[] | null>(null);
  const [regsLoading, setRegsLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<number | null>(null);

  const loadRegs = useCallback(async () => {
    if (!isOwner) {
      setRegs(null);
      return;
    }
    setRegsLoading(true);
    setRegError(null);
    try {
      setRegs(await api.listRegistrations(id));
    } catch (e) {
      setRegError(e instanceof ApiError ? e.message : 'Falha ao carregar inscrições.');
    } finally {
      setRegsLoading(false);
    }
  }, [id, isOwner]);

  useEffect(() => {
    loadRegs();
  }, [loadRegs]);

  // Botão "Editar" no header, só para o dono.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        isOwner && championship ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('ChampionshipForm', { championship })}
            hitSlop={8}
          >
            <Text style={styles.headerBtn}>Editar</Text>
          </TouchableOpacity>
        ) : null,
    });
  }, [navigation, isOwner, championship]);

  // Recarrega ao voltar (ex.: depois de editar o campeonato).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const act = async (regId: number, action: 'approve' | 'reject') => {
    if (actingId) return;
    setActingId(regId);
    setRegError(null);
    try {
      if (action === 'approve') await api.approveRegistration(regId);
      else await api.rejectRegistration(regId);
      await loadRegs();
    } catch (e) {
      setRegError(
        e instanceof ApiError ? e.message : 'Não foi possível processar a inscrição.',
      );
    } finally {
      setActingId(null);
    }
  };

  if (loading) return <LoadingView slow={slow} />;
  if (error || !data || !championship) {
    return <ErrorView message={error || 'Dados indisponíveis.'} onRetry={reload} />;
  }

  const { standings, matches } = data;
  const sorted = [...matches].sort(byDate);
  const orderedMatches = [
    ...sorted.filter((m) => !isFinished(m)),
    ...sorted.filter(isFinished),
  ];
  const pending = (regs ?? []).filter((r) => r.status === 'pendente');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
        {isOwner && <Text style={styles.ownerTag}>Você organiza este campeonato</Text>}
      </View>

      {/* Inscrições pendentes (só o dono) */}
      {isOwner && (
        <>
          <Text style={styles.sectionTitle}>Inscrições pendentes</Text>
          {regsLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} />
          ) : regError ? (
            <View style={styles.regErrorBox}>
              <Text style={styles.regErrorText}>{regError}</Text>
              <TouchableOpacity onPress={loadRegs}>
                <Text style={styles.headerBtn}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          ) : pending.length === 0 ? (
            <Text style={styles.emptySection}>Nenhuma inscrição pendente.</Text>
          ) : (
            pending.map((r) => (
              <View key={r.id} style={styles.regCard}>
                <Text style={styles.regTeam} numberOfLines={1}>
                  {r.time?.nome ?? `Time ${r.timeId}`}
                  {r.time?.cidade ? ` · ${r.time.cidade}` : ''}
                </Text>
                <View style={styles.regActions}>
                  <TouchableOpacity
                    style={[styles.regBtn, styles.approveBtn]}
                    onPress={() => act(r.id, 'approve')}
                    disabled={actingId != null}
                    activeOpacity={0.8}
                  >
                    {actingId === r.id ? (
                      <ActivityIndicator color={colors.onPrimary} size="small" />
                    ) : (
                      <Text style={styles.approveText}>Aprovar</Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.regBtn, styles.rejectBtn]}
                    onPress={() => act(r.id, 'reject')}
                    disabled={actingId != null}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.rejectText}>Rejeitar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </>
      )}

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
  ownerTag: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  headerBtn: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  emptySection: { color: colors.textMuted, fontStyle: 'italic' },
  // Inscrições
  regCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  regTeam: { color: colors.text, fontSize: 15, fontWeight: '600' },
  regActions: { flexDirection: 'row', gap: spacing.md },
  regBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  approveBtn: { backgroundColor: colors.primary },
  approveText: { color: colors.onPrimary, fontWeight: '700' },
  rejectBtn: { borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.surface },
  rejectText: { color: colors.danger, fontWeight: '700' },
  regErrorBox: { gap: spacing.sm, marginBottom: spacing.md },
  regErrorText: { color: colors.danger, fontSize: 14 },
  // Tabela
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
  legend: { color: colors.textMuted, fontSize: 11, padding: spacing.sm },
  // Partidas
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
