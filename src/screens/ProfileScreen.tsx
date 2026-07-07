import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { colors, radius, spacing } from '../theme';

/** Mapeia o role técnico da API para rótulo pt-BR. */
function roleLabel(role?: string): string {
  switch ((role || '').toUpperCase()) {
    case 'ORGANIZER':
      return 'Organizador';
    case 'COACH':
      return 'Técnico';
    default:
      return role || '—';
  }
}

export default function ProfileScreen() {
  const { user, isGuest, logout } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {isGuest ? (
          <>
            <Text style={styles.avatar}>👀</Text>
            <Text style={styles.name}>Modo visitante</Text>
            <Text style={styles.muted}>
              Você está navegando sem login, com acesso somente leitura.
              Faça login para criar campeonatos e times.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.avatar}>👤</Text>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.muted}>{user?.email}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{roleLabel(user?.role)}</Text>
            </View>
          </>
        )}
      </View>

      <TouchableOpacity style={styles.logout} onPress={logout} activeOpacity={0.85}>
        <Text style={styles.logoutText}>
          {isGuest ? 'Sair do modo visitante' : 'Sair'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, gap: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: { fontSize: 48 },
  name: { color: colors.text, fontSize: 20, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  badge: {
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  badgeText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  logout: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 15 },
});
