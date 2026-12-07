/**
 * Planilha sintética para testes: mesma estrutura da fonte real, com dados 100% fictícios.
 * Reproduz os tipos de inconsistência identificados em docs/analise-planilha-fonte-de-dados.md.
 */

import { AbaSintetica, gerarXlsx, ValorSintetico } from './xlsxSintetico';

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Textos fictícios que jamais podem aparecer nas respostas da API. */
export const DADOS_PESSOAIS_FICTICIOS = [
  'PESSOA FICTICIA',
  'FAVORECIDO FICTICIO',
  'OBSERVACAO FICTICIA',
  '(00) 0000-0000',
  '900001',
  '900002',
  '900003',
  '900004',
  '1234567',
  '7654321',
];

export const CABECALHOS = {
  resgates: ['Data', 'Inscrição ', 'Nome', 'Status ', 'Manifestação GEJUR', 'Data do Resgate', 'Valor', 'Valor Apropriado', 'Favorecidos', 'OBSERVAÇÕES'],
  auxilio: ['Data', 'Inscrição ', 'Nome', 'Status ', 'Valor', 'Data do Pagamento', 'Favorecido', 'CPF', 'Contatos', 'Dados bancários', 'OBSERVAÇÕES'],
  sinistro: ['Data Aviso', 'Tipo Sinistralidade', 'Insc.:', 'Nome', 'Data Evento', 'Recebimento Cert. Obito (FQM) / Dt.Trasm (Seguro) ', 'Situação ', 'Data Pagamento do Sinistro', 'Valor Sinistro'],
  apropriacao: [
    'Inscrição ', 'Nome', 'PROPOSTA', 'DATA_CONTABIL', 'SALDO_COTAS_CAPITAL_PAGAR', 'SALDO_CREDORES_DIVERSOS_DAP',
    'SALDO_CREDORES_DIVERSOS_RDC', 'SALDO_CREDITOS_DIVERSOS_SOBRAS', 'RENDIMENTOS_DAP', 'RENDIMENTOS_RDC', 'Data Resgate',
    'VALOR RESGATADO_COTAS_CAPITAL_PAGAR', 'VALOR RESGATADO__CREDORES_DIVERSOS_DAP', 'VALOR RESGATADO__CREDORES_DIVERSOS_RDC',
    'VALOR RESGATADO__CREDITOS_DIVERSOS_SOBRAS',
  ],
};

const resgates: ValorSintetico[][] = [
  CABECALHOS.resgates,
  // linha 2: pago, Prestamista (só Prestamista na aba Sinistro)
  [d('2026-01-10'), 900001, 'PESSOA FICTICIA A', 'RESGATADO', d('2026-01-11'), d('2026-01-20'), 1000.5, 200.25, 2, 'OBSERVACAO FICTICIA'],
  // linha 3: indeferido com data em texto válida, FQM
  ['15/01/2026', 900002, 'PESSOA FICTICIA B', 'INDEFERIDO ', null, null, 0, 0, null, null],
  // linha 4: data malformada, "ATÉ dd/mm", fórmula de parcelas, apropriado vazio, cobertura indeterminada
  ['17//06/2024', 900003, 'PESSOA FICTICIA C', 'RESGATADO', null, 'ATÉ 25/11', { formula: '500+250.5', resultado: 750.5 }, null, 3, null],
  // linha 5: sem favorecidos; inscrição só aparece após o subcabeçalho do Sinistro (pendente P15)
  [d('2026-02-05'), 900004, 'PESSOA FICTICIA D', 'RESGATADO', null, d('2026-02-10'), 300, 0, null, null],
  // linha 6: possível duplicidade da linha 2 (mesma inscrição e data)
  [d('2026-01-10'), 900001, 'PESSOA FICTICIA A', 'RESGATADO', null, d('2026-01-25'), 100, 0, 1, null],
  // linha 7: ano fora da faixa e inscrição inválida
  [d('1912-12-16'), { textoInline: 'abc' }, 'PESSOA FICTICIA E', 'INDEFERIDO', null, null, 0, null, null, null],
  // linha 8: status desconhecido (excluído com registro no diagnóstico)
  [d('2026-03-01'), 900009, 'PESSOA FICTICIA F', 'EM TRAMITE', null, null, 10, 0, 1, null],
  // linha 9: vazia (ignorada); linha 10: somente espaços (ignorada)
  [],
  [' ', null, null, null],
];

const auxilio: ValorSintetico[][] = [
  CABECALHOS.auxilio,
  [d('2025-03-01'), 900001, 'PESSOA FICTICIA A', 'Pago', 2040.45, d('2025-03-05'), 'FAVORECIDO FICTICIO', null, '(00) 0000-0000', null, 'OBSERVACAO FICTICIA'],
  [d('2025-04-01'), 900002, 'PESSOA FICTICIA B', 'PAGO', null, d('2025-04-03'), 'FAVORECIDO FICTICIO', null, null, null, null],
  [d('2025-05-01'), 900005, 'PESSOA FICTICIA G', 'Indeferido', 2040.45, null, null, null, null, null, null],
  [d('2029-09-29'), null, null, 'Pago', 2119.98, '28/04/20203', null, null, null, null, null],
];

const sinistro: ValorSintetico[][] = [
  CABECALHOS.sinistro,
  [null, 'Seguro Prestamista', 900001, 'PESSOA FICTICIA A', d('2025-12-01'), d('2025-12-10'), 'Pago', d('2025-12-20'), 10000],
  [null, 'FQM', 900002, 'PESSOA FICTICIA B', d('2025-12-02'), d('2025-12-11'), 'Pago', d('2025-12-21'), 'R$  19.966,07'],
  [null, 'Seguro Prestamista', 900003, 'PESSOA FICTICIA C', d('2025-11-01'), d('2025-11-10'), 'Pago', d('2025-11-20'), 5000],
  [null, 'FQM', 900003, 'PESSOA FICTICIA C', d('2025-11-01'), d('2025-11-10'), 'Sem cobertura', null, null],
  [null, 'FQM', 900006, 'PESSOA FICTICIA H', d('2025-10-01'), d('2025-10-10'), 'RESSARCIDO', d('2025-10-20'), 1234.56],
  // linha 7: subcabeçalho embutido
  ['<data do recebimento da documentação>', null, 'Insc.:', null, 'Data do óbito', 'Dt/transm.', null, 'Data', 'Valor ressarcido'],
  // linha 8: registro após o subcabeçalho (pendente P15)
  [null, 'Seguro Prestamista', 900004, 'PESSOA FICTICIA D', d('2025-09-01'), d('2025-09-10'), 'Pago', d('2025-09-20'), 777],
];

const apropriacao: ValorSintetico[][] = [
  CABECALHOS.apropriacao,
  // linha 2: resgatados válidos (fórmula de constantes e texto com vírgula); Sobras resgatado > saldo
  [900001, 'PESSOA FICTICIA A', 1234567, d('2024-07-31'), 1000, 0, 500, 10, 1, 2, d('2025-01-10'), 800, 0, { formula: '100+50', resultado: 150 }, '20,93'],
  // linha 3: fórmula SUM com referências (inconsistente) e data contábil malformada
  [900002, null, 7654321, '1//11/2024', 300, null, null, null, null, null, null, { formula: 'SUM(E3:K3)', resultado: 999 }, null, null, null],
  // linha 4: duplicidade inscrição+proposta e fórmula com referência que gera negativo
  [900001, 'PESSOA FICTICIA A', 1234567, d('2024-07-31'), 50, 0, 0, 0, 0, 0, null, { formula: 'J4-4134.04', resultado: -4084.04 }, null, null, null],
  // linha 5: duas datas na mesma célula
  [900007, 'PESSOA FICTICIA I', null, d('2025-01-01'), 200, 0, 0, 0, 0, 0, '27/02/2015 e 02/10/2024', 100, null, null, null],
];

export const ABAS_SINTETICAS: AbaSintetica[] = [
  { nome: 'Resgates Falecidos Geral', linhas: resgates },
  { nome: 'Resgates - Resumo', linhas: [['Data  resgate', 'Quantidade resgates'], ['<mês/ano>', '<quantidade>']] },
  { nome: 'Auxilio Funeral Geral', linhas: auxilio },
  { nome: 'Sinistro', linhas: sinistro },
  { nome: 'Apropriação de Valores', linhas: apropriacao },
];

export function gerarPlanilhaSintetica(abas: AbaSintetica[] = ABAS_SINTETICAS): Buffer {
  return gerarXlsx(abas);
}

/** Data de carga fixa usada nos testes (07/12/2026, horário local). */
export const DATA_CARGA_TESTE = new Date(2026, 11, 7, 10, 0, 0);
