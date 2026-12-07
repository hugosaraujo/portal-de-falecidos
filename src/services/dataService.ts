/**
 * Camada de Acesso a Dados — GECOR/COADM Cooperforte
 * Ponto único de isolamento para consumo de dados da aplicação.
 * Nesta fase lê e valida os arquivos JSON locais em runtime;
 * no futuro poderá alternar para chamadas a uma API REST sem que nenhuma tela precise ser alterada.
 */

import rawResgates from '../data/mock/resgates.json';
import rawConsolidacao from '../data/mock/consolidacao.json';
import rawAuxilioFuneral from '../data/mock/auxilio-funeral.json';
import rawSinistros from '../data/mock/sinistros.json';
import rawValoresApropriados from '../data/mock/valores-apropriados.json';

import {
  ProcessoResgate,
  ConsolidacaoMensal,
  AuxilioFuneralItem,
  SinistrosDados,
  ValorApropriadoRubrica,
  IndicadoresVisaoGeral,
  FiltrosGlobais,
} from '../types/domain';

import {
  validateResgates,
  validateConsolidacao,
  validateAuxilioFuneral,
  validateSinistros,
  validateValoresApropriados,
} from './validators';

// Cache interno dos dados validados em runtime
let cachedResgates: ProcessoResgate[] | null = null;
let cachedConsolidacao: ConsolidacaoMensal[] | null = null;
let cachedAuxilioFuneral: AuxilioFuneralItem[] | null = null;
let cachedSinistros: SinistrosDados | null = null;
let cachedValoresApropriados: ValorApropriadoRubrica[] | null = null;

function carregarEValidarTodos(): void {
  if (!cachedResgates) {
    cachedResgates = validateResgates(rawResgates);
  }
  if (!cachedConsolidacao) {
    cachedConsolidacao = validateConsolidacao(rawConsolidacao);
  }
  if (!cachedAuxilioFuneral) {
    cachedAuxilioFuneral = validateAuxilioFuneral(rawAuxilioFuneral);
  }
  if (!cachedSinistros) {
    cachedSinistros = validateSinistros(rawSinistros);
  }
  if (!cachedValoresApropriados) {
    cachedValoresApropriados = validateValoresApropriados(rawValoresApropriados);
  }
}

/**
 * Retorna os processos de resgate aplicando eventuais filtros contextuais
 * (competência derivada da data de documentação completa, status e tipo).
 */
export async function getResgates(filtros?: Partial<FiltrosGlobais>): Promise<ProcessoResgate[]> {
  carregarEValidarTodos();
  let lista = [...(cachedResgates ?? [])];

  if (filtros) {
    if (filtros.competencia && filtros.competencia !== 'todas') {
      lista = lista.filter((item) => item.competencia === filtros.competencia);
    }
    if (filtros.status && filtros.status !== 'todos') {
      lista = lista.filter((item) => item.status === filtros.status);
    }
    if (filtros.tipo && filtros.tipo !== 'todos') {
      lista = lista.filter((item) => item.tipo === filtros.tipo);
    }
  }

  return lista;
}

/**
 * Retorna a série histórica de consolidação mensal.
 */
export async function getConsolidacaoMensal(competencia?: string): Promise<ConsolidacaoMensal[]> {
  carregarEValidarTodos();
  let lista = [...(cachedConsolidacao ?? [])];

  if (competencia && competencia !== 'todas') {
    lista = lista.filter((item) => item.competencia === competencia);
  }

  return lista;
}

/**
 * Retorna a execução orçamentária do Auxílio Funeral.
 */
export async function getAuxilioFuneral(competencia?: string): Promise<AuxilioFuneralItem[]> {
  carregarEValidarTodos();
  let lista = [...(cachedAuxilioFuneral ?? [])];

  if (competencia && competencia !== 'todas') {
    lista = lista.filter((item) => item.competencia === competencia);
  }

  return lista;
}

/**
 * Retorna os dados de Sinistros (série mensal e distribuição por modalidade).
 */
export async function getSinistros(filtros?: { tipo?: string; competencia?: string }): Promise<SinistrosDados> {
  carregarEValidarTodos();
  const dados = cachedSinistros!;

  let mensal = [...dados.mensal];
  let distribuicao = [...dados.distribuicaoTipo];

  if (filtros?.competencia && filtros.competencia !== 'todas') {
    mensal = mensal.filter((item) => item.competencia === filtros.competencia);
  }

  if (filtros?.tipo && filtros.tipo !== 'todos') {
    distribuicao = distribuicao.filter((item) => item.tipo === filtros.tipo);
  }

  return {
    mensal,
    distribuicaoTipo: distribuicao,
  };
}

/**
 * Retorna os demonstrativos das contas de passivo por rubrica contábil.
 */
export async function getValoresApropriados(): Promise<ValorApropriadoRubrica[]> {
  carregarEValidarTodos();
  return [...(cachedValoresApropriados ?? [])];
}

/**
 * Calcula os indicadores agregados para a faixa de topo da Visão Geral:
 * 1. Resgates no período (contagem)
 * 2. Valor total resgatado (R$)
 * 3. % do orçamento do auxílio funeral utilizado
 * 4. Sinistros pagos sobre avisados (% e valores)
 */
export async function getIndicadoresVisaoGeral(competencia?: string): Promise<IndicadoresVisaoGeral> {
  carregarEValidarTodos();

  const resgates = await getResgates({ competencia });
  const auxilio = await getAuxilioFuneral(competencia);
  const sinistros = await getSinistros({ competencia });

  // 1. Resgates no período
  const totalResgatesPeriodo = resgates.length;

  // 2. Valor total resgatado (somente processos pagos na competência)
  const valorTotalResgatado = resgates
    .filter((r) => r.status === 'pago')
    .reduce((acc, curr) => acc + curr.valorTotal, 0);

  // 3. Auxílio funeral
  const orcamentoAuxilioTotal = auxilio.reduce((acc, curr) => acc + curr.orcado, 0);
  const realizadoAuxilioTotal = auxilio.reduce((acc, curr) => acc + curr.realizado, 0);
  const percentualAuxilioFuneralUsado =
    orcamentoAuxilioTotal > 0 ? (realizadoAuxilioTotal / orcamentoAuxilioTotal) * 100 : 0;

  // 4. Sinistros pagos sobre avisados
  const sinistrosAvisadosQtd = sinistros.mensal.reduce((acc, curr) => acc + curr.avisadosQtd, 0);
  const sinistrosPagosQtd = sinistros.mensal.reduce((acc, curr) => acc + curr.pagosQtd, 0);
  const sinistrosAvisadosValor = sinistros.mensal.reduce((acc, curr) => acc + curr.avisadosValor, 0);
  const sinistrosPagosValor = sinistros.mensal.reduce((acc, curr) => acc + curr.pagosValor, 0);
  const sinistrosPagosSobreAvisadosPercentual =
    sinistrosAvisadosQtd > 0 ? (sinistrosPagosQtd / sinistrosAvisadosQtd) * 100 : 0;

  return {
    totalResgatesPeriodo,
    valorTotalResgatado,
    orcamentoAuxilioTotal,
    realizadoAuxilioTotal,
    percentualAuxilioFuneralUsado,
    sinistrosPagosQtd,
    sinistrosAvisadosQtd,
    sinistrosPagosSobreAvisadosPercentual,
    sinistrosPagosValor,
    sinistrosAvisadosValor,
  };
}

/**
 * Retorna a lista de competências disponíveis ordenadas cronologicamente
 */
export async function getCompetenciasDisponiveis(): Promise<{ valor: string; rotulo: string }[]> {
  carregarEValidarTodos();
  const mapa = new Map<string, string>();

  cachedConsolidacao?.forEach((item) => {
    mapa.set(item.competencia, item.mesRotulo);
  });

  return Array.from(mapa.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([valor, rotulo]) => ({ valor, rotulo }));
}
