import React, { useCallback, useLayoutEffect } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
import type { AppStackParamList } from '../navigation/types';
import type { Championship } from '../types';

type Props = NativeStackScreenProps<AppStackParamList, 'Championships'>;

const fetchChampionships = () => api.listChampionships();

export default function ChampionshipsScreen({ navigation }: Props) {
  const { user, logout } = useAuth();
  const { data, loading, error, fromCache, slow, reload } =
    useCachedResource<Championship[]>(STORAGE_KEYS.cacheChampionships, fetchChampionships);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={logout} hitSlop={8}>
          <Text style={styles.logout}>Sair</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, logout]);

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

  if (loading) return <LoadingView slow={slow} />;
  if (error) return <ErrorView message={error} onRetry={reload} />;

  return (
    <View style={styles.container}>
      {fromCache && <OfflineBanner onRetry={reload} />}
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0] || 'você'} 👋</Text>
        }
        ListEmptyComponent={
          <EmptyView message="Nenhum campeonato encontrado ainda." />
        }
        refreshing={loading}
        onRefresh={reload}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  greeting: {
    color: colors.textMuted,
    fontSize: 15,
    marginBottom: spacing.xs,
  },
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
  logout: { color: colors.primary, fontWeight: '600', fontSize: 15 },
});
