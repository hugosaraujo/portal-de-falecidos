/**
 * Limitações conhecidas de cada indicador, exibidas no diagnóstico e nas telas.
 * Refletem as pendências de negócio ainda abertas (docs/pendencias.md) e contagens da carga atual.
 */

import type { ColetorDiagnostico } from '../diagnostics';

export interface ContagensLimitacao {
  resgatesSemDataDocumentacao: number;
  resgatesSemHerdeiros: number;
  resgatesSemValorApropriado: number;
  resgatesCoberturaIndeterminada: number;
  resgatesCoberturaNaoIdentificada: number;
  auxilioPagosSemValor: number;
  sinistrosPendentesP15: number;
  apropriacaoDesconsiderados: number;
}

const fmt = (n: number) => n.toLocaleString('pt-BR');

export function registrarLimitacoes(diag: ColetorDiagnostico, c: ContagensLimitacao): void {
  // Visão Geral
  diag.limitar({
    modulo: 'visao-geral',
    indicador: 'Orçamento Auxílio Funeral Usado',
    motivo: 'O orçamento do Auxílio Funeral não existe na fonte de dados.',
    pendencia: 'P8',
  });
  diag.limitar({
    modulo: 'visao-geral',
    indicador: 'Sinistros Pagos sobre Avisados',
    motivo: 'A data de aviso de sinistro não está preenchida na fonte; avisados e taxa não podem ser calculados.',
    pendencia: 'P11',
  });
  diag.limitar({
    modulo: 'visao-geral',
    indicador: 'Resgates no Período',
    motivo: 'Premissa provisória: conta processos de todos os status cuja documentação completa pertence ao período.',
    pendencia: 'Pendência 1 (Resgates no Período)',
  });

  // Resgates
  diag.limitar({
    modulo: 'resgates',
    indicador: 'Status em análise / a pagar',
    motivo: 'A fonte registra apenas processos concluídos (RESGATADO → pago, INDEFERIDO → indeferido).',
    pendencia: null,
  });
  diag.limitar({
    modulo: 'resgates',
    indicador: 'Identificação do processo',
    motivo: 'Os identificadores exibidos (#TMP-…) são temporários, mudam a cada carga e não são números oficiais.',
    pendencia: 'P17',
  });
  if (c.resgatesSemDataDocumentacao > 0) {
    diag.limitar({
      modulo: 'resgates',
      indicador: 'Prazo e competência',
      motivo: `${fmt(c.resgatesSemDataDocumentacao)} processo(s) sem data de documentação completa válida: sem prazo e fora dos filtros de período.`,
      pendencia: null,
    });
  }
  if (c.resgatesSemHerdeiros > 0) {
    diag.limitar({
      modulo: 'resgates',
      indicador: 'Quantidade de herdeiros',
      motivo: `${fmt(c.resgatesSemHerdeiros)} processo(s) sem quantidade de favorecidos (exibido como desconhecido).`,
      pendencia: 'P4',
    });
  }
  diag.limitar({
    modulo: 'resgates',
    indicador: 'Cobertura',
    motivo: `Cruzamento com a aba Sinistro: ${fmt(c.resgatesCoberturaIndeterminada)} indeterminada(s) e ${fmt(
      c.resgatesCoberturaNaoIdentificada
    )} não identificada(s).`,
    pendencia: null,
  });

  // Consolidação
  diag.limitar({
    modulo: 'consolidacao',
    indicador: 'Totais mensais',
    motivo: 'Inclui processos de todos os status (premissa provisória).',
    pendencia: 'Pendência 1 (Resgates no Período)',
  });
  if (c.resgatesSemValorApropriado > 0 || c.resgatesSemHerdeiros > 0) {
    diag.limitar({
      modulo: 'consolidacao',
      indicador: 'Herdeiros e valor apropriado',
      motivo: `Somas parciais: ${fmt(c.resgatesSemHerdeiros)} processo(s) sem quantidade de herdeiros e ${fmt(
        c.resgatesSemValorApropriado
      )} sem valor apropriado (vazio não é tratado como zero).`,
      pendencia: 'P4, P5',
    });
  }
  if (c.resgatesSemDataDocumentacao > 0) {
    diag.limitar({
      modulo: 'consolidacao',
      indicador: 'Cobertura da série',
      motivo: `${fmt(c.resgatesSemDataDocumentacao)} processo(s) sem data de documentação completa válida não entram em nenhuma competência.`,
      pendencia: null,
    });
  }

  // Auxílio Funeral
  diag.limitar({
    modulo: 'auxilio-funeral',
    indicador: 'Orçado, saldo e % utilizado',
    motivo: 'O orçamento do Auxílio Funeral não existe na fonte de dados.',
    pendencia: 'P8',
  });
  diag.limitar({
    modulo: 'auxilio-funeral',
    indicador: 'Série mensal e filtro de período',
    motivo: 'O critério de competência do Auxílio Funeral ainda não foi validado; os totais referem-se a toda a base.',
    pendencia: 'Pendência 2 (critério de competência)',
  });
  if (c.auxilioPagosSemValor > 0) {
    diag.limitar({
      modulo: 'auxilio-funeral',
      indicador: 'Despesa realizada',
      motivo: `Soma parcial: ${fmt(c.auxilioPagosSemValor)} benefício(s) pago(s) sem valor informado.`,
      pendencia: 'P7',
    });
  }

  // Sinistros
  diag.limitar({
    modulo: 'sinistros',
    indicador: 'Avisados e taxas de liquidação',
    motivo: 'A data de aviso de sinistro não está preenchida na fonte.',
    pendencia: 'P11',
  });
  diag.limitar({
    modulo: 'sinistros',
    indicador: 'Série mensal e filtro de período',
    motivo: 'O critério de competência de Sinistros ainda não foi validado; os totais referem-se a toda a base.',
    pendencia: 'Pendência 2 (critério de competência)',
  });
  diag.limitar({
    modulo: 'sinistros',
    indicador: 'Sem cobertura e ressarcidos',
    motivo: 'Na fonte, "Sem cobertura" e "RESSARCIDO" são situações, não modalidades: aparecem separados da distribuição.',
    pendencia: 'P9, P10',
  });
  if (c.sinistrosPendentesP15 > 0) {
    diag.limitar({
      modulo: 'sinistros',
      indicador: 'Registros após subcabeçalho',
      motivo: `${fmt(c.sinistrosPendentesP15)} registro(s) após o subcabeçalho embutido estão fora dos agregados.`,
      pendencia: 'P15',
    });
  }

  // Valores Apropriados
  diag.limitar({
    modulo: 'valores-apropriados',
    indicador: 'Saldo restante, valor total e % resgatado',
    motivo: 'Depende da interpretação das colunas SALDO_* (saldo original ou restante).',
    pendencia: 'P13',
  });
  diag.limitar({
    modulo: 'valores-apropriados',
    indicador: 'Rendimentos',
    motivo: 'A fonte não possui coluna de valor resgatado de Rendimentos e a composição da rubrica não foi confirmada.',
    pendencia: 'P12',
  });
  diag.limitar({
    modulo: 'valores-apropriados',
    indicador: 'Filtro de período',
    motivo: 'O critério de período para Valores Apropriados não foi definido; os valores referem-se a toda a base.',
    pendencia: 'P14',
  });
  if (c.apropriacaoDesconsiderados > 0) {
    diag.limitar({
      modulo: 'valores-apropriados',
      indicador: 'Valor resgatado',
      motivo: `${fmt(c.apropriacaoDesconsiderados)} célula(s) de valor resgatado desconsiderada(s) (fórmula inconsistente, negativa ou inválida).`,
      pendencia: null,
    });
  }
}
