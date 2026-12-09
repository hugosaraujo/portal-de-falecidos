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
  SinistrosTotais,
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

type RegistrosSinistro = Store['sinistros'];

function somarValoresSinistros(registros: RegistrosSinistro): number | null {
  const comValor = registros.flatMap(({ valor }) => valor === null ? [] : [valor]);
  if (registros.length > 0 && comValor.length === 0) return null;
  return arredondar(comValor.reduce((total, valor) => total + valor, 0));
}

function resumirSinistros(avisos: RegistrosSinistro, pagos: RegistrosSinistro, ressarcidos: RegistrosSinistro): SinistrosTotais {
  return {
    avisadosQtd: avisos.length,
    avisadosValor: null,
    pagosQtd: pagos.length,
    pagosValor: somarValoresSinistros(pagos),
    pagosSemValor: pagos.filter((s) => s.valor === null).length,
    taxaLiquidacaoQtd: avisos.length > 0 ? calcularPercentual(pagos.length, avisos.length) : null,
    taxaLiquidacaoValor: null,
    semCoberturaQtd: avisos.filter((s) => s.situacao === 'sem_cobertura').length,
    ressarcidosQtd: ressarcidos.length,
    ressarcidosValor: somarValoresSinistros(ressarcidos),
  };
}

export function consultarSinistros(store: Store, filtros: { competencia: string; tipo: string }): SinistrosDados {
  const competencias = new Set<string>();
  const grupos = new Map<string, { avisos: RegistrosSinistro; pagos: RegistrosSinistro; ressarcidos: RegistrosSinistro }>();
  const avisos: RegistrosSinistro = [];
  const pagos: RegistrosSinistro = [];
  const ressarcidos: RegistrosSinistro = [];
  let semCoberturaSemData = 0;

  for (const sinistro of store.sinistros) {
    const { situacao, tipo, dataRecebimento, dataPagamento } = sinistro;
    if (situacao === null) continue;
    const correspondeAoTipo = filtros.tipo === TODOS ||
      (filtros.tipo === 'Sem cobertura' ? situacao === 'sem_cobertura' : tipo === filtros.tipo);

    const registrar = (data: string | null, categoria: 'avisos' | 'pagos' | 'ressarcidos', total: RegistrosSinistro) => {
      const mes = data?.slice(0, 7);
      if (mes) competencias.add(mes);
      if (!correspondeAoTipo || (filtros.competencia !== TODAS && filtros.competencia !== mes)) return;

      // Totais de todos os períodos incluem pagamentos e ressarcimentos sem data.
      if (mes || categoria !== 'avisos') total.push(sinistro);
      if (!mes) return;
      let grupo = grupos.get(mes);
      if (!grupo) {
        grupo = { avisos: [], pagos: [], ressarcidos: [] };
        grupos.set(mes, grupo);
      }
      grupo[categoria].push(sinistro);
    };

    if (correspondeAoTipo && filtros.competencia === TODAS && situacao === 'sem_cobertura' && !dataRecebimento) {
      semCoberturaSemData += 1;
    }
    registrar(dataRecebimento, 'avisos', avisos);
    if (situacao === 'pago') registrar(dataPagamento, 'pagos', pagos);
    if (situacao === 'ressarcido') registrar(dataPagamento, 'ressarcidos', ressarcidos);
  }

  const totais = resumirSinistros(avisos, pagos, ressarcidos);
  const distribuicaoTipo: SinistroDistribuicao[] = MODALIDADES.map((tipo) => {
    const doTipo = pagos.filter((s) => s.tipo === tipo);
    const valor = somarValoresSinistros(doTipo);
    return {
      tipo,
      quantidade: doTipo.length,
      valor,
      percentual: valor === null || totais.pagosValor === null ? null : calcularPercentual(valor, totais.pagosValor),
    };
  }).filter((d) => d.quantidade > 0);

  return {
    competencias: [...competencias].sort().map((valor) => ({ valor, rotulo: formatarRotuloCompetencia(valor) })),
    mensal: [...grupos].sort(([a], [b]) => a.localeCompare(b)).map(([competencia, grupo]) => {
      return {
        competencia,
        mesRotulo: formatarRotuloCompetencia(competencia),
        ...resumirSinistros(grupo.avisos, grupo.pagos, grupo.ressarcidos),
      };
    }),
    distribuicaoTipo,
    totais: { ...totais, semCoberturaQtd: (totais.semCoberturaQtd ?? 0) + semCoberturaSemData },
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
  const sinistrosPagos = store.sinistros.filter((s) => s.situacao === 'pago');

  return {
    totalResgatesPeriodo: resgates.length,
    valorTotalResgatado: arredondar(pagos.reduce((s, r) => s + (r.valorTotal ?? 0), 0)),
    resgatesPagosSemValor: pagos.filter((r) => r.valorTotal === null).length,
    orcamentoAuxilioTotal: auxilio.orcado,
    realizadoAuxilioTotal: auxilio.realizado,
    percentualAuxilioFuneralUsado: auxilio.percentualUtilizado,
    sinistrosPagosQtd: competencia === TODAS ? sinistrosPagos.length : null,
    sinistrosAvisadosQtd: null,
    sinistrosPagosSobreAvisadosPercentual: null,
    sinistrosPagosValor: competencia === TODAS ? (somarValoresSinistros(sinistrosPagos) ?? 0) : null,
    sinistrosAvisadosValor: null,
  };
}
