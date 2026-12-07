/**
 * Formatadores pt-BR — GECOR/COADM Cooperforte
 * Formatação rigorosa de moedas (R$ com vírgula), datas (dd/mm/aaaa) e percentuais.
 */

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatadorNumero = new Intl.NumberFormat('pt-BR');

/**
 * Formata um valor numérico em moeda brasileira (R$ 1.234.567,89)
 */
export function formatarMoeda(valor: number): string {
  if (isNaN(valor) || valor === null || valor === undefined) return 'R$ 0,00';
  return formatadorMoeda.format(valor);
}

/**
 * Formata uma data ISO (YYYY-MM-DD) ou objeto Date para o formato brasileiro (dd/mm/aaaa).
 * Trata fusos horários de forma segura evitando regressão de dia por UTC.
 */
export function formatarData(data: string | Date | null | undefined): string {
  if (!data) return '-';

  if (typeof data === 'string') {
    // Se for string no formato YYYY-MM-DD, divide diretamente para evitar problemas de fuso
    const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, ano, mes, dia] = match;
      return `${dia}/${mes}/${ano}`;
    }
  }

  const dateObj = data instanceof Date ? data : new Date(data);
  if (isNaN(dateObj.getTime())) return '-';

  const dia = String(dateObj.getDate()).padStart(2, '0');
  const mes = String(dateObj.getMonth() + 1).padStart(2, '0');
  const ano = dateObj.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata um percentual com vírgula decimal (ex: 85,29%)
 */
export function formatarPercentual(valor: number, casasDecimais = 1): string {
  if (isNaN(valor) || valor === null || valor === undefined) return '0,0%';
  return `${valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  })}%`;
}

/**
 * Formata um número inteiro com separador de milhar (ex: 1.250)
 */
export function formatarNumeroInteiro(valor: number): string {
  if (isNaN(valor) || valor === null || valor === undefined) return '0';
  return formatadorNumero.format(Math.round(valor));
}
