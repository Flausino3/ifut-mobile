import type { ChampionshipType } from '../types';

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
