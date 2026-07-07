import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../services/api';
import { STORAGE_KEYS } from '../config';
import { useCachedResource } from '../hooks/useCachedResource';
import { useAuth } from '../contexts/AuthContext';
import { championshipTypeLabel, formatDateRange } from '../utils/format';
import { colors, radius, spacing } from '../theme';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineBanner,
} from '../components/StateViews';
import type { ChampionshipsStackParamList } from '../navigation/types';
import type { Championship } from '../types';

type Props = NativeStackScreenProps<ChampionshipsStackParamList, 'ChampionshipsList'>;
type Scope = 'all' | 'mine';

export default function ChampionshipsScreen({ navigation }: Props) {
  const { user, canWrite } = useAuth();
  // Visitante não tem token → só a aba "Todos" faz sentido.
  const [scope, setScope] = useState<Scope>('all');

  const cacheKey =
    scope === 'all'
      ? STORAGE_KEYS.cacheChampionships
      : STORAGE_KEYS.cacheMyChampionships;
  const fetcher = useCallback(
    () => (scope === 'all' ? api.listChampionships() : api.listMyChampionships()),
    [scope],
  );
  const { data, loading, error, fromCache, slow, reload } = useCachedResource<
    Championship[]
  >(cacheKey, fetcher);

  // Botão "Criar campeonato" no header (só para quem pode escrever).
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        canWrite ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('ChampionshipForm')}
            hitSlop={8}
          >
            <Text style={styles.headerBtn}>+ Criar</Text>
          </TouchableOpacity>
        ) : null,
    });
  }, [navigation, canWrite]);

  // Recarrega ao voltar para a tela (ex.: após criar/editar).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const renderItem = useCallback(
    ({ item }: { item: Championship }) => (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate('ChampionshipDetail', { id: item.id, name: item.name })
        }
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{championshipTypeLabel(item.type)}</Text>
          </View>
        </View>
        <Text style={styles.cardDates}>
          🗓️ {formatDateRange(item.startDate, item.endDate)}
        </Text>
        {typeof item.inscriptionCount === 'number' && (
          <Text style={styles.cardMeta}>
            {item.inscriptionCount} time(s) inscrito(s)
          </Text>
        )}
      </TouchableOpacity>
    ),
    [navigation],
  );

  return (
    <View style={styles.container}>
      {/* Seletor Todos / Meus — "Meus" só para autenticados. */}
      {canWrite && (
        <View style={styles.tabs}>
          {(['all', 'mine'] as Scope[]).map((s) => {
            const active = scope === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => setScope(s)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {s === 'all' ? 'Todos' : 'Meus'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {fromCache && <OfflineBanner onRetry={reload} />}

      {loading ? (
        <LoadingView slow={slow} />
      ) : error ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.greeting}>
              {canWrite
                ? `Olá, ${user?.name?.split(' ')[0] || 'você'} 👋`
                : 'Modo visitante — somente leitura 👀'}
            </Text>
          }
          ListEmptyComponent={
            <EmptyView
              message={
                scope === 'mine'
                  ? 'Você ainda não criou campeonatos.'
                  : 'Nenhum campeonato encontrado ainda.'
              }
            />
          }
          refreshing={loading}
          onRefresh={reload}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    paddingBottom: 0,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  tabActive: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
  tabText: { color: colors.textMuted, fontWeight: '600' },
  tabTextActive: { color: colors.primary },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  greeting: { color: colors.textMuted, fontSize: 15, marginBottom: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flex: 1 },
  badge: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  cardDates: { color: colors.textMuted, fontSize: 14 },
  cardMeta: { color: colors.textMuted, fontSize: 13 },
  headerBtn: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
