import { describe, it, expect } from 'vitest';
import {
  validateResgates,
  validateConsolidacao,
  validateAuxilioFuneral,
  validateSinistros,
  validateValoresApropriados,
  ContratoDadosError,
} from './validators';

describe('Validação em Tempo de Execução dos Contratos de Dados', () => {
  it('valida com sucesso um item de resgate em conformidade com o contrato', () => {
    const raw = [
      {
        id: '1042',
        numeroProcesso: '#1042',
        status: 'em_analise',
        tipo: 'Prestamista',
        dataEntrada: '2024-08-10',
        dataDocumentacaoCompleta: '2024-09-01',
        quantidadeHerdeiros: 3,
        valorTotal: 84500.5,
        valorApropriado: 52000.0,
        valorNaoApropriado: 32500.5,
        competencia: '2024-09',
      },
    ];

    const resultado = validateResgates(raw);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].numeroProcesso).toBe('#1042');
    expect(resultado[0].competencia).toBe('2024-09');
  });

  it('deriva a competência automaticamente a partir da data de documentação completa', () => {
    const raw = [
      {
        id: '1043',
        numeroProcesso: '#1043',
        status: 'pago',
        tipo: 'FQM',
        dataEntrada: '2024-08-10',
        dataDocumentacaoCompleta: '2024-09-15',
        quantidadeHerdeiros: 1,
        valorTotal: 10000,
        valorApropriado: 8000,
        valorNaoApropriado: 2000,
        competencia: '',
      },
    ];

    const resultado = validateResgates(raw);
    expect(resultado[0].competencia).toBe('2024-09');
  });

  it('lança ContratoDadosError se o identificador do processo não contiver #', () => {
    const raw = [
      {
        id: '1044',
        numeroProcesso: '1044', // Sem '#'
        status: 'pago',
        tipo: 'Prestamista',
        dataEntrada: '2024-08-10',
        dataDocumentacaoCompleta: '2024-09-15',
        quantidadeHerdeiros: 1,
        valorTotal: 10000,
        valorApropriado: 8000,
        valorNaoApropriado: 2000,
      },
    ];

    expect(() => validateResgates(raw)).toThrow(ContratoDadosError);
  });

  it('lança ContratoDadosError se status ou tipo for inválido', () => {
    const raw = [
      {
        id: '1045',
        numeroProcesso: '#1045',
        status: 'status_inexistente',
        tipo: 'Prestamista',
        dataEntrada: '2024-08-10',
        dataDocumentacaoCompleta: '2024-09-15',
        quantidadeHerdeiros: 1,
        valorTotal: 10000,
        valorApropriado: 8000,
        valorNaoApropriado: 2000,
      },
    ];

    expect(() => validateResgates(raw)).toThrow(ContratoDadosError);
  });

  it('valida os dados de consolidação mensal', () => {
    const raw = [
      {
        competencia: '2024-05',
        mesRotulo: 'Mai/2024',
        quantidadeResgates: 28,
        quantidadeHerdeiros: 64,
        valorApropriado: 1420500.0,
        valorNaoApropriado: 380200.0,
        valorTotal: 1800700.0,
      },
    ];

    const resultado = validateConsolidacao(raw);
    expect(resultado[0].valorTotal).toBe(1800700.0);
  });

  it('valida os dados de auxílio funeral', () => {
    const raw = [
      {
        competencia: '2024-05',
        mesRotulo: 'Mai/2024',
        orcado: 160000.0,
        realizado: 128500.0,
        saldo: 31500.0,
        percentualUtilizado: 80.31,
        quantidadeBeneficios: 26,
      },
    ];

    const resultado = validateAuxilioFuneral(raw);
    expect(resultado[0].saldo).toBe(31500.0);
  });

  it('valida a estrutura de sinistros e suas modalidades', () => {
    const raw = {
      mensal: [
        {
          competencia: '2024-05',
          mesRotulo: 'Mai/2024',
          avisadosQtd: 34,
          avisadosValor: 1720000.0,
          pagosQtd: 29,
          pagosValor: 1465000.0,
          taxaLiquidacaoQtd: 85.29,
          taxaLiquidacaoValor: 85.17,
        },
      ],
      distribuicaoTipo: [
        {
          tipo: 'Prestamista',
          quantidade: 152,
          valor: 7760000.0,
          percentual: 65.5,
        },
      ],
    };

    const resultado = validateSinistros(raw);
    expect(resultado.mensal[0].avisadosQtd).toBe(34);
    expect(resultado.distribuicaoTipo[0].tipo).toBe('Prestamista');
  });

  it('valida as rubricas de valores apropriados com as siglas oficiais', () => {
    const raw = [
      {
        rubricaId: 'cotas',
        rubricaNome: 'Cotas',
        valorResgatado: 4250000.0,
        valorRestante: 530000.0,
        valorTotal: 4780000.0,
        percentualResgatado: 88.91,
      },
    ];

    const resultado = validateValoresApropriados(raw);
    expect(resultado[0].rubricaNome).toBe('Cotas');
  });
});
