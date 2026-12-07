import { describe, it, expect } from 'vitest';
import {
  calcularPrazo60Dias,
  adicionarDiasCorridos,
  calcularDiferencaDiasCorridos,
  derivarCompetencia,
  calcularSaldo,
  calcularPercentual,
} from './calculations';

describe('Cálculos de Prazos de Resgate (60 Dias Corridos)', () => {
  it('calcula data limite como exatamente 60 dias corridos a partir da documentação completa', () => {
    // 01/05/2024 + 60 dias corridos:
    // Maio tem 31 dias (sobram 30 dias). Junho tem 30 dias.
    // 01/05 + 30 dias = 31/05. 31/05 + 30 dias = 30/06.
    const resultado = calcularPrazo60Dias('2024-05-01', 'em_analise', '2024-05-01');
    expect(resultado.dataLimiteFormatada).toBe('30/06/2024');
    expect(resultado.diasRestantes).toBe(60);
    expect(resultado.isRegular).toBe(true);
    expect(resultado.isAtencao).toBe(false);
    expect(resultado.isVencido).toBe(false);
  });

  it('trata corretamente ano bissexto (Fevereiro de 2024 com 29 dias)', () => {
    // 01/02/2024 + 60 dias corridos:
    // Fev/2024 = 29 dias (sobram 28 dias em fev). Março tem 31 dias.
    // 01/02 + 28d = 29/02. 29/02 + 31d = 31/03. Mais 1 dia = 01/04/2024.
    const resultado = calcularPrazo60Dias('2024-02-01', 'em_analise', '2024-02-01');
    expect(resultado.dataLimiteFormatada).toBe('01/04/2024');
  });

  it('trata corretamente virada de ano (Novembro para Janeiro do ano seguinte)', () => {
    // 15/11/2024 + 60 dias corridos:
    // Novembro tem 30 dias (15 dias restantes). Dezembro tem 31 dias (46 dias acumulados).
    // Faltam 14 dias em Janeiro -> 14/01/2025.
    const resultado = calcularPrazo60Dias('2024-11-15', 'em_analise', '2024-11-15');
    expect(resultado.dataLimiteFormatada).toBe('14/01/2025');
  });

  it('destaca em ÂMBAR quando faltarem exatamente 10 dias (0 <= dias_restantes <= 10)', () => {
    // Data doc: 2024-05-01 -> Data limite: 2024-06-30.
    // Data referência: 2024-06-20 (faltam exatamente 10 dias).
    const resultado = calcularPrazo60Dias('2024-05-01', 'em_analise', '2024-06-20');
    expect(resultado.diasRestantes).toBe(10);
    expect(resultado.statusPrazo).toBe('atencao');
    expect(resultado.isAtencao).toBe(true);
    expect(resultado.isRegular).toBe(false);
    expect(resultado.isVencido).toBe(false);
  });

  it('destaca em ÂMBAR quando o vencimento for HOJE (dias_restantes = 0)', () => {
    // Data doc: 2024-05-01 -> Data limite: 2024-06-30.
    // Data referência: 2024-06-30 (vencendo no dia de hoje).
    const resultado = calcularPrazo60Dias('2024-05-01', 'em_analise', '2024-06-30');
    expect(resultado.diasRestantes).toBe(0);
    expect(resultado.statusPrazo).toBe('atencao');
    expect(resultado.isAtencao).toBe(true);
    expect(resultado.isVencido).toBe(false);
  });

  it('destaca em VERMELHO quando o processo estiver vencido (dias_restantes < 0)', () => {
    // Data doc: 2024-05-01 -> Data limite: 2024-06-30.
    // Data referência: 2024-07-01 (vencido há 1 dia).
    const resultado = calcularPrazo60Dias('2024-05-01', 'em_analise', '2024-07-01');
    expect(resultado.diasRestantes).toBe(-1);
    expect(resultado.statusPrazo).toBe('vencido');
    expect(resultado.isVencido).toBe(true);
    expect(resultado.isAtencao).toBe(false);
  });

  it('mantém status REGULAR quando faltarem mais de 10 dias (ex: 11 dias)', () => {
    // Data doc: 2024-05-01 -> Data limite: 2024-06-30.
    // Data referência: 2024-06-19 (faltam 11 dias).
    const resultado = calcularPrazo60Dias('2024-05-01', 'em_analise', '2024-06-19');
    expect(resultado.diasRestantes).toBe(11);
    expect(resultado.statusPrazo).toBe('regular');
    expect(resultado.isRegular).toBe(true);
    expect(resultado.isAtencao).toBe(false);
    expect(resultado.isVencido).toBe(false);
  });

  it('não sinaliza urgência quando o processo estiver PAGO ou INDEFERIDO', () => {
    // Processo já liquidado há mais de 60 dias
    const resultadoPago = calcularPrazo60Dias('2024-01-01', 'pago', '2024-06-01');
    expect(resultadoPago.isConcluido).toBe(true);
    expect(resultadoPago.statusPrazo).toBe('concluido');
    expect(resultadoPago.isVencido).toBe(false);
    expect(resultadoPago.isAtencao).toBe(false);

    const resultadoIndeferido = calcularPrazo60Dias('2024-01-01', 'indeferido', '2024-06-01');
    expect(resultadoIndeferido.isConcluido).toBe(true);
    expect(resultadoIndeferido.statusPrazo).toBe('concluido');
  });

  it('atravessa fins de semana e feriados sem ajuste na contagem de dias corridos', () => {
    // 07/06/2024 (sexta-feira) + 3 dias corridos = 10/06/2024 (segunda-feira)
    const d = adicionarDiasCorridos('2024-06-07', 3);
    expect(d.getDate()).toBe(10);
    expect(d.getMonth()).toBe(5); // Junho
  });
});

describe('Derivação de Competência Contábil de Resgates', () => {
  it('deriva a competência a partir do primeiro dia do mês de documentação completa', () => {
    expect(derivarCompetencia('2024-05-01')).toBe('2024-05');
  });

  it('deriva a competência a partir do último dia do mês de documentação completa', () => {
    expect(derivarCompetencia('2024-05-31')).toBe('2024-05');
  });

  it('deriva a competência na virada de ano', () => {
    expect(derivarCompetencia('2025-01-01')).toBe('2025-01');
    expect(derivarCompetencia('2024-12-31')).toBe('2024-12');
  });
});

describe('Cálculos Financeiros e Saldos', () => {
  it('calcula o saldo orçamentário disponível corretamente', () => {
    expect(calcularSaldo(160000, 128500)).toBe(31500);
    expect(calcularSaldo(160000, 160000)).toBe(0);
    expect(calcularSaldo(160000, 175000)).toBe(-15000);
  });

  it('calcula percentual realizado com tratamento de divisão por zero', () => {
    expect(calcularPercentual(128500, 160000)).toBe(80.31);
    expect(calcularPercentual(50, 100)).toBe(50);
    expect(calcularPercentual(10, 0)).toBe(0);
    expect(calcularPercentual(0, 100)).toBe(0);
  });
});
