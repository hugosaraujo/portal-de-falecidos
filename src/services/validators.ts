/**
 * Validador de Esquemas em Tempo de Execução — GECOR/COADM
 * Valida a conformidade dos dados carregados contra o contrato em docs/contrato-de-dados.md
 */

import {
  ProcessoResgate,
  ConsolidacaoMensal,
  AuxilioFuneralItem,
  SinistrosDados,
  ValorApropriadoRubrica,
  StatusProcesso,
  TipoSeguro,
} from '../types/domain';

const STATUS_VALIDOS: StatusProcesso[] = ['em_analise', 'a_pagar', 'pago', 'indeferido'];
const TIPOS_VALIDOS: TipoSeguro[] = ['Prestamista', 'FQM', 'Sem cobertura'];
const RUBRICAS_VALIDAS = ['cotas', 'dap', 'rdc', 'sobras', 'rendimentos'];

export class ContratoDadosError extends Error {
  constructor(message: string) {
    super(`[Contrato de Dados] Violação de esquema: ${message}`);
    this.name = 'ContratoDadosError';
  }
}

/**
 * Valida a lista de processos de resgate
 */
export function validateResgates(data: unknown): ProcessoResgate[] {
  if (!Array.isArray(data)) {
    throw new ContratoDadosError('resgates.json deve ser uma lista (array)');
  }

  return data.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new ContratoDadosError(`Item ${index} em resgates não é um objeto`);
    }

    const {
      id,
      numeroProcesso,
      status,
      tipo,
      dataEntrada,
      dataDocumentacaoCompleta,
      quantidadeHerdeiros,
      valorTotal,
      valorApropriado,
      valorNaoApropriado,
      competencia,
    } = item as Record<string, unknown>;

    if (typeof id !== 'string' || !id) {
      throw new ContratoDadosError(`Item ${index}: 'id' deve ser string não vazia`);
    }
    if (typeof numeroProcesso !== 'string' || !numeroProcesso.startsWith('#')) {
      throw new ContratoDadosError(`Item ${index}: 'numeroProcesso' deve iniciar com '#' (ex: '#1042')`);
    }
    if (!STATUS_VALIDOS.includes(status as StatusProcesso)) {
      throw new ContratoDadosError(`Item ${index}: 'status' inválido (${status})`);
    }
    if (!TIPOS_VALIDOS.includes(tipo as TipoSeguro)) {
      throw new ContratoDadosError(`Item ${index}: 'tipo' inválido (${tipo})`);
    }
    if (typeof dataEntrada !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataEntrada)) {
      throw new ContratoDadosError(`Item ${index}: 'dataEntrada' deve estar no formato YYYY-MM-DD`);
    }
    if (typeof dataDocumentacaoCompleta !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataDocumentacaoCompleta)) {
      throw new ContratoDadosError(`Item ${index}: 'dataDocumentacaoCompleta' deve estar no formato YYYY-MM-DD`);
    }
    if (typeof quantidadeHerdeiros !== 'number' || quantidadeHerdeiros < 1) {
      throw new ContratoDadosError(`Item ${index}: 'quantidadeHerdeiros' deve ser número >= 1`);
    }
    if (typeof valorTotal !== 'number' || valorTotal < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorTotal' deve ser número >= 0`);
    }
    if (typeof valorApropriado !== 'number' || valorApropriado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorApropriado' deve ser número >= 0`);
    }
    if (typeof valorNaoApropriado !== 'number' || valorNaoApropriado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorNaoApropriado' deve ser número >= 0`);
    }

    // Regra homologada: a competência é derivada da data da documentação completa (YYYY-MM)
    const competenciaDerivada = dataDocumentacaoCompleta.substring(0, 7);
    const competenciaFinal = typeof competencia === 'string' && competencia ? competencia : competenciaDerivada;

    return {
      id,
      numeroProcesso,
      status: status as StatusProcesso,
      tipo: tipo as TipoSeguro,
      dataEntrada,
      dataDocumentacaoCompleta,
      quantidadeHerdeiros,
      valorTotal,
      valorApropriado,
      valorNaoApropriado,
      competencia: competenciaFinal,
    };
  });
}

/**
 * Valida os dados de consolidação mensal
 */
export function validateConsolidacao(data: unknown): ConsolidacaoMensal[] {
  if (!Array.isArray(data)) {
    throw new ContratoDadosError('consolidacao.json deve ser uma lista (array)');
  }

  return data.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new ContratoDadosError(`Item ${index} em consolidacao não é um objeto`);
    }

    const {
      competencia,
      mesRotulo,
      quantidadeResgates,
      quantidadeHerdeiros,
      valorApropriado,
      valorNaoApropriado,
      valorTotal,
    } = item as Record<string, unknown>;

    if (typeof competencia !== 'string' || !/^\d{4}-\d{2}$/.test(competencia)) {
      throw new ContratoDadosError(`Item ${index}: 'competencia' deve estar no formato YYYY-MM`);
    }
    if (typeof mesRotulo !== 'string' || !mesRotulo) {
      throw new ContratoDadosError(`Item ${index}: 'mesRotulo' deve ser string não vazia`);
    }
    if (typeof quantidadeResgates !== 'number' || quantidadeResgates < 0) {
      throw new ContratoDadosError(`Item ${index}: 'quantidadeResgates' deve ser número >= 0`);
    }
    if (typeof quantidadeHerdeiros !== 'number' || quantidadeHerdeiros < 0) {
      throw new ContratoDadosError(`Item ${index}: 'quantidadeHerdeiros' deve ser número >= 0`);
    }
    if (typeof valorApropriado !== 'number' || valorApropriado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorApropriado' deve ser número >= 0`);
    }
    if (typeof valorNaoApropriado !== 'number' || valorNaoApropriado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorNaoApropriado' deve ser número >= 0`);
    }
    if (typeof valorTotal !== 'number' || valorTotal < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorTotal' deve ser número >= 0`);
    }

    return {
      competencia,
      mesRotulo,
      quantidadeResgates,
      quantidadeHerdeiros,
      valorApropriado,
      valorNaoApropriado,
      valorTotal,
    };
  });
}

/**
 * Valida a execução orçamentária do Auxílio Funeral
 */
export function validateAuxilioFuneral(data: unknown): AuxilioFuneralItem[] {
  if (!Array.isArray(data)) {
    throw new ContratoDadosError('auxilio-funeral.json deve ser uma lista (array)');
  }

  return data.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new ContratoDadosError(`Item ${index} em auxilio-funeral não é um objeto`);
    }

    const {
      competencia,
      mesRotulo,
      orcado,
      realizado,
      saldo,
      percentualUtilizado,
      quantidadeBeneficios,
    } = item as Record<string, unknown>;

    if (typeof competencia !== 'string' || !/^\d{4}-\d{2}$/.test(competencia)) {
      throw new ContratoDadosError(`Item ${index}: 'competencia' deve estar no formato YYYY-MM`);
    }
    if (typeof mesRotulo !== 'string' || !mesRotulo) {
      throw new ContratoDadosError(`Item ${index}: 'mesRotulo' deve ser string não vazia`);
    }
    if (typeof orcado !== 'number' || orcado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'orcado' deve ser número >= 0`);
    }
    if (typeof realizado !== 'number' || realizado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'realizado' deve ser número >= 0`);
    }
    if (typeof saldo !== 'number') {
      throw new ContratoDadosError(`Item ${index}: 'saldo' deve ser número`);
    }
    if (typeof percentualUtilizado !== 'number') {
      throw new ContratoDadosError(`Item ${index}: 'percentualUtilizado' deve ser número`);
    }
    if (typeof quantidadeBeneficios !== 'number' || quantidadeBeneficios < 0) {
      throw new ContratoDadosError(`Item ${index}: 'quantidadeBeneficios' deve ser número >= 0`);
    }

    return {
      competencia,
      mesRotulo,
      orcado,
      realizado,
      saldo,
      percentualUtilizado,
      quantidadeBeneficios,
    };
  });
}

/**
 * Valida a estrutura de dados de Sinistros
 */
export function validateSinistros(data: unknown): SinistrosDados {
  if (typeof data !== 'object' || data === null) {
    throw new ContratoDadosError('sinistros.json deve ser um objeto contendo mensal e distribuicaoTipo');
  }

  const { mensal, distribuicaoTipo } = data as Record<string, unknown>;

  if (!Array.isArray(mensal)) {
    throw new ContratoDadosError("sinistros.json: campo 'mensal' deve ser uma lista");
  }
  if (!Array.isArray(distribuicaoTipo)) {
    throw new ContratoDadosError("sinistros.json: campo 'distribuicaoTipo' deve ser uma lista");
  }

  const mensalValidado = mensal.map((item, index) => {
    const {
      competencia,
      mesRotulo,
      avisadosQtd,
      avisadosValor,
      pagosQtd,
      pagosValor,
      taxaLiquidacaoQtd,
      taxaLiquidacaoValor,
    } = item as Record<string, unknown>;

    if (typeof competencia !== 'string' || !/^\d{4}-\d{2}$/.test(competencia)) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'competencia' inválida`);
    }
    if (typeof mesRotulo !== 'string' || !mesRotulo) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'mesRotulo' inválido`);
    }
    if (typeof avisadosQtd !== 'number' || avisadosQtd < 0) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'avisadosQtd' inválido`);
    }
    if (typeof avisadosValor !== 'number' || avisadosValor < 0) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'avisadosValor' inválido`);
    }
    if (typeof pagosQtd !== 'number' || pagosQtd < 0) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'pagosQtd' inválido`);
    }
    if (typeof pagosValor !== 'number' || pagosValor < 0) {
      throw new ContratoDadosError(`sinistros mensal[${index}]: 'pagosValor' inválido`);
    }

    return {
      competencia,
      mesRotulo,
      avisadosQtd,
      avisadosValor,
      pagosQtd,
      pagosValor,
      taxaLiquidacaoQtd: typeof taxaLiquidacaoQtd === 'number' ? taxaLiquidacaoQtd : (pagosQtd / (avisadosQtd || 1)) * 100,
      taxaLiquidacaoValor: typeof taxaLiquidacaoValor === 'number' ? taxaLiquidacaoValor : (pagosValor / (avisadosValor || 1)) * 100,
    };
  });

  const distribuicaoValidada = distribuicaoTipo.map((item, index) => {
    const { tipo, quantidade, valor, percentual } = item as Record<string, unknown>;

    if (!TIPOS_VALIDOS.includes(tipo as TipoSeguro)) {
      throw new ContratoDadosError(`sinistros distribuicaoTipo[${index}]: tipo inválido (${tipo})`);
    }
    if (typeof quantidade !== 'number' || quantidade < 0) {
      throw new ContratoDadosError(`sinistros distribuicaoTipo[${index}]: quantidade inválida`);
    }
    if (typeof valor !== 'number' || valor < 0) {
      throw new ContratoDadosError(`sinistros distribuicaoTipo[${index}]: valor inválido`);
    }
    if (typeof percentual !== 'number') {
      throw new ContratoDadosError(`sinistros distribuicaoTipo[${index}]: percentual inválido`);
    }

    return {
      tipo: tipo as TipoSeguro,
      quantidade,
      valor,
      percentual,
    };
  });

  return {
    mensal: mensalValidado,
    distribuicaoTipo: distribuicaoValidada,
  };
}

/**
 * Valida a lista de valores apropriados por rubrica
 */
export function validateValoresApropriados(data: unknown): ValorApropriadoRubrica[] {
  if (!Array.isArray(data)) {
    throw new ContratoDadosError('valores-apropriados.json deve ser uma lista (array)');
  }

  return data.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new ContratoDadosError(`Item ${index} em valores-apropriados não é um objeto`);
    }

    const { rubricaId, rubricaNome, valorResgatado, valorRestante, valorTotal, percentualResgatado } =
      item as Record<string, unknown>;

    if (typeof rubricaId !== 'string' || !RUBRICAS_VALIDAS.includes(rubricaId)) {
      throw new ContratoDadosError(`Item ${index}: 'rubricaId' inválido (${rubricaId})`);
    }
    if (typeof rubricaNome !== 'string' || !rubricaNome) {
      throw new ContratoDadosError(`Item ${index}: 'rubricaNome' deve ser string não vazia`);
    }
    if (typeof valorResgatado !== 'number' || valorResgatado < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorResgatado' deve ser número >= 0`);
    }
    if (typeof valorRestante !== 'number' || valorRestante < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorRestante' deve ser número >= 0`);
    }
    if (typeof valorTotal !== 'number' || valorTotal < 0) {
      throw new ContratoDadosError(`Item ${index}: 'valorTotal' deve ser número >= 0`);
    }

    return {
      rubricaId,
      rubricaNome,
      valorResgatado,
      valorRestante,
      valorTotal,
      percentualResgatado: typeof percentualResgatado === 'number' ? percentualResgatado : (valorResgatado / (valorTotal || 1)) * 100,
    };
  });
}
