/**
 * Normalização de células da planilha (funções puras).
 *
 * Princípios:
 * - Nada é corrigido por suposição: datas malformadas, anos incompletos e textos como
 *   "ATÉ dd/mm" resultam em `null` com alerta.
 * - Vazio nunca vira zero.
 * - Resultados de fórmulas consideradas inconsistentes não são usados em valores financeiros.
 */

import type { Celula } from '../loader/xlsx';

export type CodigoAlerta =
  | 'data_invalida'
  | 'data_anterior_2014'
  | 'data_futura'
  | 'valor_invalido'
  | 'valor_negativo'
  | 'formula_inconsistente'
  | 'inteiro_invalido'
  | 'inscricao_invalida'
  | 'texto_desconhecido';

export interface Normalizado<T> {
  valor: T | null;
  /** Alertas de qualidade. Um valor pode ser mantido e ainda assim gerar alerta (ex.: data futura). */
  alertas: CodigoAlerta[];
}

const ANO_MINIMO = 2014;

function vazia(celula: Celula | undefined): boolean {
  return !celula || (celula.tipo === 'texto' && celula.valor.trim() === '');
}

function ok<T>(valor: T, alertas: CodigoAlerta[] = []): Normalizado<T> {
  return { valor, alertas };
}

function nulo(alertas: CodigoAlerta[] = []): Normalizado<never> {
  return { valor: null, alertas };
}

function dataCalendarioValida(ano: number, mes: number, dia: number): boolean {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/**
 * Converte datas nativas do Excel e textos estritamente no formato dd/mm/aaaa para ISO (YYYY-MM-DD).
 * `dataCarga` (YYYY-MM-DD) é usada para sinalizar datas futuras; o valor é mantido.
 */
export function normalizarData(celula: Celula | undefined, dataCarga: string): Normalizado<string> {
  if (vazia(celula)) return nulo();
  let iso: string | null = null;

  if (celula!.tipo === 'data') {
    iso = celula!.valor;
  } else if (celula!.tipo === 'texto') {
    const m = celula!.valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m && dataCalendarioValida(Number(m[3]), Number(m[2]), Number(m[1]))) {
      iso = `${m[3]}-${m[2]}-${m[1]}`;
    }
  }

  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return nulo(['data_invalida']);

  const alertas: CodigoAlerta[] = [];
  if (Number(iso.slice(0, 4)) < ANO_MINIMO) alertas.push('data_anterior_2014');
  if (iso > dataCarga) alertas.push('data_futura');
  return ok(iso, alertas);
}

/**
 * Indica se o texto de uma fórmula é aceitável em um valor financeiro:
 * apenas aritmética com constantes (ex.: "4543.12+2524.34").
 * Referências a células, funções e fórmulas compartilhadas sem texto são inconsistentes.
 */
export function formulaFinanceiraConsistente(formula: string | null | undefined): boolean {
  if (formula === undefined) return true;
  if (formula === null) return false;
  return /^[\d\s.,+\-*/()]+$/.test(formula.replace(/^=/, ''));
}

const PADRAO_MOEDA_BR = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;

/** Converte valores monetários (número ou texto pt-BR, com ou sem "R$") com 2 casas decimais. */
export function normalizarMoeda(celula: Celula | undefined): Normalizado<number> {
  if (vazia(celula)) return nulo();
  const c = celula!;

  if (!formulaFinanceiraConsistente(c.formula)) return nulo(['formula_inconsistente']);

  let numero: number | null = null;
  if (c.tipo === 'numero') {
    numero = c.valor;
  } else if (c.tipo === 'texto') {
    const limpo = c.valor.replace(/ /g, ' ').replace(/^\s*R\$\s*/i, '').trim();
    const negativo = limpo.startsWith('-');
    const semSinal = negativo ? limpo.slice(1).trim() : limpo;
    if (PADRAO_MOEDA_BR.test(semSinal)) {
      numero = Number(semSinal.replace(/\./g, '').replace(',', '.')) * (negativo ? -1 : 1);
    }
  }

  if (numero === null || !Number.isFinite(numero)) return nulo(['valor_invalido']);
  if (numero < 0) return nulo(['valor_negativo']);
  return ok(Math.round(numero * 100) / 100);
}

/** Converte inteiros não negativos (ex.: quantidade de favorecidos). */
export function normalizarInteiro(celula: Celula | undefined): Normalizado<number> {
  if (vazia(celula)) return nulo();
  const c = celula!;
  let numero: number | null = null;
  if (c.tipo === 'numero') numero = c.valor;
  else if (c.tipo === 'texto' && /^\d+$/.test(c.valor.trim())) numero = Number(c.valor.trim());
  if (numero === null || !Number.isInteger(numero) || numero < 0) return nulo(['inteiro_invalido']);
  return ok(numero);
}

/** Inscrição como texto de dígitos (uso exclusivo em memória para cruzamentos). */
export function normalizarInscricao(celula: Celula | undefined): Normalizado<string> {
  if (vazia(celula)) return nulo();
  const c = celula!;
  if (c.tipo === 'numero' && Number.isInteger(c.valor) && c.valor > 0) return ok(String(c.valor));
  if (c.tipo === 'texto' && /^\d+$/.test(c.valor.trim())) return ok(c.valor.trim().replace(/^0+(?=\d)/, ''));
  return nulo(['inscricao_invalida']);
}

/** Texto em caixa alta, sem espaços nas extremidades e sem acentos (para comparação de categorias). */
export function normalizarCategoria(celula: Celula | undefined): string | null {
  if (vazia(celula) || celula!.tipo !== 'texto') return null;
  return celula!.valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

/** Mapeia uma categoria textual usando uma tabela; valores fora da tabela geram alerta. */
export function mapearCategoria<T extends string>(
  celula: Celula | undefined,
  tabela: Record<string, T>
): Normalizado<T> {
  const chave = normalizarCategoria(celula);
  if (chave === null) return vazia(celula) ? nulo() : nulo(['texto_desconhecido']);
  const valor = tabela[chave];
  return valor ? ok(valor) : nulo(['texto_desconhecido']);
}

/** Indica se a célula contém texto que não é número nem data (usado para detectar subcabeçalhos). */
export function ehRotulo(celula: Celula | undefined): boolean {
  return !!celula && celula.tipo === 'texto' && /[A-Za-zÀ-ÿ]/.test(celula.valor);
}
