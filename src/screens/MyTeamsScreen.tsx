import React, { useCallback, useLayoutEffect } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../services/api';
import { STORAGE_KEYS } from '../config';
import { useCachedResource } from '../hooks/useCachedResource';
import { colors, radius, spacing } from '../theme';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineBanner,
} from '../components/StateViews';
import type { TeamsStackParamList } from '../navigation/types';
import type { Team } from '../types';

type Props = NativeStackScreenProps<TeamsStackParamList, 'MyTeams'>;

const fetchTeams = () => api.listMyTeams();

export default function MyTeamsScreen({ navigation }: Props) {
  const { data, loading, error, fromCache, slow, reload } = useCachedResource<Team[]>(
    STORAGE_KEYS.cacheMyTeams,
    fetchTeams,
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('TeamForm')} hitSlop={8}>
          <Text style={styles.headerBtn}>+ Criar</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const renderItem = useCallback(
    ({ item }: { item: Team }) => (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('TeamDetail', { id: item.id, nome: item.nome })}
      >
        <Text style={styles.cardTitle}>{item.nome}</Text>
        <Text style={styles.cardMeta}>📍 {item.cidade}</Text>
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
        ListEmptyComponent={
          <EmptyView message="Você ainda não tem times. Toque em “+ Criar”." />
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  cardMeta: { color: colors.textMuted, fontSize: 14 },
  headerBtn: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
