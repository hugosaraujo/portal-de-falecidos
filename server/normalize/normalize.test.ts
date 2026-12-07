// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Celula } from '../loader/xlsx';
import {
  formulaFinanceiraConsistente,
  mapearCategoria,
  normalizarData,
  normalizarInscricao,
  normalizarInteiro,
  normalizarMoeda,
} from '.';

const texto = (valor: string, formula?: string | null): Celula => ({ tipo: 'texto', valor, formula });
const numero = (valor: number, formula?: string | null): Celula => ({ tipo: 'numero', valor, formula });
const data = (valor: string): Celula => ({ tipo: 'data', valor });
const CARGA = '2026-12-07';

describe('normalizarData', () => {
  it('aceita datas nativas do Excel e texto estrito dd/mm/aaaa', () => {
    expect(normalizarData(data('2026-01-10'), CARGA)).toEqual({ valor: '2026-01-10', alertas: [] });
    expect(normalizarData(texto(' 15/01/2026 '), CARGA)).toEqual({ valor: '2026-01-15', alertas: [] });
  });

  it('não corrige datas malformadas nem presume anos', () => {
    for (const bruto of ['17//06/2024', '30/05/202', '05/0/2023', '07/07/2021 1', '27/03/20203', 'ATÉ 25/11', 'até 12/12', '31/02/2025', '30 e 14/04', '27/02/2015 e 02/10/2024']) {
      expect(normalizarData(texto(bruto), CARGA), bruto).toEqual({ valor: null, alertas: ['data_invalida'] });
    }
  });

  it('mantém datas fora da faixa esperada, com alerta', () => {
    expect(normalizarData(data('1912-12-16'), CARGA)).toEqual({ valor: '1912-12-16', alertas: ['data_anterior_2014'] });
    expect(normalizarData(data('2029-09-29'), CARGA)).toEqual({ valor: '2029-09-29', alertas: ['data_futura'] });
    expect(normalizarData(data('2026-12-07'), CARGA).alertas).toEqual([]);
  });

  it('trata vazio como ausência de informação, sem alerta', () => {
    expect(normalizarData(undefined, CARGA)).toEqual({ valor: null, alertas: [] });
    expect(normalizarData(texto('   '), CARGA)).toEqual({ valor: null, alertas: [] });
  });

  it('rejeita números sem formato de data', () => {
    expect(normalizarData(numero(45000), CARGA)).toEqual({ valor: null, alertas: ['data_invalida'] });
  });
});

describe('normalizarMoeda', () => {
  it('converte números e textos monetários pt-BR', () => {
    expect(normalizarMoeda(numero(1000.555)).valor).toBe(1000.56);
    expect(normalizarMoeda(texto('R$   19.966,07')).valor).toBe(19966.07);
    expect(normalizarMoeda(texto('990,21')).valor).toBe(990.21);
    expect(normalizarMoeda(texto('1.234.567,8')).valor).toBe(1234567.8);
    expect(normalizarMoeda(texto('15')).valor).toBe(15);
  });

  it('não converte vazio em zero', () => {
    expect(normalizarMoeda(undefined)).toEqual({ valor: null, alertas: [] });
    expect(normalizarMoeda(texto(' '))).toEqual({ valor: null, alertas: [] });
  });

  it('sinaliza valores inválidos e negativos', () => {
    expect(normalizarMoeda(texto('Valor ressarcido'))).toEqual({ valor: null, alertas: ['valor_invalido'] });
    expect(normalizarMoeda(texto('12.34'))).toEqual({ valor: null, alertas: ['valor_invalido'] });
    expect(normalizarMoeda(data('2024-01-01'))).toEqual({ valor: null, alertas: ['valor_invalido'] });
    expect(normalizarMoeda(numero(-10))).toEqual({ valor: null, alertas: ['valor_negativo'] });
  });

  it('usa resultado de fórmulas de constantes e descarta fórmulas inconsistentes', () => {
    expect(normalizarMoeda(numero(750.5, '500+250.5')).valor).toBe(750.5);
    expect(normalizarMoeda(numero(999, 'SUM(E5431:K5431)'))).toEqual({ valor: null, alertas: ['formula_inconsistente'] });
    expect(normalizarMoeda(numero(45000, 'D8637'))).toEqual({ valor: null, alertas: ['formula_inconsistente'] });
    expect(normalizarMoeda(numero(10, null))).toEqual({ valor: null, alertas: ['formula_inconsistente'] });
  });

  it('classifica textos de fórmulas', () => {
    expect(formulaFinanceiraConsistente(undefined)).toBe(true);
    expect(formulaFinanceiraConsistente('1440.64+1.05+8727.16+0.22')).toBe(true);
    expect(formulaFinanceiraConsistente('=J10499-4134.04')).toBe(false);
    expect(formulaFinanceiraConsistente('G11411')).toBe(false);
  });
});

describe('normalizarInteiro e normalizarInscricao', () => {
  it('converte inteiros não negativos e sinaliza inválidos', () => {
    expect(normalizarInteiro(numero(3)).valor).toBe(3);
    expect(normalizarInteiro(texto(' '))).toEqual({ valor: null, alertas: [] });
    expect(normalizarInteiro(numero(2.5))).toEqual({ valor: null, alertas: ['inteiro_invalido'] });
  });

  it('aceita inscrições numéricas, inclusive texto com espaços ou tabulação', () => {
    expect(normalizarInscricao(numero(12345)).valor).toBe('12345');
    expect(normalizarInscricao(texto('12345\t')).valor).toBe('12345');
    expect(normalizarInscricao(texto('abc'))).toEqual({ valor: null, alertas: ['inscricao_invalida'] });
  });
});

describe('mapearCategoria', () => {
  const STATUS = { RESGATADO: 'pago', INDEFERIDO: 'indeferido' } as const;

  it('mapeia RESGATADO → pago e INDEFERIDO → indeferido, ignorando caixa e espaços', () => {
    expect(mapearCategoria(texto('RESGATADO'), STATUS).valor).toBe('pago');
    expect(mapearCategoria(texto(' indeferido '), STATUS).valor).toBe('indeferido');
  });

  it('sinaliza categorias desconhecidas', () => {
    expect(mapearCategoria(texto('EM TRAMITE'), STATUS)).toEqual({ valor: null, alertas: ['texto_desconhecido'] });
    expect(mapearCategoria(undefined, STATUS)).toEqual({ valor: null, alertas: [] });
  });
});
