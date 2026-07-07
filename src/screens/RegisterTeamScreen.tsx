import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../services/api';
import { STORAGE_KEYS } from '../config';
import { useCachedResource } from '../hooks/useCachedResource';
import { championshipTypeLabel, formatDateRange } from '../utils/format';
import { colors, radius, spacing } from '../theme';
import { ErrorView, LoadingView } from '../components/StateViews';
import { FormError } from '../components/Form';
import type { TeamsStackParamList } from '../navigation/types';
import type { Championship } from '../types';

type Props = NativeStackScreenProps<TeamsStackParamList, 'RegisterTeam'>;

const fetchChampionships = () => api.listChampionships();

export default function RegisterTeamScreen({ route, navigation }: Props) {
  const { teamId, teamName } = route.params;
  const { data, loading, error, slow, reload } = useCachedResource<Championship[]>(
    STORAGE_KEYS.cacheChampionships,
    fetchChampionships,
  );

  const [selected, setSelected] = useState<Championship | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = useCallback(async () => {
    if (!selected || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.createRegistration(Number(selected.id), teamId);
      setDone(true);
    } catch (e) {
      setSubmitError(
        e instanceof ApiError ? e.message : 'Não foi possível inscrever o time.',
      );
    } finally {
      setSubmitting(false);
    }
  }, [selected, submitting, teamId]);

  if (loading) return <LoadingView slow={slow} />;
  if (error) return <ErrorView message={error} onRetry={reload} />;

  if (done) {
    return (
      <View style={styles.doneWrap}>
        <Text style={styles.doneIcon}>⏳</Text>
        <Text style={styles.doneTitle}>Inscrição enviada!</Text>
        <Text style={styles.doneText}>
          {teamName} foi inscrito em {selected?.name}. A inscrição fica{' '}
          <Text style={{ color: colors.warning, fontWeight: '700' }}>pendente</Text> até o
          organizador aprovar.
        </Text>
        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.doneBtnText}>Concluir</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.intro}>
        Escolha um campeonato para inscrever <Text style={styles.bold}>{teamName}</Text>:
      </Text>

      <FormError message={submitError} />

      {(data ?? []).map((c) => {
        const active = selected?.id === c.id;
        return (
          <TouchableOpacity
            key={String(c.id)}
            style={[styles.card, active && styles.cardActive]}
            onPress={() => setSelected(c)}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {c.name}
              </Text>
              <Text style={styles.cardMeta}>
                {championshipTypeLabel(c.type)} · {formatDateRange(c.startDate, c.endDate)}
              </Text>
            </View>
            {active && <Text style={styles.check}>✓</Text>}
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={[styles.submit, (!selected || submitting) && styles.submitDisabled]}
        onPress={submit}
        disabled={!selected || submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text style={styles.submitText}>Inscrever time</Text>
        )}
      </TouchableOpacity>
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  intro: { color: colors.text, fontSize: 15, marginBottom: spacing.md },
  bold: { fontWeight: '700' },
  card: {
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
  cardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  cardMeta: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  check: { color: colors.primary, fontSize: 20, fontWeight: '800' },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { color: colors.onPrimary, fontWeight: '700', fontSize: 16 },
  doneWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  doneIcon: { fontSize: 48 },
  doneTitle: { color: colors.text, fontSize: 22, fontWeight: '800' },
  doneText: { color: colors.textMuted, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  doneBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  doneBtnText: { color: colors.onPrimary, fontWeight: '700' },
});
