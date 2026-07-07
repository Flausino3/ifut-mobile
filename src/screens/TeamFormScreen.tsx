import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../services/api';
import { SLOW_REQUEST_HINT_MS } from '../config';
import { colors, spacing } from '../theme';
import { FormError, FormInput, SlowHint, SubmitButton } from '../components/Form';
import type { TeamsStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<TeamsStackParamList, 'TeamForm'>;

export default function TeamFormScreen({ navigation }: Props) {
  const [nome, setNome] = useState('');
  const [cidade, setCidade] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onSubmit = async () => {
    if (loading) return;
    setError(null);
    if (!nome.trim()) return setError('Informe o nome do time.');
    if (!cidade.trim()) return setError('Informe a cidade do time.');

    setLoading(true);
    setSlow(false);
    slowTimer.current = setTimeout(() => setSlow(true), SLOW_REQUEST_HINT_MS);
    try {
      await api.createTeam(nome.trim(), cidade.trim());
      navigation.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Não foi possível criar o time.');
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
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FormError message={error} />
        <FormInput
          label="Nome do time"
          value={nome}
          onChangeText={setNome}
          placeholder="Ex.: Leões da Serra"
          editable={!loading}
        />
        <FormInput
          label="Cidade"
          value={cidade}
          onChangeText={setCidade}
          placeholder="Ex.: Ouro Preto"
          editable={!loading}
        />
        <SubmitButton label="Criar time" onPress={onSubmit} loading={loading} />
        <SlowHint visible={loading && slow} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
});
