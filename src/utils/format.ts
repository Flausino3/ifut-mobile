import type { Championship, ChampionshipType, User } from '../types';

/** Opções de tipo para o formulário (valor enviado à API + rótulo pt-BR). */
export const CHAMPIONSHIP_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'pontos_corridos', label: 'Pontos Corridos' },
  { value: 'mata_mata', label: 'Mata-mata' },
  { value: 'misto', label: 'Misto' },
];

/**
 * Verifica se o usuário logado é o dono (organizador) do campeonato.
 * `organizer.id` vem como string na API; comparamos como string por segurança.
 */
export function isChampionshipOwner(
  championship: Pick<Championship, 'organizer'> | null | undefined,
  user: Pick<User, 'id'> | null | undefined,
): boolean {
  const ownerId = championship?.organizer?.id;
  if (ownerId == null || user?.id == null) return false;
  return String(ownerId) === String(user.id);
}

/**
 * Mapeia o tipo de campeonato para rótulo em pt-BR.
 * A API pode retornar tanto o formato do front (ROUND_ROBIN/KNOCKOUT/MIXED)
 * quanto o do Swagger (pontos_corridos/mata_mata/misto). Tratamos AMBOS.
 */
export function championshipTypeLabel(type?: ChampionshipType): string {
  switch ((type || '').toUpperCase()) {
    case 'ROUND_ROBIN':
    case 'PONTOS_CORRIDOS':
      return 'Pontos Corridos';
    case 'KNOCKOUT':
    case 'MATA_MATA':
      return 'Mata-mata';
    case 'MIXED':
    case 'MISTO':
      return 'Misto';
    default:
      return type ? String(type) : 'Campeonato';
  }
}

/** Formata uma data ISO em dd/mm/aaaa. Retorna '' se inválida. */
export function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Formata data + hora: dd/mm/aaaa às HH:mm. */
export function formatDateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${date} às ${time}`;
}

/** Intervalo de datas "dd/mm/aaaa – dd/mm/aaaa" (ou só início). */
export function formatDateRange(start?: string | null, end?: string | null): string {
  const s = formatDate(start);
  const e = formatDate(end);
  if (s && e) return `${s} – ${e}`;
  return s || e || 'Datas a definir';
}
