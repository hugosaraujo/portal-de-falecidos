/**
 * Constrói o armazenamento em memória a partir das linhas extraídas da planilha.
 * Aplica normalização, cruzamento de cobertura, detecção de duplicidades e diagnóstico.
 * O resultado não contém inscrições, nomes ou qualquer outro dado pessoal.
 */

import type { Diagnostico, ProcessoResgate, StatusProcesso } from '../../src/types/domain';
import { derivarCompetencia } from '../../src/utils/calculations';
import { criarGeradorIdTemporario, IndiceCobertura, linhasComChaveRepetida, Modalidade } from '../anonymize';
import { ColetorDiagnostico } from '../diagnostics';
import { ChaveAba, ESQUEMA, letraColuna, LinhaExtraida, PlanilhaExtraida } from '../loader/planilha';
import {
  ehRotulo,
  mapearCategoria,
  Normalizado,
  normalizarData,
  normalizarInscricao,
  normalizarInteiro,
  normalizarMoeda,
} from '../normalize';
import { registrarLimitacoes } from './limitacoes';

export type SituacaoSinistro = 'pago' | 'ressarcido' | 'sem_cobertura';
export type RubricaResgatavel = 'cotas' | 'dap' | 'rdc' | 'sobras';

export interface AuxilioInterno {
  status: 'pago' | 'indeferido' | null;
  valor: number | null;
}

export interface SinistroInterno {
  tipo: Modalidade | null;
  situacao: SituacaoSinistro | null;
  dataRecebimento: string | null;
  dataPagamento: string | null;
  valor: number | null;
}

export interface Store {
  resgates: ProcessoResgate[];
  auxilio: AuxilioInterno[];
  /** Somente sinistros considerados nos agregados (exclui subcabeçalho e registros pendentes de P15). */
  sinistros: SinistroInterno[];
  apropriacao: {
    resgatado: Record<RubricaResgatavel, number>;
    desconsiderados: Record<RubricaResgatavel, number>;
  };
  diagnostico: Diagnostico;
}

export interface OpcoesConstrucao {
  carregadoEm: Date;
  arquivoModificadoEm: Date;
  gerarId?: () => { id: string; numeroProcesso: string };
}

const STATUS_RESGATE: Record<string, StatusProcesso> = {
  'EM ANALISE': 'em_analise',
  'A PAGAR': 'a_pagar',
  RESGATADO: 'pago',
  INDEFERIDO: 'indeferido',
};
const STATUS_AUXILIO: Record<string, 'pago' | 'indeferido'> = { PAGO: 'pago', INDEFERIDO: 'indeferido' };
const TIPO_SINISTRO: Record<string, Modalidade> = {
  'SEGURO PRESTAMISTA': 'Prestamista',
  PRESTAMISTA: 'Prestamista',
  FQM: 'FQM',
};
const SITUACAO_SINISTRO: Record<string, SituacaoSinistro> = {
  PAGO: 'pago',
  RESSARCIDO: 'ressarcido',
  'SEM COBERTURA': 'sem_cobertura',
};

function dataLocalIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function letras(chave: ChaveAba): Record<string, string> {
  const mapa: Record<string, string> = {};
  ESQUEMA[chave].colunas.forEach((c, i) => {
    if (c.campo) mapa[c.campo] = letraColuna(i + 1);
  });
  return mapa;
}

/** Auxiliar por linha: normaliza campos registrando alertas no diagnóstico e no próprio registro. */
function criarContexto(diag: ColetorDiagnostico, chave: ChaveAba, item: LinhaExtraida) {
  const aba = ESQUEMA[chave].nome;
  const colunas = letras(chave);
  const alertas: string[] = [];
  return {
    alertas,
    campo<T>(campo: string, resultado: Normalizado<T>): T | null {
      for (const codigo of resultado.alertas) {
        diag.alertar(aba, item.linha, colunas[campo] ?? null, codigo);
        alertas.push(`${campo}:${codigo}`);
      }
      return resultado.valor;
    },
    linha(codigo: string): void {
      diag.alertar(aba, item.linha, null, codigo);
      alertas.push(codigo);
    },
  };
}

export function construirStore(planilha: PlanilhaExtraida, opcoes: OpcoesConstrucao): Store {
  const diag = new ColetorDiagnostico();
  const dataCarga = dataLocalIso(opcoes.carregadoEm);
  const gerarId = opcoes.gerarId ?? criarGeradorIdTemporario();

  // -------------------------------------------------------------------------
  // Sinistro (primeiro, para alimentar o índice de cobertura)
  // -------------------------------------------------------------------------
  const abaSinistro = ESQUEMA.sinistro.nome;
  diag.definirRegistrosLidos(abaSinistro, planilha.sinistro.length);
  const indice = new IndiceCobertura();
  const sinistros: SinistroInterno[] = [];
  const chavesSinistro: { linha: number; chave: string | null }[] = [];
  let aposSubcabecalho = false;
  let sinistrosPendentesP15 = 0;

  for (const item of planilha.sinistro) {
    const c = item.celulas;
    if (ehRotulo(c.inscricao) && (ehRotulo(c.dataEvento) || ehRotulo(c.dataPagamento) || ehRotulo(c.valor))) {
      diag.excluir(abaSinistro, item.linha, 'subcabecalho_embutido');
      aposSubcabecalho = true;
      continue;
    }
    const ctx = criarContexto(diag, 'sinistro', item);
    const inscricao = ctx.campo('inscricao', normalizarInscricao(c.inscricao));
    const tipo = ctx.campo('tipo', mapearCategoria(c.tipo, TIPO_SINISTRO));
    const situacao = ctx.campo('situacao', mapearCategoria(c.situacao, SITUACAO_SINISTRO));
    ctx.campo('dataAviso', normalizarData(c.dataAviso, dataCarga));
    const dataEvento = ctx.campo('dataEvento', normalizarData(c.dataEvento, dataCarga));
    const dataRecebimento = ctx.campo('dataRecebimento', normalizarData(c.dataRecebimento, dataCarga));
    const dataPagamento = ctx.campo('dataPagamento', normalizarData(c.dataPagamento, dataCarga));
    const valor = ctx.campo('valor', normalizarMoeda(c.valor));

    if (situacao === 'pago' && valor === null) ctx.linha('pago_sem_valor');
    if (situacao === 'pago' && dataPagamento === null) ctx.linha('pago_sem_data_pagamento');
    if (dataEvento && dataPagamento && dataPagamento < dataEvento) ctx.linha('pagamento_anterior_ao_evento');

    if (aposSubcabecalho) {
      // Pendência P15: natureza dos registros após o subcabeçalho ainda não confirmada.
      diag.excluir(abaSinistro, item.linha, 'registro_apos_subcabecalho_pendente_P15');
      sinistrosPendentesP15 += 1;
      continue;
    }
    chavesSinistro.push({ linha: item.linha, chave: inscricao });
    if (inscricao && tipo) indice.registrar(inscricao, tipo);
    sinistros.push({ tipo, situacao, dataRecebimento, dataPagamento, valor });
  }
  for (const linha of linhasComChaveRepetida(chavesSinistro)) diag.alertar(abaSinistro, linha, null, 'inscricao_repetida');

  // -------------------------------------------------------------------------
  // Resgates Falecidos Geral
  // -------------------------------------------------------------------------
  const abaResgates = ESQUEMA.resgates.nome;
  diag.definirRegistrosLidos(abaResgates, planilha.resgates.length);
  const resgatesComLinha: { linha: number; inscricao: string | null; registro: ProcessoResgate }[] = [];

  for (const item of planilha.resgates) {
    const c = item.celulas;
    const ctx = criarContexto(diag, 'resgates', item);
    const inscricao = ctx.campo('inscricao', normalizarInscricao(c.inscricao));
    const status = ctx.campo('status', mapearCategoria(c.status, STATUS_RESGATE));
    if (status === null) {
      diag.excluir(abaResgates, item.linha, 'status_ausente_ou_desconhecido');
      continue;
    }
    const dataDoc = ctx.campo('dataDocumentacao', normalizarData(c.dataDocumentacao, dataCarga));
    const dataPagamento = ctx.campo('dataPagamento', normalizarData(c.dataPagamento, dataCarga));
    const valorTotal = ctx.campo('valor', normalizarMoeda(c.valor));
    const valorApropriado = ctx.campo('valorApropriado', normalizarMoeda(c.valorApropriado));
    const quantidadeHerdeiros = ctx.campo('favorecidos', normalizarInteiro(c.favorecidos));

    let valorNaoApropriado: number | null = null;
    if (valorTotal !== null && valorApropriado !== null) {
      const diferenca = Math.round((valorTotal - valorApropriado) * 100) / 100;
      if (diferenca < 0) ctx.linha('apropriado_maior_que_valor');
      else valorNaoApropriado = diferenca;
    }

    if (dataDoc === null) ctx.linha('sem_data_documentacao_valida');
    if (status === 'pago' && dataPagamento === null) ctx.linha('pago_sem_data_pagamento');
    if (status === 'pago' && valorTotal === null) ctx.linha('pago_sem_valor');
    if (status === 'pago' && quantidadeHerdeiros === null) ctx.linha('herdeiros_ausente');
    if (status === 'indeferido' && valorTotal !== null && valorTotal > 0) ctx.linha('indeferido_com_valor');
    if (dataDoc && dataPagamento && dataPagamento < dataDoc) ctx.linha('pagamento_anterior_a_documentacao');

    const tipo = indice.cobertura(inscricao);
    if (tipo === 'indeterminada') ctx.linha('cobertura_indeterminada');
    if (tipo === 'nao_identificada') ctx.linha('cobertura_nao_identificada');

    resgatesComLinha.push({
      linha: item.linha,
      inscricao,
      registro: {
        ...gerarId(),
        status,
        tipo,
        dataEntrada: null,
        dataDocumentacaoCompleta: dataDoc,
        dataPagamento,
        quantidadeHerdeiros,
        valorTotal,
        valorApropriado,
        valorNaoApropriado,
        competencia: dataDoc ? derivarCompetencia(dataDoc) : null,
        alertas: ctx.alertas,
      },
    });
  }
  const repetidosResgates = linhasComChaveRepetida(
    resgatesComLinha.map((r) => ({
      linha: r.linha,
      chave: r.inscricao && r.registro.dataDocumentacaoCompleta ? `${r.inscricao}|${r.registro.dataDocumentacaoCompleta}` : null,
    }))
  );
  for (const r of resgatesComLinha) {
    if (repetidosResgates.has(r.linha)) {
      diag.alertar(abaResgates, r.linha, null, 'possivel_duplicado');
      r.registro.alertas.push('possivel_duplicado');
    }
  }
  const resgates = resgatesComLinha
    .map((r) => r.registro)
    .sort((a, b) => (b.dataDocumentacaoCompleta ?? '').localeCompare(a.dataDocumentacaoCompleta ?? ''));

  // -------------------------------------------------------------------------
  // Auxilio Funeral Geral
  // -------------------------------------------------------------------------
  const abaAuxilio = ESQUEMA.auxilio.nome;
  diag.definirRegistrosLidos(abaAuxilio, planilha.auxilio.length);
  const auxilio: AuxilioInterno[] = [];
  const chavesAuxilio: { linha: number; chave: string | null }[] = [];

  for (const item of planilha.auxilio) {
    const c = item.celulas;
    const ctx = criarContexto(diag, 'auxilio', item);
    const inscricao = ctx.campo('inscricao', normalizarInscricao(c.inscricao));
    if (inscricao === null && !c.inscricao) ctx.linha('inscricao_ausente');
    const status = ctx.campo('status', mapearCategoria(c.status, STATUS_AUXILIO));
    const data = ctx.campo('data', normalizarData(c.data, dataCarga));
    const dataPagamento = ctx.campo('dataPagamento', normalizarData(c.dataPagamento, dataCarga));
    const valor = ctx.campo('valor', normalizarMoeda(c.valor));

    if (status === null) diag.excluir(abaAuxilio, item.linha, 'status_ausente_ou_desconhecido');
    if (status === 'pago' && valor === null) ctx.linha('pago_sem_valor');
    if (status === 'pago' && dataPagamento === null) ctx.linha('pago_sem_data_pagamento');
    if (status === 'indeferido' && valor !== null) ctx.linha('indeferido_com_valor');
    if (data && dataPagamento && dataPagamento < data) ctx.linha('pagamento_anterior_a_data');

    chavesAuxilio.push({ linha: item.linha, chave: inscricao });
    auxilio.push({ status, valor });
  }
  for (const linha of linhasComChaveRepetida(chavesAuxilio)) diag.alertar(abaAuxilio, linha, null, 'possivel_duplicado');

  // -------------------------------------------------------------------------
  // Apropriação de Valores
  // -------------------------------------------------------------------------
  const abaApropriacao = ESQUEMA.apropriacao.nome;
  diag.definirRegistrosLidos(abaApropriacao, planilha.apropriacao.length);
  const rubricas: { rubrica: RubricaResgatavel; saldo: string; resgatado: string }[] = [
    { rubrica: 'cotas', saldo: 'saldoCotas', resgatado: 'resgatadoCotas' },
    { rubrica: 'dap', saldo: 'saldoDap', resgatado: 'resgatadoDap' },
    { rubrica: 'rdc', saldo: 'saldoRdc', resgatado: 'resgatadoRdc' },
    { rubrica: 'sobras', saldo: 'saldoSobras', resgatado: 'resgatadoSobras' },
  ];
  const apropriacao: Store['apropriacao'] = {
    resgatado: { cotas: 0, dap: 0, rdc: 0, sobras: 0 },
    desconsiderados: { cotas: 0, dap: 0, rdc: 0, sobras: 0 },
  };
  const chavesApropriacao: { linha: number; chave: string | null }[] = [];

  for (const item of planilha.apropriacao) {
    const c = item.celulas;
    const ctx = criarContexto(diag, 'apropriacao', item);
    const inscricao = ctx.campo('inscricao', normalizarInscricao(c.inscricao));
    const proposta = normalizarInscricao(c.proposta).valor;
    ctx.campo('dataContabil', normalizarData(c.dataContabil, dataCarga));
    const dataResgate = ctx.campo('dataResgate', normalizarData(c.dataResgate, dataCarga));
    ctx.campo('rendimentosDap', normalizarMoeda(c.rendimentosDap));
    ctx.campo('rendimentosRdc', normalizarMoeda(c.rendimentosRdc));

    let algumResgatado = false;
    for (const r of rubricas) {
      const saldo = ctx.campo(r.saldo, normalizarMoeda(c[r.saldo]));
      const resultado = normalizarMoeda(c[r.resgatado]);
      const resgatado = ctx.campo(r.resgatado, resultado);
      if (resultado.alertas.length > 0) {
        apropriacao.desconsiderados[r.rubrica] += 1;
        diag.excluir(abaApropriacao, item.linha, `valor_resgatado_${r.rubrica}_desconsiderado`);
      }
      if (resgatado !== null) {
        apropriacao.resgatado[r.rubrica] += resgatado;
        if (resgatado > 0) algumResgatado = true;
        if (saldo !== null && resgatado > saldo + 0.005) ctx.linha(`resgatado_${r.rubrica}_maior_que_saldo`);
      }
    }
    if (c.dataResgate && !algumResgatado) ctx.linha('data_resgate_sem_valor_resgatado');
    if (dataResgate === null && algumResgatado) ctx.linha('valor_resgatado_sem_data_valida');

    chavesApropriacao.push({ linha: item.linha, chave: inscricao && proposta ? `${inscricao}|${proposta}` : null });
  }
  for (const r of rubricas) apropriacao.resgatado[r.rubrica] = Math.round(apropriacao.resgatado[r.rubrica] * 100) / 100;
  for (const linha of linhasComChaveRepetida(chavesApropriacao)) {
    diag.alertar(abaApropriacao, linha, null, 'possivel_duplicado_inscricao_proposta');
  }

  const statusResgateObservados = [...new Set(resgates.map((r) => r.status))];
  registrarLimitacoes(diag, {
    statusResgateObservados,
    resgatesSemDataDocumentacao: resgates.filter((r) => r.dataDocumentacaoCompleta === null).length,
    resgatesSemHerdeiros: resgates.filter((r) => r.quantidadeHerdeiros === null).length,
    resgatesSemValorApropriado: resgates.filter((r) => r.valorApropriado === null).length,
    resgatesCoberturaIndeterminada: resgates.filter((r) => r.tipo === 'indeterminada').length,
    resgatesCoberturaNaoIdentificada: resgates.filter((r) => r.tipo === 'nao_identificada').length,
    auxilioPagosSemValor: auxilio.filter((a) => a.status === 'pago' && a.valor === null).length,
    sinistrosPendentesP15,
    apropriacaoDesconsiderados: Object.values(apropriacao.desconsiderados).reduce((s, n) => s + n, 0),
  });

  return {
    resgates,
    auxilio,
    sinistros,
    apropriacao,
    diagnostico: {
      ...diag.gerar(opcoes.carregadoEm, opcoes.arquivoModificadoEm),
      statusResgateObservados,
    },
  };
}
