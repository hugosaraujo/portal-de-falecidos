/**
 * Consultas e agregações sobre o armazenamento em memória (funções puras).
 * Ponto único das regras de agregação: o frontend apenas exibe o que recebe.
 *
 * Indicadores cuja regra ainda não foi validada retornam `null` (ver server/store/limitacoes.ts).
 */

import type {
  AuxilioFuneralDados,
  CompetenciaDisponivel,
  ConsolidacaoMensal,
  IndicadoresVisaoGeral,
  ProcessoResgate,
  SinistroDistribuicao,
  SinistrosDados,
  TipoSeguro,
  ValorApropriadoRubrica,
} from '../../src/types/domain';
import { calcularPercentual } from '../../src/utils/calculations';
import { formatarRotuloCompetencia } from '../../src/utils/formatters';
import type { Store } from './construir';

export const TODAS = 'todas';
export const TODOS = 'todos';

const arredondar = (n: number) => Math.round(n * 100) / 100;

function filtrarPorCompetencia(resgates: ProcessoResgate[], competencia: string): ProcessoResgate[] {
  return competencia === TODAS ? resgates : resgates.filter((r) => r.competencia === competencia);
}

export function consultarResgates(store: Store, filtros: { competencia: string; status: string }): ProcessoResgate[] {
  let lista = filtrarPorCompetencia(store.resgates, filtros.competencia);
  if (filtros.status !== TODOS) lista = lista.filter((r) => r.status === filtros.status);
  return lista;
}

export function consultarCompetencias(store: Store): CompetenciaDisponivel[] {
  const competencias = new Set<string>();
  for (const r of store.resgates) if (r.competencia) competencias.add(r.competencia);
  return [...competencias].sort().map((valor) => ({ valor, rotulo: formatarRotuloCompetencia(valor) }));
}

export function consultarConsolidacao(store: Store, competencia: string): ConsolidacaoMensal[] {
  const grupos = new Map<string, ConsolidacaoMensal>();
  for (const r of store.resgates) {
    if (!r.competencia) continue;
    let g = grupos.get(r.competencia);
    if (!g) {
      g = {
        competencia: r.competencia,
        mesRotulo: formatarRotuloCompetencia(r.competencia),
        quantidadeResgates: 0,
        quantidadeHerdeiros: 0,
        valorApropriado: 0,
        valorNaoApropriado: 0,
        valorTotal: 0,
        registrosIncompletos: { quantidadeHerdeiros: 0, valorApropriado: 0, valorNaoApropriado: 0, valorTotal: 0 },
      };
      grupos.set(r.competencia, g);
    }
    g.quantidadeResgates += 1;
    if (r.quantidadeHerdeiros === null) g.registrosIncompletos.quantidadeHerdeiros += 1;
    else g.quantidadeHerdeiros += r.quantidadeHerdeiros;
    if (r.valorApropriado === null) g.registrosIncompletos.valorApropriado += 1;
    else g.valorApropriado += r.valorApropriado;
    if (r.valorNaoApropriado === null) g.registrosIncompletos.valorNaoApropriado += 1;
    else g.valorNaoApropriado += r.valorNaoApropriado;
    if (r.valorTotal === null) g.registrosIncompletos.valorTotal += 1;
    else g.valorTotal += r.valorTotal;
  }
  return [...grupos.values()]
    .filter((g) => competencia === TODAS || g.competencia === competencia)
    .sort((a, b) => a.competencia.localeCompare(b.competencia))
    .map((g) => ({
      ...g,
      valorApropriado: arredondar(g.valorApropriado),
      valorNaoApropriado: arredondar(g.valorNaoApropriado),
      valorTotal: arredondar(g.valorTotal),
    }));
}

export function consultarAuxilioFuneral(store: Store, competencia: string): AuxilioFuneralDados {
  // Critério de competência não validado: sem série mensal e sem totais por período.
  if (competencia !== TODAS) {
    return {
      mensal: [],
      totais: { orcado: null, realizado: null, saldo: null, percentualUtilizado: null, quantidadeBeneficios: null, pagosSemValor: null },
    };
  }
  const pagos = store.auxilio.filter((a) => a.status === 'pago');
  const realizado = arredondar(pagos.reduce((s, a) => s + (a.valor ?? 0), 0));
  return {
    mensal: [],
    totais: {
      orcado: null,
      realizado,
      saldo: null,
      percentualUtilizado: null,
      quantidadeBeneficios: pagos.length,
      pagosSemValor: pagos.filter((a) => a.valor === null).length,
    },
  };
}

const MODALIDADES: TipoSeguro[] = ['Prestamista', 'FQM'];

export function consultarSinistros(store: Store, filtros: { competencia: string; tipo: string }): SinistrosDados {
  const vazio: SinistrosDados = {
    mensal: [],
    distribuicaoTipo: [],
    totais: {
      avisadosQtd: null,
      avisadosValor: null,
      pagosQtd: null,
      pagosValor: null,
      pagosSemValor: null,
      taxaLiquidacaoQtd: null,
      taxaLiquidacaoValor: null,
      semCoberturaQtd: null,
      ressarcidosQtd: null,
      ressarcidosValor: null,
    },
  };
  // Competência não validada (pendência 2) e "Sem cobertura" como modalidade não confirmada (P9).
  if (filtros.competencia !== TODAS || filtros.tipo === 'Sem cobertura') return vazio;

  const base = filtros.tipo === TODOS ? store.sinistros : store.sinistros.filter((s) => s.tipo === filtros.tipo);
  const pagos = base.filter((s) => s.situacao === 'pago');
  const ressarcidos = base.filter((s) => s.situacao === 'ressarcido');
  const soma = (lista: typeof base) => arredondar(lista.reduce((t, s) => t + (s.valor ?? 0), 0));

  const totalPagoValor = soma(pagos);
  const distribuicaoTipo: SinistroDistribuicao[] = MODALIDADES.map((tipo) => {
    const doTipo = pagos.filter((s) => s.tipo === tipo);
    const valor = soma(doTipo);
    return { tipo, quantidade: doTipo.length, valor, percentual: calcularPercentual(valor, totalPagoValor) };
  }).filter((d) => d.quantidade > 0);

  return {
    mensal: [],
    distribuicaoTipo,
    totais: {
      ...vazio.totais,
      pagosQtd: pagos.length,
      pagosValor: totalPagoValor,
      pagosSemValor: pagos.filter((s) => s.valor === null).length,
      semCoberturaQtd: base.filter((s) => s.situacao === 'sem_cobertura').length,
      ressarcidosQtd: ressarcidos.length,
      ressarcidosValor: soma(ressarcidos),
    },
  };
}

const RUBRICAS: { id: ValorApropriadoRubrica['rubricaId']; nome: string }[] = [
  { id: 'cotas', nome: 'Cotas' },
  { id: 'dap', nome: 'DAP' },
  { id: 'rdc', nome: 'RDC' },
  { id: 'sobras', nome: 'Sobras' },
  { id: 'rendimentos', nome: 'Rendimentos' },
];

export function consultarValoresApropriados(store: Store, competencia: string): ValorApropriadoRubrica[] {
  return RUBRICAS.map(({ id, nome }) => {
    // Rendimentos: sem coluna de valor resgatado na fonte (P12). Período: critério não definido (P14).
    const disponivel = id !== 'rendimentos' && competencia === TODAS;
    return {
      rubricaId: id,
      rubricaNome: nome,
      valorResgatado: disponivel ? store.apropriacao.resgatado[id as keyof Store['apropriacao']['resgatado']] : null,
      valorRestante: null,
      valorTotal: null,
      percentualResgatado: null,
      registrosDesconsiderados:
        id === 'rendimentos' ? 0 : store.apropriacao.desconsiderados[id as keyof Store['apropriacao']['desconsiderados']],
    };
  });
}

export function consultarVisaoGeral(store: Store, competencia: string): IndicadoresVisaoGeral {
  const resgates = filtrarPorCompetencia(store.resgates, competencia);
  const pagos = resgates.filter((r) => r.status === 'pago');
  const auxilio = consultarAuxilioFuneral(store, competencia).totais;
  const sinistros = consultarSinistros(store, { competencia, tipo: TODOS }).totais;

  return {
    totalResgatesPeriodo: resgates.length,
    valorTotalResgatado: arredondar(pagos.reduce((s, r) => s + (r.valorTotal ?? 0), 0)),
    resgatesPagosSemValor: pagos.filter((r) => r.valorTotal === null).length,
    orcamentoAuxilioTotal: auxilio.orcado,
    realizadoAuxilioTotal: auxilio.realizado,
    percentualAuxilioFuneralUsado: auxilio.percentualUtilizado,
    sinistrosPagosQtd: sinistros.pagosQtd,
    sinistrosAvisadosQtd: sinistros.avisadosQtd,
    sinistrosPagosSobreAvisadosPercentual: sinistros.taxaLiquidacaoQtd,
    sinistrosPagosValor: sinistros.pagosValor,
    sinistrosAvisadosValor: sinistros.avisadosValor,
  };
}
