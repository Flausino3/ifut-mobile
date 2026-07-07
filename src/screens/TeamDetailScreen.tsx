import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../services/api';
import { useCachedResource } from '../hooks/useCachedResource';
import { colors, radius, spacing } from '../theme';
import { ErrorView, LoadingView, OfflineBanner } from '../components/StateViews';
import type { TeamsStackParamList } from '../navigation/types';
import type { Player } from '../types';

type Props = NativeStackScreenProps<TeamsStackParamList, 'TeamDetail'>;

export default function TeamDetailScreen({ route, navigation }: Props) {
  const { id, nome } = route.params;

  const fetcher = useCallback(() => api.listPlayers(id), [id]);
  const { data, loading, error, fromCache, slow, reload } = useCachedResource<Player[]>(
    `ifut_cache_players_${id}`,
    fetcher,
  );

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  if (loading) return <LoadingView slow={slow} />;
  if (error) return <ErrorView message={error} onRetry={reload} />;

  const players = data ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {fromCache && <OfflineBanner onRetry={reload} />}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.primaryBtn]}
          onPress={() => navigation.navigate('PlayerForm', { teamId: id, teamName: nome })}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryText}>+ Adicionar jogador</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.outlineBtn]}
          onPress={() => navigation.navigate('RegisterTeam', { teamId: id, teamName: nome })}
          activeOpacity={0.85}
        >
          <Text style={styles.outlineText}>Inscrever em campeonato</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Jogadores ({players.length})</Text>
      {players.length === 0 ? (
        <Text style={styles.empty}>
          Nenhum jogador ainda. Toque em “Adicionar jogador”.
        </Text>
      ) : (
        players.map((p) => (
          <View key={p.id} style={styles.playerCard}>
            <View style={styles.numberBadge}>
              <Text style={styles.numberText}>{p.numeroCamisa}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.playerName} numberOfLines={1}>
                {p.nome}
              </Text>
              <Text style={styles.playerMeta}>{p.posicao}</Text>
            </View>
          </View>
        ))
      )}
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  actions: { gap: spacing.md },
  actionBtn: { paddingVertical: spacing.lg, borderRadius: radius.md, alignItems: 'center' },
  primaryBtn: { backgroundColor: colors.primary },
  primaryText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
  outlineBtn: { borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface },
  outlineText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  empty: { color: colors.textMuted, fontStyle: 'italic' },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  numberBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { color: colors.primary, fontWeight: '800' },
  playerName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  playerMeta: { color: colors.textMuted, fontSize: 13 },
});
