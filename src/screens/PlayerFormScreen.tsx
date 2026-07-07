import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../services/api';
import { SLOW_REQUEST_HINT_MS } from '../config';
import { colors, spacing } from '../theme';
import { FormError, FormInput, PillSelect, SlowHint, SubmitButton } from '../components/Form';
import type { TeamsStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<TeamsStackParamList, 'PlayerForm'>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const POSITIONS = [
  { value: 'Goleiro', label: 'Goleiro' },
  { value: 'Zagueiro', label: 'Zagueiro' },
  { value: 'Lateral', label: 'Lateral' },
  { value: 'Meia', label: 'Meia' },
  { value: 'Atacante', label: 'Atacante' },
];

export default function PlayerFormScreen({ navigation, route }: Props) {
  const { teamId } = route.params;
  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [posicao, setPosicao] = useState(POSITIONS[0].value);
  const [numeroCamisa, setNumeroCamisa] = useState('');
  const [documento, setDocumento] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const validate = (): string | null => {
    if (!nome.trim()) return 'Informe o nome do jogador.';
    if (!DATE_RE.test(dataNascimento.trim()))
      return 'Data de nascimento inválida (use AAAA-MM-DD).';
    const num = Number(numeroCamisa);
    if (!numeroCamisa.trim() || !Number.isInteger(num) || num <= 0)
      return 'Número da camisa deve ser um inteiro positivo.';
    // documento: EXATAMENTE 11 dígitos (mais que isso quebra a API).
    if (!/^\d{11}$/.test(documento.trim()))
      return 'O documento (CPF) deve ter exatamente 11 dígitos numéricos.';
    return null;
  };

  const onSubmit = async () => {
    if (loading) return;
    setError(null);
    const v = validate();
    if (v) {
      setError(v);
      return; // não chama a API se a validação falhar
    }

    setLoading(true);
    setSlow(false);
    slowTimer.current = setTimeout(() => setSlow(true), SLOW_REQUEST_HINT_MS);
    try {
      await api.createPlayer({
        nome: nome.trim(),
        dataNascimento: dataNascimento.trim(),
        posicao,
        numeroCamisa: Number(numeroCamisa),
        documento: documento.trim(),
        timeId: teamId,
      });
      navigation.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Não foi possível adicionar o jogador.');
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
          label="Nome"
          value={nome}
          onChangeText={setNome}
          placeholder="Nome do jogador"
          editable={!loading}
        />
        <FormInput
          label="Data de nascimento"
          value={dataNascimento}
          onChangeText={setDataNascimento}
          placeholder="AAAA-MM-DD"
          autoCapitalize="none"
          editable={!loading}
        />
        <PillSelect
          label="Posição"
          options={POSITIONS}
          value={posicao}
          onSelect={setPosicao}
          disabled={loading}
        />
        <FormInput
          label="Número da camisa"
          value={numeroCamisa}
          onChangeText={setNumeroCamisa}
          placeholder="Ex.: 10"
          keyboardType="number-pad"
          editable={!loading}
        />
        <FormInput
          label="Documento (CPF)"
          value={documento}
          onChangeText={(t) => setDocumento(t.replace(/\D/g, '').slice(0, 11))}
          placeholder="11 dígitos"
          keyboardType="number-pad"
          maxLength={11}
          hint="Somente números — exatamente 11 dígitos."
          editable={!loading}
        />
        <SubmitButton label="Adicionar jogador" onPress={onSubmit} loading={loading} />
        <SlowHint visible={loading && slow} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
});
