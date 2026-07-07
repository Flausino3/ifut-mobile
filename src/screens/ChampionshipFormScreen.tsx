import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../services/api';
import { CHAMPIONSHIP_TYPE_OPTIONS } from '../utils/format';
import { SLOW_REQUEST_HINT_MS } from '../config';
import { colors, spacing } from '../theme';
import { FormError, FormInput, PillSelect, SlowHint, SubmitButton } from '../components/Form';
import type { ChampionshipsStackParamList } from '../navigation/types';
import type { ChampionshipInput } from '../types';

type Props = NativeStackScreenProps<ChampionshipsStackParamList, 'ChampionshipForm'>;

// Data no formato ISO simples yyyy-mm-dd.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function ChampionshipFormScreen({ navigation, route }: Props) {
  const editing = route.params?.championship;
  const isEdit = !!editing;

  const [name, setName] = useState(editing?.name ?? '');
  const [type, setType] = useState<string>(
    // A API só devolve ROUND_ROBIN; ao editar, default para pontos_corridos.
    CHAMPIONSHIP_TYPE_OPTIONS[0].value,
  );
  const [startDate, setStartDate] = useState(
    editing?.startDate ? editing.startDate.slice(0, 10) : '',
  );
  const [endDate, setEndDate] = useState(
    editing?.endDate ? editing.endDate.slice(0, 10) : '',
  );
  const [description, setDescription] = useState(editing?.description ?? '');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const validate = (): string | null => {
    if (!name.trim()) return 'Informe o nome do campeonato.';
    if (!startDate.trim()) return 'Informe a data de início.';
    if (!DATE_RE.test(startDate.trim())) return 'Data de início inválida (use AAAA-MM-DD).';
    if (endDate.trim() && !DATE_RE.test(endDate.trim()))
      return 'Data de fim inválida (use AAAA-MM-DD).';
    return null;
  };

  const onSubmit = async () => {
    if (loading) return;
    setError(null);
    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    const payload: ChampionshipInput = {
      name: name.trim(),
      type,
      startDate: startDate.trim(),
    };
    if (endDate.trim()) payload.endDate = endDate.trim();
    if (description.trim()) payload.description = description.trim();

    setLoading(true);
    setSlow(false);
    slowTimer.current = setTimeout(() => setSlow(true), SLOW_REQUEST_HINT_MS);
    try {
      if (isEdit) {
        // Edição não altera o tipo (a API só armazena ROUND_ROBIN mesmo).
        const { type: _omit, ...editable } = payload;
        await api.updateChampionship(editing!.id, editable);
      } else {
        await api.createChampionship(payload);
      }
      navigation.goBack();
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setError('Apenas o organizador dono pode editar este campeonato.');
      } else if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError('Não foi possível salvar. Tente novamente.');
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
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FormError message={error} />

        <FormInput
          label="Nome"
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Copa IFMG 2026"
          editable={!loading}
        />

        {!isEdit && (
          <PillSelect
            label="Tipo"
            options={CHAMPIONSHIP_TYPE_OPTIONS}
            value={type}
            onSelect={setType}
            disabled={loading}
          />
        )}

        <FormInput
          label="Data de início"
          value={startDate}
          onChangeText={setStartDate}
          placeholder="AAAA-MM-DD"
          autoCapitalize="none"
          editable={!loading}
        />

        <FormInput
          label="Data de fim (opcional)"
          value={endDate}
          onChangeText={setEndDate}
          placeholder="AAAA-MM-DD"
          autoCapitalize="none"
          editable={!loading}
        />

        <FormInput
          label="Descrição (opcional)"
          value={description}
          onChangeText={setDescription}
          placeholder="Detalhes do campeonato"
          multiline
          editable={!loading}
        />

        <SubmitButton
          label={isEdit ? 'Salvar alterações' : 'Criar campeonato'}
          onPress={onSubmit}
          loading={loading}
        />
        <SlowHint visible={loading && slow} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
});
