/**
 * Definições de Tipos do Domínio — GECOR/COADM Cooperforte
 * Compartilhadas entre o backend (server/) e o frontend (src/).
 * Em conformidade com docs/contrato-de-dados.md e docs/pendencias.md.
 *
 * Convenção: `null` significa "informação indisponível ou desconhecida" — nunca zero.
 */

export type StatusProcesso = 'em_analise' | 'a_pagar' | 'pago' | 'indeferido';

/** Modalidade de cobertura de sinistro (siglas oficiais). */
export type TipoSeguro = 'Prestamista' | 'FQM' | 'Sem cobertura';

/**
 * Cobertura de um resgate, obtida pelo cruzamento com a aba Sinistro (decisão P2).
 * - `indeterminada`: a inscrição aparece com ambas as modalidades.
 * - `nao_identificada`: nenhuma correspondência (não confundir com "Sem cobertura").
 */
export type CoberturaResgate = 'Prestamista' | 'FQM' | 'indeterminada' | 'nao_identificada';

export type StatusPrazo = 'vencido' | 'atencao' | 'regular' | 'concluido';

export interface ProcessoResgate {
  /** Identificador opaco e temporário, único apenas dentro da carga atual. */
  id: string;
  /** Rótulo exibido (ex.: "#TMP-KXBQRMZD"). Não é número oficial de processo. */
  numeroProcesso: string;
  status: StatusProcesso;
  tipo: CoberturaResgate;
  /** Data de entrada inicial do processo: não disponível na fonte atual. */
  dataEntrada: string | null;
  /** "YYYY-MM-DD" — marco do prazo de 60 dias e da competência (decisão P3). */
  dataDocumentacaoCompleta: string | null;
  /** "YYYY-MM-DD" — data do resgate/pagamento informada na fonte. */
  dataPagamento: string | null;
  quantidadeHerdeiros: number | null;
  valorTotal: number | null;
  valorApropriado: number | null;
  valorNaoApropriado: number | null;
  /** "YYYY-MM" derivada de dataDocumentacaoCompleta. */
  competencia: string | null;
  /** Códigos de alerta de qualidade (sem conteúdo pessoal), ex.: "dataPagamento:data_invalida". */
  alertas: string[];
}

export interface PrazoCalculado {
  dataLimite: Date;
  dataLimiteFormatada: string; // "dd/mm/aaaa"
  diasRestantes: number;
  statusPrazo: StatusPrazo;
  isVencido: boolean;
  isAtencao: boolean;
  isRegular: boolean;
  isConcluido: boolean;
}

/** Quantidade de registros sem a informação, por campo agregado (soma parcial quando > 0). */
export interface RegistrosIncompletos {
  quantidadeHerdeiros: number;
  valorApropriado: number;
  valorNaoApropriado: number;
  valorTotal: number;
}

export interface ConsolidacaoMensal {
  competencia: string; // "YYYY-MM"
  mesRotulo: string; // "Mmm/AAAA"
  quantidadeResgates: number;
  quantidadeHerdeiros: number;
  valorApropriado: number;
  valorNaoApropriado: number;
  valorTotal: number;
  registrosIncompletos: RegistrosIncompletos;
}

export interface AuxilioFuneralItem {
  competencia: string; // "YYYY-MM"
  mesRotulo: string;
  orcado: number | null;
  realizado: number | null;
  saldo: number | null;
  percentualUtilizado: number | null;
  quantidadeBeneficios: number | null;
}

export interface AuxilioFuneralTotais {
  orcado: number | null;
  realizado: number | null;
  saldo: number | null;
  percentualUtilizado: number | null;
  quantidadeBeneficios: number | null;
  /** Benefícios pagos sem valor informado (realizado é soma parcial quando > 0). */
  pagosSemValor: number | null;
}

export interface AuxilioFuneralDados {
  /** Série mensal: vazia enquanto o critério de competência não for validado. */
  mensal: AuxilioFuneralItem[];
  totais: AuxilioFuneralTotais;
}

export interface SinistroMensal extends SinistrosTotais {
  competencia: string;
  mesRotulo: string;
}

export interface SinistroDistribuicao {
  tipo: TipoSeguro;
  quantidade: number;
  valor: number | null;
  percentual: number | null;
}

export interface SinistrosTotais {
  avisadosQtd: number | null;
  avisadosValor: number | null;
  pagosQtd: number | null;
  pagosValor: number | null;
  /** Sinistros pagos sem valor informado (pagosValor é soma parcial quando > 0). */
  pagosSemValor: number | null;
  taxaLiquidacaoQtd: number | null;
  taxaLiquidacaoValor: number | null;
  /** Situação "Sem cobertura" na fonte (pendência P9). */
  semCoberturaQtd: number | null;
  /** Valores recebidos pela cooperativa na situação "RESSARCIDO". */
  ressarcidosQtd: number | null;
  ressarcidosValor: number | null;
}

export interface SinistrosDados {
  competencias?: CompetenciaDisponivel[];
  /** Série mensal: vazia enquanto o critério de competência não for validado. */
  mensal: SinistroMensal[];
  distribuicaoTipo: SinistroDistribuicao[];
  totais: SinistrosTotais;
}

export type RubricaId = 'cotas' | 'dap' | 'rdc' | 'sobras' | 'rendimentos';

export interface ValorApropriadoRubrica {
  rubricaId: RubricaId;
  rubricaNome: string; // "Cotas" | "DAP" | "RDC" | "Sobras" | "Rendimentos"
  valorResgatado: number | null;
  valorRestante: number | null;
  valorTotal: number | null;
  percentualResgatado: number | null;
  /** Células de valor resgatado desconsideradas (inválidas, negativas ou fórmulas inconsistentes). */
  registrosDesconsiderados: number;
}

export interface FiltrosGlobais {
  competencia: string; // 'todas' | 'YYYY-MM'
  status: string; // 'todos' | StatusProcesso
  tipo: string; // 'todos' | TipoSeguro
}

export interface IndicadoresVisaoGeral {
  totalResgatesPeriodo: number;
  valorTotalResgatado: number;
  /** Resgates pagos sem valor informado (valorTotalResgatado é soma parcial quando > 0). */
  resgatesPagosSemValor: number;
  orcamentoAuxilioTotal: number | null;
  realizadoAuxilioTotal: number | null;
  percentualAuxilioFuneralUsado: number | null;
  sinistrosPagosQtd: number | null;
  sinistrosAvisadosQtd: number | null;
  sinistrosPagosSobreAvisadosPercentual: number | null;
  sinistrosPagosValor: number | null;
  sinistrosAvisadosValor: number | null;
}

export interface CompetenciaDisponivel {
  valor: string;
  rotulo: string;
}

// ---------------------------------------------------------------------------
// Diagnóstico de qualidade da carga (sem conteúdo de células)
// ---------------------------------------------------------------------------

export type ModuloPortal =
  | 'visao-geral'
  | 'resgates'
  | 'consolidacao'
  | 'auxilio-funeral'
  | 'sinistros'
  | 'valores-apropriados';

export interface Limitacao {
  modulo: ModuloPortal;
  indicador: string;
  motivo: string;
  pendencia: string | null;
}

export interface AlertaDiagnostico {
  codigo: string;
  coluna: string | null;
  quantidade: number;
  /** Números de linha da planilha (limitado às primeiras ocorrências). */
  linhas: number[];
}

export interface DiagnosticoAba {
  aba: string;
  registrosLidos: number;
  registrosExcluidos: { motivo: string; quantidade: number; linhas: number[] }[];
  alertas: AlertaDiagnostico[];
}

export interface Diagnostico {
  carregadoEm: string;
  arquivoModificadoEm: string;
  abas: DiagnosticoAba[];
  limitacoes: Limitacao[];
  /** Status encontrados na carga completa de resgates. Ausente em versões anteriores da API. */
  statusResgateObservados?: StatusProcesso[];
}
