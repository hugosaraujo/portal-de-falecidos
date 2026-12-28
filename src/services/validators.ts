/**
 * Validador de Esquemas em Tempo de Execução — GECOR/COADM
 * Valida as respostas da API contra o contrato em docs/contrato-de-dados.md.
 * `null` é aceito apenas onde o contrato prevê informação indisponível.
 */

import {
  AuxilioFuneralDados,
  AuxilioFuneralItem,
  CoberturaResgate,
  CompetenciaDisponivel,
  ConsolidacaoMensal,
  Diagnostico,
  IndicadoresVisaoGeral,
  ModuloPortal,
  ProcessoResgate,
  RubricaId,
  SinistroDistribuicao,
  SinistroMensal,
  SinistrosDados,
  StatusProcesso,
  TipoSeguro,
  ValorApropriadoRubrica,
} from '../types/domain';

const STATUS_VALIDOS: StatusProcesso[] = ['em_analise', 'a_pagar', 'pago', 'indeferido'];
const COBERTURAS_RESGATE: CoberturaResgate[] = ['Prestamista', 'FQM', 'indeterminada', 'nao_identificada'];
const TIPOS_SEGURO: TipoSeguro[] = ['Prestamista', 'FQM', 'Sem cobertura'];
const RUBRICAS_VALIDAS: RubricaId[] = ['cotas', 'dap', 'rdc', 'sobras', 'rendimentos'];
const MODULOS: ModuloPortal[] = ['visao-geral', 'resgates', 'consolidacao', 'auxilio-funeral', 'sinistros', 'valores-apropriados'];

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_COMPETENCIA = /^\d{4}-\d{2}$/;

export class ContratoDadosError extends Error {
  constructor(message: string) {
    super(`[Contrato de Dados] Violação de esquema: ${message}`);
    this.name = 'ContratoDadosError';
  }
}

type Registro = Record<string, unknown>;

function objeto(valor: unknown, contexto: string): Registro {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new ContratoDadosError(`${contexto} deve ser um objeto`);
  }
  return valor as Registro;
}

function lista(valor: unknown, contexto: string): unknown[] {
  if (!Array.isArray(valor)) throw new ContratoDadosError(`${contexto} deve ser uma lista (array)`);
  return valor;
}

function texto(o: Registro, campo: string, ctx: string, padrao?: RegExp): string {
  const v = o[campo];
  if (typeof v !== 'string' || !v || (padrao && !padrao.test(v))) {
    throw new ContratoDadosError(`${ctx}: '${campo}' inválido`);
  }
  return v;
}

function textoOuNulo(o: Registro, campo: string, ctx: string, padrao?: RegExp): string | null {
  return o[campo] === null ? null : texto(o, campo, ctx, padrao);
}

function numero(o: Registro, campo: string, ctx: string, minimo = 0): number {
  const v = o[campo];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < minimo) {
    throw new ContratoDadosError(`${ctx}: '${campo}' deve ser número >= ${minimo}`);
  }
  return v;
}

function numeroOuNulo(o: Registro, campo: string, ctx: string, minimo: number | null = 0): number | null {
  if (o[campo] === null) return null;
  return minimo === null ? numero(o, campo, ctx, -Infinity) : numero(o, campo, ctx, minimo);
}

function enumerado<T extends string>(o: Registro, campo: string, ctx: string, valores: readonly T[]): T {
  const v = o[campo];
  if (!valores.includes(v as T)) throw new ContratoDadosError(`${ctx}: '${campo}' inválido (${String(v)})`);
  return v as T;
}

export function validateResgates(data: unknown): ProcessoResgate[] {
  return lista(data, 'resgates').map((item, i) => {
    const ctx = `resgates[${i}]`;
    const o = objeto(item, ctx);
    const numeroProcesso = texto(o, 'numeroProcesso', ctx);
    if (!numeroProcesso.startsWith('#')) {
      throw new ContratoDadosError(`${ctx}: 'numeroProcesso' deve iniciar com '#'`);
    }
    const dataDocumentacaoCompleta = textoOuNulo(o, 'dataDocumentacaoCompleta', ctx, RE_DATA);
    const quantidadeHerdeiros = numeroOuNulo(o, 'quantidadeHerdeiros', ctx);
    const alertas = lista(o.alertas, `${ctx}.alertas`).map((a) => {
      if (typeof a !== 'string') throw new ContratoDadosError(`${ctx}: 'alertas' deve conter apenas textos`);
      return a;
    });
    return {
      id: texto(o, 'id', ctx),
      numeroProcesso,
      status: enumerado(o, 'status', ctx, STATUS_VALIDOS),
      tipo: enumerado(o, 'tipo', ctx, COBERTURAS_RESGATE),
      dataEntrada: textoOuNulo(o, 'dataEntrada', ctx, RE_DATA),
      dataDocumentacaoCompleta,
      dataPagamento: textoOuNulo(o, 'dataPagamento', ctx, RE_DATA),
      quantidadeHerdeiros,
      valorTotal: numeroOuNulo(o, 'valorTotal', ctx),
      valorApropriado: numeroOuNulo(o, 'valorApropriado', ctx),
      valorNaoApropriado: numeroOuNulo(o, 'valorNaoApropriado', ctx),
      // Regra homologada: competência derivada da data da documentação completa.
      competencia: dataDocumentacaoCompleta ? dataDocumentacaoCompleta.substring(0, 7) : null,
      alertas,
    };
  });
}

export function validateConsolidacao(data: unknown): ConsolidacaoMensal[] {
  return lista(data, 'consolidacao').map((item, i) => {
    const ctx = `consolidacao[${i}]`;
    const o = objeto(item, ctx);
    const inc = objeto(o.registrosIncompletos, `${ctx}.registrosIncompletos`);
    return {
      competencia: texto(o, 'competencia', ctx, RE_COMPETENCIA),
      mesRotulo: texto(o, 'mesRotulo', ctx),
      quantidadeResgates: numero(o, 'quantidadeResgates', ctx),
      quantidadeHerdeiros: numero(o, 'quantidadeHerdeiros', ctx),
      valorApropriado: numero(o, 'valorApropriado', ctx),
      valorNaoApropriado: numero(o, 'valorNaoApropriado', ctx),
      valorTotal: numero(o, 'valorTotal', ctx),
      registrosIncompletos: {
        quantidadeHerdeiros: numero(inc, 'quantidadeHerdeiros', ctx),
        valorApropriado: numero(inc, 'valorApropriado', ctx),
        valorNaoApropriado: numero(inc, 'valorNaoApropriado', ctx),
        valorTotal: numero(inc, 'valorTotal', ctx),
      },
    };
  });
}

export function validateAuxilioFuneral(data: unknown): AuxilioFuneralDados {
  const o = objeto(data, 'auxilio-funeral');
  const mensal: AuxilioFuneralItem[] = lista(o.mensal, 'auxilio-funeral.mensal').map((item, i) => {
    const ctx = `auxilio-funeral.mensal[${i}]`;
    const m = objeto(item, ctx);
    return {
      competencia: texto(m, 'competencia', ctx, RE_COMPETENCIA),
      mesRotulo: texto(m, 'mesRotulo', ctx),
      orcado: numeroOuNulo(m, 'orcado', ctx),
      realizado: numeroOuNulo(m, 'realizado', ctx),
      saldo: numeroOuNulo(m, 'saldo', ctx, null),
      percentualUtilizado: numeroOuNulo(m, 'percentualUtilizado', ctx),
      quantidadeBeneficios: numeroOuNulo(m, 'quantidadeBeneficios', ctx),
    };
  });
  const ctx = 'auxilio-funeral.totais';
  const t = objeto(o.totais, ctx);
  return {
    mensal,
    totais: {
      orcado: numeroOuNulo(t, 'orcado', ctx),
      realizado: numeroOuNulo(t, 'realizado', ctx),
      saldo: numeroOuNulo(t, 'saldo', ctx, null),
      percentualUtilizado: numeroOuNulo(t, 'percentualUtilizado', ctx),
      quantidadeBeneficios: numeroOuNulo(t, 'quantidadeBeneficios', ctx),
      pagosSemValor: numeroOuNulo(t, 'pagosSemValor', ctx),
    },
  };
}

export function validateSinistros(data: unknown): SinistrosDados {
  const o = objeto(data, 'sinistros');
  const mensal: SinistroMensal[] = lista(o.mensal, 'sinistros.mensal').map((item, i) => {
    const ctx = `sinistros.mensal[${i}]`;
    const m = objeto(item, ctx);
    return {
      competencia: texto(m, 'competencia', ctx, RE_COMPETENCIA),
      mesRotulo: texto(m, 'mesRotulo', ctx),
      avisadosQtd: numeroOuNulo(m, 'avisadosQtd', ctx),
      avisadosValor: numeroOuNulo(m, 'avisadosValor', ctx),
      pagosQtd: numeroOuNulo(m, 'pagosQtd', ctx),
      pagosValor: numeroOuNulo(m, 'pagosValor', ctx),
      taxaLiquidacaoQtd: numeroOuNulo(m, 'taxaLiquidacaoQtd', ctx),
      taxaLiquidacaoValor: numeroOuNulo(m, 'taxaLiquidacaoValor', ctx),
      pagosSemValor: numeroOuNulo(m, 'pagosSemValor', ctx),
      semCoberturaQtd: numeroOuNulo(m, 'semCoberturaQtd', ctx),
      ressarcidosQtd: numeroOuNulo(m, 'ressarcidosQtd', ctx),
      ressarcidosValor: numeroOuNulo(m, 'ressarcidosValor', ctx),
    };
  });
  const distribuicaoTipo: SinistroDistribuicao[] = lista(o.distribuicaoTipo, 'sinistros.distribuicaoTipo').map((item, i) => {
    const ctx = `sinistros.distribuicaoTipo[${i}]`;
    const d = objeto(item, ctx);
    return {
      tipo: enumerado(d, 'tipo', ctx, TIPOS_SEGURO),
      quantidade: numero(d, 'quantidade', ctx),
      valor: numeroOuNulo(d, 'valor', ctx),
      percentual: numeroOuNulo(d, 'percentual', ctx),
    };
  });
  const ctx = 'sinistros.totais';
  const t = objeto(o.totais, ctx);
  const campos = [
    'avisadosQtd', 'avisadosValor', 'pagosQtd', 'pagosValor', 'pagosSemValor', 'taxaLiquidacaoQtd',
    'taxaLiquidacaoValor', 'semCoberturaQtd', 'ressarcidosQtd', 'ressarcidosValor',
  ] as const;
  const totais = Object.fromEntries(campos.map((c) => [c, numeroOuNulo(t, c, ctx)])) as unknown as SinistrosDados['totais'];
  const competencias = o.competencias === undefined ? undefined : validateCompetencias(o.competencias);
  return { mensal, distribuicaoTipo, totais, ...(competencias && { competencias }) };
}

export function validateValoresApropriados(data: unknown): ValorApropriadoRubrica[] {
  return lista(data, 'valores-apropriados').map((item, i) => {
    const ctx = `valores-apropriados[${i}]`;
    const o = objeto(item, ctx);
    return {
      rubricaId: enumerado(o, 'rubricaId', ctx, RUBRICAS_VALIDAS),
      rubricaNome: texto(o, 'rubricaNome', ctx),
      valorResgatado: numeroOuNulo(o, 'valorResgatado', ctx),
      valorRestante: numeroOuNulo(o, 'valorRestante', ctx),
      valorTotal: numeroOuNulo(o, 'valorTotal', ctx),
      percentualResgatado: numeroOuNulo(o, 'percentualResgatado', ctx),
      registrosDesconsiderados: numero(o, 'registrosDesconsiderados', ctx),
    };
  });
}

export function validateIndicadoresVisaoGeral(data: unknown): IndicadoresVisaoGeral {
  const ctx = 'visao-geral';
  const o = objeto(data, ctx);
  return {
    totalResgatesPeriodo: numero(o, 'totalResgatesPeriodo', ctx),
    valorTotalResgatado: numero(o, 'valorTotalResgatado', ctx),
    resgatesPagosSemValor: numero(o, 'resgatesPagosSemValor', ctx),
    orcamentoAuxilioTotal: numeroOuNulo(o, 'orcamentoAuxilioTotal', ctx),
    realizadoAuxilioTotal: numeroOuNulo(o, 'realizadoAuxilioTotal', ctx),
    percentualAuxilioFuneralUsado: numeroOuNulo(o, 'percentualAuxilioFuneralUsado', ctx),
    sinistrosPagosQtd: numeroOuNulo(o, 'sinistrosPagosQtd', ctx),
    sinistrosAvisadosQtd: numeroOuNulo(o, 'sinistrosAvisadosQtd', ctx),
    sinistrosPagosSobreAvisadosPercentual: numeroOuNulo(o, 'sinistrosPagosSobreAvisadosPercentual', ctx),
    sinistrosPagosValor: numeroOuNulo(o, 'sinistrosPagosValor', ctx),
    sinistrosAvisadosValor: numeroOuNulo(o, 'sinistrosAvisadosValor', ctx),
  };
}

export function validateCompetencias(data: unknown): CompetenciaDisponivel[] {
  return lista(data, 'competencias').map((item, i) => {
    const ctx = `competencias[${i}]`;
    const o = objeto(item, ctx);
    return { valor: texto(o, 'valor', ctx, RE_COMPETENCIA), rotulo: texto(o, 'rotulo', ctx) };
  });
}

export function validateDiagnostico(data: unknown): Diagnostico {
  const o = objeto(data, 'diagnostico');
  const abas = lista(o.abas, 'diagnostico.abas').map((item, i) => {
    const ctx = `diagnostico.abas[${i}]`;
    const a = objeto(item, ctx);
    const linhas = (v: unknown, c: string) =>
      lista(v, c).map((n) => {
        if (typeof n !== 'number') throw new ContratoDadosError(`${c}: deve conter números de linha`);
        return n;
      });
    return {
      aba: texto(a, 'aba', ctx),
      registrosLidos: numero(a, 'registrosLidos', ctx),
      registrosExcluidos: lista(a.registrosExcluidos, `${ctx}.registrosExcluidos`).map((e, j) => {
        const ex = objeto(e, `${ctx}.registrosExcluidos[${j}]`);
        return { motivo: texto(ex, 'motivo', ctx), quantidade: numero(ex, 'quantidade', ctx), linhas: linhas(ex.linhas, ctx) };
      }),
      alertas: lista(a.alertas, `${ctx}.alertas`).map((e, j) => {
        const al = objeto(e, `${ctx}.alertas[${j}]`);
        return {
          codigo: texto(al, 'codigo', ctx),
          coluna: textoOuNulo(al, 'coluna', ctx),
          quantidade: numero(al, 'quantidade', ctx),
          linhas: linhas(al.linhas, ctx),
        };
      }),
    };
  });
  const limitacoes = lista(o.limitacoes, 'diagnostico.limitacoes').map((item, i) => {
    const ctx = `diagnostico.limitacoes[${i}]`;
    const l = objeto(item, ctx);
    return {
      modulo: enumerado(l, 'modulo', ctx, MODULOS),
      indicador: texto(l, 'indicador', ctx),
      motivo: texto(l, 'motivo', ctx),
      pendencia: textoOuNulo(l, 'pendencia', ctx),
    };
  });
  return {
    carregadoEm: texto(o, 'carregadoEm', 'diagnostico'),
    arquivoModificadoEm: texto(o, 'arquivoModificadoEm', 'diagnostico'),
    abas,
    limitacoes,
    ...(o.statusResgateObservados === undefined ? {} : {
      statusResgateObservados: lista(o.statusResgateObservados, 'diagnostico.statusResgateObservados').map((item) => {
        const status = STATUS_VALIDOS.find((codigo) => codigo === item);
        if (!status) throw new ContratoDadosError('diagnostico.statusResgateObservados contém status inválido');
        return status;
      }),
    }),
  };
}
