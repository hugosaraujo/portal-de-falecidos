/**
 * Cálculos Puros de Negócio — GECOR/COADM Cooperforte
 * Lógica matemática de prazos, competências, saldos e percentuais.
 */

import { PrazoCalculado, StatusProcesso, StatusPrazo } from '../types/domain';

const MS_POR_DIA = 1000 * 60 * 60 * 24;

/**
 * Normaliza uma data para o início do dia (00:00:00.000) no fuso local.
 * Suporta string 'YYYY-MM-DD' ou objeto Date.
 */
export function normalizarDataInicioDia(data: string | Date): Date {
  if (typeof data === 'string') {
    const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, ano, mes, dia] = match;
      return new Date(Number(ano), Number(mes) - 1, Number(dia), 0, 0, 0, 0);
    }
  }

  const d = new Date(data);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

/**
 * Adiciona um número exato de dias corridos a uma data.
 * Respeita viradas de mês, viradas de ano e anos bissextos.
 */
export function adicionarDiasCorridos(dataBase: string | Date, dias: number): Date {
  const d = normalizarDataInicioDia(dataBase);
  d.setDate(d.getDate() + dias);
  return d;
}

/**
 * Calcula a diferença em dias corridos entre duas datas (dataFim - dataInicio).
 */
export function calcularDiferencaDiasCorridos(dataInicio: string | Date, dataFim: string | Date): number {
  const dInicio = normalizarDataInicioDia(dataInicio);
  const dFim = normalizarDataInicioDia(dataFim);

  // Usa UTC para evitar anomalias de horário de verão
  const utcInicio = Date.UTC(dInicio.getFullYear(), dInicio.getMonth(), dInicio.getDate());
  const utcFim = Date.UTC(dFim.getFullYear(), dFim.getMonth(), dFim.getDate());

  return Math.round((utcFim - utcInicio) / MS_POR_DIA);
}

/**
 * Deriva o mês de competência (YYYY-MM) a partir da data de documentação completa.
 * Regra homologada: a data da documentação completa define a competência do resgate.
 */
export function derivarCompetencia(dataDocumentacaoCompleta: string | Date): string {
  const d = normalizarDataInicioDia(dataDocumentacaoCompleta);
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

/**
 * Calcula o prazo de 60 dias corridos a partir da data de documentação completa
 * e determina o status de urgência de acordo com as regras de negócio:
 * - Vencido (< 0 dias restantes): vermelho
 * - Atenção (0 a 10 dias restantes, inclusive vencendo hoje): âmbar
 * - Regular (> 10 dias restantes): neutro
 * - Concluído (processos com status 'pago' ou 'indeferido'): sem destaque de urgência
 */
export function calcularPrazo60Dias(
  dataDocumentacaoCompleta: string | Date,
  statusProcesso: StatusProcesso = 'em_analise',
  dataReferencia: string | Date = new Date()
): PrazoCalculado {
  const dataDocNorm = normalizarDataInicioDia(dataDocumentacaoCompleta);
  const dataRefNorm = normalizarDataInicioDia(dataReferencia);

  // Prazo limite = data da documentação completa + 60 dias corridos
  const dataLimite = adicionarDiasCorridos(dataDocNorm, 60);

  // Dias restantes até a data limite
  const diasRestantes = calcularDiferencaDiasCorridos(dataRefNorm, dataLimite);

  // Formatação dd/mm/aaaa
  const dia = String(dataLimite.getDate()).padStart(2, '0');
  const mes = String(dataLimite.getMonth() + 1).padStart(2, '0');
  const ano = dataLimite.getFullYear();
  const dataLimiteFormatada = `${dia}/${mes}/${ano}`;

  // Processos já finalizados (pago ou indeferido) não recebem destaque de urgência de prazo
  const isConcluido = statusProcesso === 'pago' || statusProcesso === 'indeferido';

  let statusPrazo: StatusPrazo = 'regular';
  let isVencido = false;
  let isAtencao = false;
  let isRegular = true;

  if (isConcluido) {
    statusPrazo = 'concluido';
    isRegular = false;
  } else if (diasRestantes < 0) {
    statusPrazo = 'vencido';
    isVencido = true;
    isRegular = false;
  } else if (diasRestantes <= 10) {
    // 0 <= diasRestantes <= 10 (inclusive quando vence hoje)
    statusPrazo = 'atencao';
    isAtencao = true;
    isRegular = false;
  }

  return {
    dataLimite,
    dataLimiteFormatada,
    diasRestantes,
    statusPrazo,
    isVencido,
    isAtencao,
    isRegular,
    isConcluido,
  };
}

/**
 * Calcula saldo disponível a partir de orçado e realizado.
 */
export function calcularSaldo(orcado: number, realizado: number): number {
  return Number((orcado - realizado).toFixed(2));
}

/**
 * Calcula percentual realizado sobre o orçado/total com tratamento para divisão por zero.
 */
export function calcularPercentual(parte: number, total: number): number {
  if (total <= 0 || isNaN(total) || isNaN(parte)) return 0;
  return Number(((parte / total) * 100).toFixed(2));
}
