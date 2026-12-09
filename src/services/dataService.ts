/**
 * Camada de Acesso a Dados — GECOR/COADM Cooperforte
 * Ponto único de acesso aos dados da aplicação. Consome a API REST do backend
 * (server/, que lê a planilha local) e valida cada resposta contra o contrato em runtime.
 *
 * Não há fallback para dados fictícios: se a API estiver indisponível, as telas exibem erro.
 */

import {
  AuxilioFuneralDados,
  CompetenciaDisponivel,
  ConsolidacaoMensal,
  Diagnostico,
  FiltrosGlobais,
  IndicadoresVisaoGeral,
  Limitacao,
  ModuloPortal,
  ProcessoResgate,
  SinistrosDados,
  ValorApropriadoRubrica,
} from '../types/domain';

import {
  validateAuxilioFuneral,
  validateCompetencias,
  validateConsolidacao,
  validateDiagnostico,
  validateIndicadoresVisaoGeral,
  validateResgates,
  validateSinistros,
  validateValoresApropriados,
} from './validators';

const API_BASE_URL = '/api';

export class ErroServicoDados extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErroServicoDados';
  }
}

async function obter<T>(
  rota: string,
  parametros: Record<string, string | undefined>,
  validar: (dados: unknown) => T
): Promise<T> {
  const query = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros)) {
    // 'todas' / 'todos' são os padrões da API e não precisam ser enviados.
    if (valor && valor !== 'todas' && valor !== 'todos') query.set(chave, valor);
  }
  const qs = query.toString();

  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE_URL}${rota}${qs ? `?${qs}` : ''}`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new ErroServicoDados('Serviço de dados indisponível. Verifique se o backend está em execução.');
  }
  if (!resposta.ok) {
    throw new ErroServicoDados(`O serviço de dados respondeu com erro (HTTP ${resposta.status}).`);
  }
  return validar(await resposta.json());
}

/** Processos de resgate (filtros: competência da documentação completa e status). */
export function getResgates(filtros?: Partial<FiltrosGlobais>): Promise<ProcessoResgate[]> {
  return obter('/resgates', { competencia: filtros?.competencia, status: filtros?.status }, validateResgates);
}

/** Série de consolidação Resgate por competência da documentação completa. */
export function getConsolidacaoMensal(competencia?: string): Promise<ConsolidacaoMensal[]> {
  return obter('/consolidacao', { competencia }, validateConsolidacao);
}

/** Auxílio Funeral: série mensal (quando disponível) e totais. */
export function getAuxilioFuneral(competencia?: string): Promise<AuxilioFuneralDados> {
  return obter('/auxilio-funeral', { competencia }, validateAuxilioFuneral);
}

/** Sinistros: série mensal (quando disponível), distribuição por modalidade e totais. */
export function getSinistros(filtros?: { tipo?: string; competencia?: string }): Promise<SinistrosDados> {
  return obter('/sinistros', { competencia: filtros?.competencia, tipo: filtros?.tipo }, validateSinistros);
}

/** Valores resgatados por rubrica contábil. */
export function getValoresApropriados(competencia?: string): Promise<ValorApropriadoRubrica[]> {
  return obter('/valores-apropriados', { competencia }, validateValoresApropriados);
}

/** Indicadores da faixa de topo da Visão Geral. */
export function getIndicadoresVisaoGeral(competencia?: string): Promise<IndicadoresVisaoGeral> {
  return obter('/visao-geral', { competencia }, validateIndicadoresVisaoGeral);
}

/** Competências disponíveis (derivadas da documentação completa dos resgates). */
export function getCompetenciasDisponiveis(): Promise<CompetenciaDisponivel[]> {
  return obter('/competencias', {}, validateCompetencias);
}

let diagnosticoEmCache: Promise<Diagnostico> | null = null;

/** Diagnóstico da carga (inconsistências e limitações). A carga só muda com o reinício do backend. */
export function getDiagnostico(): Promise<Diagnostico> {
  if (!diagnosticoEmCache) {
    diagnosticoEmCache = obter('/diagnostico', {}, validateDiagnostico).catch((erro) => {
      diagnosticoEmCache = null;
      throw erro;
    });
  }
  return diagnosticoEmCache;
}

/** Limitações conhecidas dos indicadores de um módulo. */
export async function getLimitacoes(modulo: ModuloPortal): Promise<Limitacao[]> {
  const diagnostico = await getDiagnostico();
  return diagnostico.limitacoes.filter((l) => l.modulo === modulo);
}

/** Limpa o cache interno (uso em testes). */
export function limparCacheDataService(): void {
  diagnosticoEmCache = null;
}
