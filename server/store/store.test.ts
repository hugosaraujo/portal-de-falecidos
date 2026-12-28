// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { calcularPrazo60Dias } from '../../src/utils/calculations';
import { criarGeradorIdTemporario, IndiceCobertura, linhasComChaveRepetida } from '../anonymize';
import { extrairPlanilha } from '../loader/planilha';
import { abrirPastaDeTrabalho } from '../loader/xlsx';
import { DATA_CARGA_TESTE, gerarPlanilhaSintetica } from '../test/fixture';
import { construirStore } from './construir';
import {
  consultarAuxilioFuneral,
  consultarCompetencias,
  consultarConsolidacao,
  consultarResgates,
  consultarSinistros,
  consultarValoresApropriados,
  consultarVisaoGeral,
} from './consultas';

function montarStore() {
  let n = 0;
  return construirStore(extrairPlanilha(abrirPastaDeTrabalho(gerarPlanilhaSintetica())), {
    carregadoEm: DATA_CARGA_TESTE,
    arquivoModificadoEm: DATA_CARGA_TESTE,
    gerarId: () => {
      n += 1;
      const id = `ID${String(n).padStart(6, '0')}`;
      return { id, numeroProcesso: `#TMP-${id}` };
    },
  });
}

const store = montarStore();
const porData = (data: string | null) => store.resgates.filter((r) => r.dataDocumentacaoCompleta === data);
const abaDiag = (nome: string) => store.diagnostico.abas.find((a) => a.aba === nome)!;
const alerta = (aba: string, codigo: string) => abaDiag(aba).alertas.filter((a) => a.codigo === codigo);

describe('cruzamento de cobertura (decisão P2)', () => {
  it('classifica exclusivamente Prestamista, exclusivamente FQM, ambas e nenhuma', () => {
    const indice = new IndiceCobertura();
    indice.registrar('1', 'Prestamista');
    indice.registrar('2', 'FQM');
    indice.registrar('3', 'Prestamista');
    indice.registrar('3', 'FQM');
    expect(indice.cobertura('1')).toBe('Prestamista');
    expect(indice.cobertura('2')).toBe('FQM');
    expect(indice.cobertura('3')).toBe('indeterminada');
    expect(indice.cobertura('4')).toBe('nao_identificada');
    expect(indice.cobertura(null)).toBe('nao_identificada');
  });

  it('aplica a regra aos resgates sem confundir "não identificada" com "Sem cobertura"', () => {
    const tipos = Object.fromEntries(store.resgates.map((r) => [r.dataDocumentacaoCompleta ?? 'sem-data', r.tipo]));
    expect(tipos['2026-01-15']).toBe('FQM');
    expect(tipos['sem-data']).toBe('indeterminada');
    expect(tipos['2026-02-05']).toBe('nao_identificada'); // só aparece após o subcabeçalho (P15)
    expect(tipos['1912-12-16']).toBe('nao_identificada'); // inscrição inválida
    expect(porData('2026-01-10').every((r) => r.tipo === 'Prestamista')).toBe(true);
    expect(store.resgates.some((r) => (r.tipo as string) === 'Sem cobertura')).toBe(false);
  });
});

describe('identificadores temporários', () => {
  it('são únicos dentro da carga mesmo com colisões do gerador aleatório', () => {
    const sequencia = [Buffer.alloc(8, 0), Buffer.alloc(8, 0), Buffer.alloc(8, 1)];
    const gerar = criarGeradorIdTemporario(() => sequencia.shift()!);
    expect(gerar().numeroProcesso).toBe('#TMP-BBBBBBBB');
    expect(gerar().numeroProcesso).toBe('#TMP-CCCCCCCC');
  });

  it('não contêm dígitos (não podem lembrar inscrições)', () => {
    const gerar = criarGeradorIdTemporario();
    for (let i = 0; i < 500; i++) expect(gerar().id).toMatch(/^[BCDFGHJKLMNPQRSTVWXZ]{8}$/);
  });

  it('linhas com chave repetida são identificadas sem devolver a chave', () => {
    expect(
      linhasComChaveRepetida([
        { linha: 2, chave: 'x' },
        { linha: 3, chave: 'y' },
        { linha: 4, chave: 'x' },
        { linha: 5, chave: null },
      ])
    ).toEqual(new Set([2, 4]));
  });
});

describe('resgates', () => {
  it('mapeia status (P1), mantém registros e exclui com justificativa apenas status desconhecido', () => {
    expect(store.resgates).toHaveLength(6);
    expect(store.resgates.filter((r) => r.status === 'pago')).toHaveLength(4);
    expect(store.resgates.filter((r) => r.status === 'indeferido')).toHaveLength(2);
    const exclusoes = abaDiag('Resgates Falecidos Geral').registrosExcluidos;
    expect(exclusoes).toEqual([{ motivo: 'status_ausente_ou_desconhecido', quantidade: 1, linhas: [8] }]);
  });

  it('usa a coluna Data como documentação completa (P3) e não preenche a data de entrada', () => {
    const r = porData('2026-01-15')[0];
    expect(r.competencia).toBe('2026-01');
    expect(r.dataEntrada).toBeNull();
    expect(store.resgates.every((x) => x.dataEntrada === null)).toBe(true);
  });

  it('calcula o prazo de 60 dias a partir da documentação completa', () => {
    const r = porData('2026-02-05')[0];
    const prazo = calcularPrazo60Dias(r.dataDocumentacaoCompleta!, 'em_analise', '2026-03-27');
    expect(prazo.dataLimiteFormatada).toBe('06/04/2026');
    expect(prazo.diasRestantes).toBe(10);
    expect(prazo.statusPrazo).toBe('atencao');
    expect(calcularPrazo60Dias(r.dataDocumentacaoCompleta!, r.status, '2026-03-27').statusPrazo).toBe('concluido');
  });

  it('representa informações ausentes como null, nunca como zero', () => {
    const semData = porData(null)[0];
    expect(semData.competencia).toBeNull();
    expect(semData.dataPagamento).toBeNull();
    expect(semData.valorApropriado).toBeNull();
    expect(semData.valorNaoApropriado).toBeNull();
    expect(semData.valorTotal).toBe(750.5);
    expect(porData('2026-02-05')[0].quantidadeHerdeiros).toBeNull();
  });

  it('registra alertas sem conteúdo pessoal', () => {
    const semData = porData(null)[0];
    expect(semData.alertas).toEqual(
      expect.arrayContaining(['dataDocumentacao:data_invalida', 'dataPagamento:data_invalida', 'pago_sem_data_pagamento', 'cobertura_indeterminada'])
    );
    expect(porData('2026-01-10').every((r) => r.alertas.includes('possivel_duplicado'))).toBe(true);
    expect(porData('1912-12-16')[0].alertas).toEqual(
      expect.arrayContaining(['dataDocumentacao:data_anterior_2014', 'inscricao:inscricao_invalida'])
    );
    expect(alerta('Resgates Falecidos Geral', 'data_invalida').find((a) => a.coluna === 'A')?.linhas).toEqual([4]);
  });
});

describe('agregações', () => {
  it('consolida por competência da documentação completa e sinaliza somas parciais', () => {
    const consolidacao = consultarConsolidacao(store, 'todas');
    expect(consolidacao.map((c) => c.competencia)).toEqual(['1912-12', '2026-01', '2026-02']);
    const jan = consolidacao.find((c) => c.competencia === '2026-01')!;
    expect(jan).toMatchObject({
      mesRotulo: 'Jan/2026',
      quantidadeResgates: 3,
      quantidadeHerdeiros: 3,
      valorApropriado: 200.25,
      valorNaoApropriado: 900.25,
      valorTotal: 1100.5,
      registrosIncompletos: { quantidadeHerdeiros: 1, valorApropriado: 0, valorNaoApropriado: 0, valorTotal: 0 },
    });
    expect(consultarConsolidacao(store, '2026-02')).toHaveLength(1);
  });

  it('lista competências disponíveis apenas a partir dos resgates', () => {
    expect(consultarCompetencias(store)).toEqual([
      { valor: '1912-12', rotulo: 'Dez/1912' },
      { valor: '2026-01', rotulo: 'Jan/2026' },
      { valor: '2026-02', rotulo: 'Fev/2026' },
    ]);
  });

  it('filtra resgates por competência e status', () => {
    expect(consultarResgates(store, { competencia: '2026-01', status: 'todos' })).toHaveLength(3);
    expect(consultarResgates(store, { competencia: 'todas', status: 'indeferido' })).toHaveLength(2);
    expect(consultarResgates(store, { competencia: 'todas', status: 'em_analise' })).toHaveLength(0);
  });

  it('auxílio funeral: realizado disponível, orçamento indisponível e sem totais por período', () => {
    expect(consultarAuxilioFuneral(store, 'todas')).toEqual({
      mensal: [],
      totais: { orcado: null, realizado: 4160.43, saldo: null, percentualUtilizado: null, quantidadeBeneficios: 3, pagosSemValor: 1 },
    });
    expect(consultarAuxilioFuneral(store, '2026-01').totais.realizado).toBeNull();
  });

  it('sinistros: avisos pela coluna F, pagamentos pela H, ressarcimentos separados e P15 fora', () => {
    const dados = consultarSinistros(store, { competencia: 'todas', tipo: 'todos' });
    expect(dados.mensal).toMatchObject([
      { competencia: '2025-10', avisadosQtd: 1, avisadosValor: null, pagosQtd: 0, ressarcidosQtd: 1, ressarcidosValor: 1234.56 },
      { competencia: '2025-11', avisadosQtd: 2, avisadosValor: null, pagosQtd: 1, pagosValor: 5000, semCoberturaQtd: 1 },
      { competencia: '2025-12', avisadosQtd: 2, avisadosValor: null, pagosQtd: 2, pagosValor: 29966.07 },
    ]);
    expect(dados.competencias?.map((m) => m.valor)).toEqual(['2025-10', '2025-11', '2025-12']);
    expect(dados.totais).toMatchObject({
      avisadosQtd: 5,
      avisadosValor: null,
      taxaLiquidacaoQtd: 60,
      pagosQtd: 3,
      pagosValor: 34966.07,
      pagosSemValor: 0,
      semCoberturaQtd: 1,
      ressarcidosQtd: 1,
      ressarcidosValor: 1234.56,
    });
    expect(dados.distribuicaoTipo).toEqual([
      { tipo: 'Prestamista', quantidade: 2, valor: 15000, percentual: 42.9 },
      { tipo: 'FQM', quantidade: 1, valor: 19966.07, percentual: 57.1 },
    ].map((d) => ({ ...d, percentual: expect.closeTo(d.percentual, 0) })));
    expect(consultarSinistros(store, { competencia: 'todas', tipo: 'FQM' }).totais.pagosQtd).toBe(1);
    expect(consultarSinistros(store, { competencia: 'todas', tipo: 'Sem cobertura' }).totais)
      .toMatchObject({ avisadosQtd: 1, pagosQtd: 0, ressarcidosQtd: 0 });
    expect(consultarSinistros(store, { competencia: '2025-12', tipo: 'todos' }).totais)
      .toMatchObject({ avisadosQtd: 2, pagosQtd: 2, pagosValor: 29966.07, ressarcidosQtd: 0 });
    const exclusoes = abaDiag('Sinistro').registrosExcluidos.map((e) => [e.motivo, e.linhas]);
    expect(exclusoes).toEqual(
      expect.arrayContaining([
        ['subcabecalho_embutido', [7]],
        ['registro_apos_subcabecalho_pendente_P15', [8]],
      ])
    );
  });

  it('agrupa cada movimento de sinistro pela sua própria data e mantém valores ausentes', () => {
    const base: typeof store = {
      ...store,
      sinistros: [
        { tipo: 'FQM', situacao: 'pago', dataRecebimento: '2025-09-26', dataPagamento: '2025-10-02', valor: null },
        { tipo: 'FQM', situacao: 'ressarcido', dataRecebimento: '2025-09-27', dataPagamento: '2025-11-01', valor: 125 },
        { tipo: 'FQM', situacao: 'pago', dataRecebimento: null, dataPagamento: null, valor: 250 },
      ],
    };
    const dados = consultarSinistros(base, { competencia: 'todas', tipo: 'todos' });
    expect(dados.mensal).toMatchObject([
      { competencia: '2025-09', avisadosQtd: 2, pagosQtd: 0, ressarcidosQtd: 0 },
      { competencia: '2025-10', avisadosQtd: 0, pagosQtd: 1, pagosValor: null, pagosSemValor: 1, taxaLiquidacaoQtd: null },
      { competencia: '2025-11', avisadosQtd: 0, pagosQtd: 0, ressarcidosQtd: 1, ressarcidosValor: 125 },
    ]);
    expect(dados.totais).toMatchObject({ avisadosQtd: 2, avisadosValor: null, pagosQtd: 2, pagosValor: 250, ressarcidosValor: 125 });
  });

  it('valores apropriados: resgatado sem fórmulas inconsistentes; saldos e Rendimentos indisponíveis', () => {
    const rubricas = Object.fromEntries(consultarValoresApropriados(store, 'todas').map((r) => [r.rubricaId, r]));
    expect(rubricas.cotas).toMatchObject({ valorResgatado: 900, valorRestante: null, valorTotal: null, percentualResgatado: null, registrosDesconsiderados: 2 });
    expect(rubricas.rdc.valorResgatado).toBe(150);
    expect(rubricas.sobras.valorResgatado).toBe(20.93);
    expect(rubricas.rendimentos.valorResgatado).toBeNull();
    expect(consultarValoresApropriados(store, '2026-01').every((r) => r.valorResgatado === null)).toBe(true);
    const codigos = abaDiag('Apropriação de Valores').alertas.map((a) => a.codigo);
    expect(codigos).toEqual(
      expect.arrayContaining(['formula_inconsistente', 'resgatado_sobras_maior_que_saldo', 'possivel_duplicado_inscricao_proposta', 'valor_resgatado_sem_data_valida'])
    );
  });

  it('visão geral: indicadores confirmados calculados e os demais indisponíveis', () => {
    expect(consultarVisaoGeral(store, 'todas')).toEqual({
      totalResgatesPeriodo: 6,
      valorTotalResgatado: 2151,
      resgatesPagosSemValor: 0,
      orcamentoAuxilioTotal: null,
      realizadoAuxilioTotal: 4160.43,
      percentualAuxilioFuneralUsado: null,
      sinistrosPagosQtd: 3,
      sinistrosAvisadosQtd: null,
      sinistrosPagosSobreAvisadosPercentual: null,
      sinistrosPagosValor: 34966.07,
      sinistrosAvisadosValor: null,
    });
    const jan = consultarVisaoGeral(store, '2026-01');
    expect(jan.totalResgatesPeriodo).toBe(3);
    expect(jan.realizadoAuxilioTotal).toBeNull();
    expect(jan.sinistrosPagosQtd).toBeNull();
  });
});

describe('diagnóstico', () => {
  it('registra limitações por módulo com referência às pendências', () => {
    const modulos = new Set(store.diagnostico.limitacoes.map((l) => l.modulo));
    expect(modulos).toEqual(new Set(['visao-geral', 'resgates', 'consolidacao', 'auxilio-funeral', 'sinistros', 'valores-apropriados']));
    expect(store.diagnostico.limitacoes.find((l) => l.pendencia === 'P8')).toBeTruthy();
  });

  it('aponta os indicadores de status que não aparecem na carga', () => {
    expect(store.diagnostico.statusResgateObservados).toEqual(expect.arrayContaining(['pago', 'indeferido']));
    expect(store.diagnostico.statusResgateObservados).toHaveLength(2);
    const limitacoes = store.diagnostico.limitacoes.filter((l) => l.modulo === 'resgates');
    expect(limitacoes.map((l) => l.indicador)).toEqual(expect.arrayContaining(['Em análise', 'A pagar']));
  });

  it('registra inconsistências do auxílio funeral', () => {
    const codigos = abaDiag('Auxilio Funeral Geral').alertas.map((a) => a.codigo);
    expect(codigos).toEqual(
      expect.arrayContaining(['pago_sem_valor', 'indeferido_com_valor', 'data_futura', 'data_invalida', 'inscricao_ausente'])
    );
  });
});
