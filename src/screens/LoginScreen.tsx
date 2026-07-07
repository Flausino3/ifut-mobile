import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../services/api';
import { SLOW_REQUEST_HINT_MS } from '../config';
import { colors, radius, spacing } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

// Credenciais de teste (NÃO usar como valor inicial dos campos):
//   carlos@ifut.com / senha123
type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation, route }: Props) {
  const { login, enterGuest } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  // Mensagem de sucesso vinda do cadastro (caso a API não retorne token).
  const successMessage = route.params?.successMessage ?? null;
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (slowTimer.current) clearTimeout(slowTimer.current);
    };
  }, []);

  const onSubmit = async () => {
    if (loading) return;
    setError(null);

    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }

    setLoading(true);
    setSlow(false);
    // Se demorar (cold start do Render), mostra aviso para não parecer travado.
    slowTimer.current = setTimeout(() => setSlow(true), SLOW_REQUEST_HINT_MS);

    try {
      await login(email.trim(), password);
      // Sucesso: a navegação troca sozinha (RootNavigator reage ao isAuthenticated).
    } catch (e) {
      const status = e instanceof ApiError ? e.status : -1;
      if (status === 401) {
        setError('E-mail ou senha incorretos. Tente novamente.');
      } else if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError('Não foi possível entrar. Tente novamente.');
      }
    } finally {
      if (slowTimer.current) clearTimeout(slowTimer.current);
      setLoading(false);
      setSlow(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={styles.logo}>
          i<Text style={{ color: colors.primary }}>Fut</Text>
        </Text>
        <Text style={styles.subtitle}>Gestão de campeonatos amadores</Text>

        <View style={styles.form}>
          {successMessage && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          )}

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="seu@email.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            editable={!loading}
          />

          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            editable={!loading}
            onSubmitEditing={onSubmit}
            returnKeyType="go"
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={onSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.buttonText}>Entrar</Text>
            )}
          </TouchableOpacity>

          {loading && slow && (
            <Text style={styles.slowHint}>
              Conectando ao servidor… a primeira conexão pode levar até 1 minuto.
            </Text>
          )}

          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => navigation.navigate('Register')}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>
              Não tem conta? <Text style={styles.linkStrong}>Cadastre-se</Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.guestButton}
            onPress={enterGuest}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.guestButtonText}>Entrar como visitante</Text>
          </TouchableOpacity>
          <Text style={styles.guestHint}>
            Modo somente leitura: veja campeonatos e detalhes sem criar conta.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  logo: { fontSize: 52, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  form: { gap: spacing.sm },
  label: { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  errorBox: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  errorText: { color: colors.danger, fontSize: 14 },
  successBox: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  successText: { color: colors.primary, fontSize: 14 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: colors.onPrimary, fontWeight: '700', fontSize: 16 },
  slowHint: {
    color: colors.warning,
    fontSize: 13,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  linkRow: { marginTop: spacing.xl, alignItems: 'center' },
  linkText: { color: colors.textMuted, fontSize: 14 },
  linkStrong: { color: colors.primary, fontWeight: '700' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textMuted, fontSize: 13 },
  guestButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  guestButtonText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  guestHint: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
