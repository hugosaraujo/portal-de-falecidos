/**
 * Definições de Tipos do Domínio — GECOR/COADM Cooperforte
 * Em conformidade estrita com docs/contrato-de-dados.md e pendencias.md
 */

export type StatusProcesso = 'em_analise' | 'a_pagar' | 'pago' | 'indeferido';

export type TipoSeguro = 'Prestamista' | 'FQM' | 'Sem cobertura';

export type StatusPrazo = 'vencido' | 'atencao' | 'regular' | 'concluido';

export interface ProcessoResgate {
  id: string;
  numeroProcesso: string; // Ex: "#1042" (anonimizado)
  status: StatusProcesso;
  tipo: TipoSeguro;
  dataEntrada: string; // "YYYY-MM-DD"
  dataDocumentacaoCompleta: string; // "YYYY-MM-DD" - marco de contagem de 60 dias e competência
  quantidadeHerdeiros: number;
  valorTotal: number;
  valorApropriado: number;
  valorNaoApropriado: number;
  competencia: string; // "YYYY-MM" (derivada da dataDocumentacaoCompleta)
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

export interface ConsolidacaoMensal {
  competencia: string; // "YYYY-MM"
  mesRotulo: string;   // "Mmm/AAAA"
  quantidadeResgates: number;
  quantidadeHerdeiros: number;
  valorApropriado: number;
  valorNaoApropriado: number;
  valorTotal: number;
}

export interface AuxilioFuneralItem {
  competencia: string; // "YYYY-MM"
  mesRotulo: string;   // "Mmm/AAAA"
  orcado: number;
  realizado: number;
  saldo: number;
  percentualUtilizado: number;
  quantidadeBeneficios: number;
}

export interface SinistroMensal {
  competencia: string; // "YYYY-MM"
  mesRotulo: string;   // "Mmm/AAAA"
  avisadosQtd: number;
  avisadosValor: number;
  pagosQtd: number;
  pagosValor: number;
  taxaLiquidacaoQtd: number;
  taxaLiquidacaoValor: number;
}

export interface SinistroDistribuicao {
  tipo: TipoSeguro;
  quantidade: number;
  valor: number;
  percentual: number;
}

export interface SinistrosDados {
  mensal: SinistroMensal[];
  distribuicaoTipo: SinistroDistribuicao[];
}

export interface ValorApropriadoRubrica {
  rubricaId: string;
  rubricaNome: string; // "Cotas" | "DAP" | "RDC" | "Sobras" | "Rendimentos"
  valorResgatado: number;
  valorRestante: number;
  valorTotal: number;
  percentualResgatado: number;
}

export interface FiltrosGlobais {
  competencia: string; // 'todas' | 'YYYY-MM'
  status: string;      // 'todos' | StatusProcesso
  tipo: string;        // 'todos' | TipoSeguro
}

export interface IndicadoresVisaoGeral {
  totalResgatesPeriodo: number;
  valorTotalResgatado: number;
  orcamentoAuxilioTotal: number;
  realizadoAuxilioTotal: number;
  percentualAuxilioFuneralUsado: number;
  sinistrosPagosQtd: number;
  sinistrosAvisadosQtd: number;
  sinistrosPagosSobreAvisadosPercentual: number;
  sinistrosPagosValor: number;
  sinistrosAvisadosValor: number;
}
