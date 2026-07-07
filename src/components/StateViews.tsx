import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, spacing } from '../theme';

/** Loading centralizado, com aviso opcional de cold start. */
export function LoadingView({ slow, label }: { slow?: boolean; label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.muted}>{label || 'Carregando…'}</Text>
      {slow && (
        <Text style={styles.slow}>
          Conectando ao servidor… a API pode levar até 1 minuto para acordar.
        </Text>
      )}
    </View>
  );
}

/** Estado de erro com botão de tentar novamente. */
export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorTitle}>Ops!</Text>
      <Text style={styles.muted}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.retry} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

/** Estado vazio (lista sem itens). */
export function EmptyView({ message }: { message: string }) {
  return (
    <View style={styles.center}>
      <Text style={styles.emptyIcon}>🏆</Text>
      <Text style={styles.muted}>{message}</Text>
    </View>
  );
}

/** Aviso discreto de que os dados exibidos vêm do cache. */
export function OfflineBanner({ onRetry }: { onRetry?: () => void }) {
  return (
    <TouchableOpacity
      style={styles.banner}
      onPress={onRetry}
      disabled={!onRetry}
      activeOpacity={0.8}
    >
      <Text style={styles.bannerText}>
        📴 Sem conexão — exibindo dados salvos{onRetry ? ' (toque para atualizar)' : ''}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  muted: { color: colors.textMuted, textAlign: 'center', fontSize: 15 },
  slow: {
    color: colors.warning,
    textAlign: 'center',
    fontSize: 13,
    marginTop: spacing.sm,
  },
  errorTitle: { color: colors.text, fontSize: 22, fontWeight: '700' },
  emptyIcon: { fontSize: 40 },
  retry: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  retryText: { color: colors.onPrimary, fontWeight: '700' },
  banner: {
    backgroundColor: 'rgba(251,191,36,0.14)',
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  bannerText: { color: colors.warning, fontSize: 13, textAlign: 'center' },
});
