/**
 * Formatadores pt-BR — GECOR/COADM Cooperforte
 * Formatação rigorosa de moedas (R$ com vírgula), datas (dd/mm/aaaa) e percentuais.
 * Valores indisponíveis (null/undefined/NaN) são exibidos como INDISPONIVEL — nunca como zero.
 */

/** Marcador visual de informação indisponível. */
export const INDISPONIVEL = '—';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatadorNumero = new Intl.NumberFormat('pt-BR');

const MESES_ABREVIADOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function indisponivel(valor: number | null | undefined): valor is null | undefined {
  return valor === null || valor === undefined || Number.isNaN(valor);
}

/**
 * Formata um valor numérico em moeda brasileira (R$ 1.234.567,89)
 */
export function formatarMoeda(valor: number | null | undefined): string {
  if (indisponivel(valor)) return INDISPONIVEL;
  return formatadorMoeda.format(valor);
}

/**
 * Formata uma data ISO (YYYY-MM-DD) ou objeto Date para o formato brasileiro (dd/mm/aaaa).
 * Trata fusos horários de forma segura evitando regressão de dia por UTC.
 */
export function formatarData(data: string | Date | null | undefined): string {
  if (!data) return INDISPONIVEL;

  if (typeof data === 'string') {
    // Se for string no formato YYYY-MM-DD, divide diretamente para evitar problemas de fuso
    const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, ano, mes, dia] = match;
      return `${dia}/${mes}/${ano}`;
    }
  }

  const dateObj = data instanceof Date ? data : new Date(data);
  if (isNaN(dateObj.getTime())) return INDISPONIVEL;

  const dia = String(dateObj.getDate()).padStart(2, '0');
  const mes = String(dateObj.getMonth() + 1).padStart(2, '0');
  const ano = dateObj.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata um percentual com vírgula decimal (ex: 85,29%)
 */
export function formatarPercentual(valor: number | null | undefined, casasDecimais = 1): string {
  if (indisponivel(valor)) return INDISPONIVEL;
  return `${valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  })}%`;
}

/**
 * Formata um número inteiro com separador de milhar (ex: 1.250)
 */
export function formatarNumeroInteiro(valor: number | null | undefined): string {
  if (indisponivel(valor)) return INDISPONIVEL;
  return formatadorNumero.format(Math.round(valor));
}

/**
 * Converte uma competência "YYYY-MM" no rótulo de exibição "Mmm/AAAA" (ex.: "Mai/2024").
 */
export function formatarRotuloCompetencia(competencia: string): string {
  const match = competencia.match(/^(\d{4})-(\d{2})$/);
  if (!match) return competencia;
  const mes = Number(match[2]);
  if (mes < 1 || mes > 12) return competencia;
  return `${MESES_ABREVIADOS[mes - 1]}/${match[1]}`;
}
