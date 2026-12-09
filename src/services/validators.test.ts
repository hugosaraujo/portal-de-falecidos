import { describe, it, expect } from 'vitest';
import {
  validateResgates,
  validateConsolidacao,
  validateAuxilioFuneral,
  validateSinistros,
  validateValoresApropriados,
  validateIndicadoresVisaoGeral,
  validateDiagnostico,
  ContratoDadosError,
} from './validators';

// Dados exclusivamente sintéticos.
const resgateValido = {
  id: 'A1B2C3D4',
  numeroProcesso: '#TMP-A1B2C3D4',
  status: 'pago',
  tipo: 'Prestamista',
  dataEntrada: null,
  dataDocumentacaoCompleta: '2024-09-15',
  dataPagamento: '2024-10-01',
  quantidadeHerdeiros: 2,
  valorTotal: 10000,
  valorApropriado: 8000,
  valorNaoApropriado: 2000,
  competencia: '2024-09',
  alertas: [],
};

describe('Validação em Tempo de Execução dos Contratos de Dados', () => {
  it('valida um resgate e deriva a competência da documentação completa', () => {
    const [r] = validateResgates([{ ...resgateValido, competencia: 'ignorada' }]);
    expect(r.numeroProcesso).toBe('#TMP-A1B2C3D4');
    expect(r.competencia).toBe('2024-09');
  });

  it('aceita null para informações indisponíveis, sem convertê-las em zero', () => {
    const [r] = validateResgates([
      {
        ...resgateValido,
        dataDocumentacaoCompleta: null,
        dataPagamento: null,
        quantidadeHerdeiros: null,
        valorApropriado: null,
        valorNaoApropriado: null,
        tipo: 'nao_identificada',
      },
    ]);
    expect(r.competencia).toBeNull();
    expect(r.quantidadeHerdeiros).toBeNull();
    expect(r.valorApropriado).toBeNull();
  });

  it('rejeita identificador sem #, status, cobertura ou data inválidos', () => {
    expect(() => validateResgates([{ ...resgateValido, numeroProcesso: 'A1B2' }])).toThrow(ContratoDadosError);
    expect(() => validateResgates([{ ...resgateValido, status: 'aprovado' }])).toThrow(ContratoDadosError);
    expect(() => validateResgates([{ ...resgateValido, tipo: 'Sem cobertura' }])).toThrow(ContratoDadosError);
    expect(() => validateResgates([{ ...resgateValido, dataDocumentacaoCompleta: '15/09/2024' }])).toThrow(ContratoDadosError);
    expect(() => validateResgates([{ ...resgateValido, valorTotal: -1 }])).toThrow(ContratoDadosError);
  });

  it('valida a consolidação de resgates com contagem de registros incompletos', () => {
    const item = {
      competencia: '2024-09',
      mesRotulo: 'Set/2024',
      quantidadeResgates: 3,
      quantidadeHerdeiros: 4,
      valorApropriado: 100,
      valorNaoApropriado: 50,
      valorTotal: 150,
      registrosIncompletos: { quantidadeHerdeiros: 1, valorApropriado: 0, valorNaoApropriado: 0, valorTotal: 0 },
    };
    expect(validateConsolidacao([item])[0].registrosIncompletos.quantidadeHerdeiros).toBe(1);
    expect(() => validateConsolidacao([{ ...item, registrosIncompletos: undefined }])).toThrow(ContratoDadosError);
  });

  it('valida auxílio funeral com orçamento indisponível', () => {
    const dados = validateAuxilioFuneral({
      mensal: [],
      totais: { orcado: null, realizado: 500, saldo: null, percentualUtilizado: null, quantidadeBeneficios: 2, pagosSemValor: 0 },
    });
    expect(dados.totais.orcado).toBeNull();
    expect(dados.totais.realizado).toBe(500);
  });

  it('valida sinistros com avisados indisponíveis e modalidades oficiais', () => {
    const totais = {
      avisadosQtd: null, avisadosValor: null, pagosQtd: 2, pagosValor: 300, pagosSemValor: 0,
      taxaLiquidacaoQtd: null, taxaLiquidacaoValor: null, semCoberturaQtd: 1, ressarcidosQtd: 0, ressarcidosValor: 0,
    };
    const dados = validateSinistros({
      mensal: [],
      distribuicaoTipo: [{ tipo: 'FQM', quantidade: 2, valor: 300, percentual: 100 }],
      totais,
    });
    expect(dados.totais.avisadosQtd).toBeNull();
    expect(() =>
      validateSinistros({ mensal: [], distribuicaoTipo: [{ tipo: 'Outro', quantidade: 1, valor: 1, percentual: 1 }], totais })
    ).toThrow(ContratoDadosError);
  });

  it('valida rubricas com as siglas oficiais', () => {
    const base = { rubricaNome: 'DAP', valorResgatado: 10, valorRestante: null, valorTotal: null, percentualResgatado: null, registrosDesconsiderados: 0 };
    expect(validateValoresApropriados([{ ...base, rubricaId: 'dap' }])[0].valorRestante).toBeNull();
    expect(() => validateValoresApropriados([{ ...base, rubricaId: 'xyz' }])).toThrow(ContratoDadosError);
  });

  it('valida indicadores da visão geral e o diagnóstico', () => {
    const indicadores = validateIndicadoresVisaoGeral({
      totalResgatesPeriodo: 1, valorTotalResgatado: 10, resgatesPagosSemValor: 0,
      orcamentoAuxilioTotal: null, realizadoAuxilioTotal: null, percentualAuxilioFuneralUsado: null,
      sinistrosPagosQtd: null, sinistrosAvisadosQtd: null, sinistrosPagosSobreAvisadosPercentual: null,
      sinistrosPagosValor: null, sinistrosAvisadosValor: null,
    });
    expect(indicadores.percentualAuxilioFuneralUsado).toBeNull();

    const diagnostico = validateDiagnostico({
      carregadoEm: '2026-12-07T10:00:00.000Z',
      arquivoModificadoEm: '2026-12-01T10:00:00.000Z',
      abas: [{ aba: 'Sinistro', registrosLidos: 2, registrosExcluidos: [], alertas: [{ codigo: 'data_invalida', coluna: 'E', quantidade: 1, linhas: [3] }] }],
      limitacoes: [{ modulo: 'sinistros', indicador: 'Avisados', motivo: 'Sem data de aviso.', pendencia: 'P11' }],
    });
    expect(diagnostico.limitacoes).toHaveLength(1);
  });
});
