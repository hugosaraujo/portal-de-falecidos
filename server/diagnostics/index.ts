/**
 * Registro de inconsistências da carga.
 * Guarda apenas aba, linha, coluna e código da regra — nunca o conteúdo das células.
 */

import type { AlertaDiagnostico, Diagnostico, DiagnosticoAba, Limitacao } from '../../src/types/domain';

const MAX_LINHAS_LISTADAS = 50;

interface Acumulador {
  quantidade: number;
  linhas: number[];
}

function acumular(mapa: Map<string, Acumulador>, chave: string, linha: number): void {
  const item = mapa.get(chave) ?? { quantidade: 0, linhas: [] };
  item.quantidade += 1;
  if (item.linhas.length < MAX_LINHAS_LISTADAS) item.linhas.push(linha);
  mapa.set(chave, item);
}

export class ColetorDiagnostico {
  private readonly abas = new Map<
    string,
    { registrosLidos: number; alertas: Map<string, Acumulador>; exclusoes: Map<string, Acumulador> }
  >();
  private readonly limitacoes: Limitacao[] = [];

  private aba(nome: string) {
    let aba = this.abas.get(nome);
    if (!aba) {
      aba = { registrosLidos: 0, alertas: new Map(), exclusoes: new Map() };
      this.abas.set(nome, aba);
    }
    return aba;
  }

  definirRegistrosLidos(aba: string, quantidade: number): void {
    this.aba(aba).registrosLidos = quantidade;
  }

  /** Registra um alerta. `coluna` é a letra da coluna na planilha (ou null para regras de linha). */
  alertar(aba: string, linha: number, coluna: string | null, codigo: string): void {
    acumular(this.aba(aba).alertas, `${coluna ?? ''}|${codigo}`, linha);
  }

  /** Registra que um registro foi desconsiderado (total ou parcialmente), com o motivo. */
  excluir(aba: string, linha: number, motivo: string): void {
    acumular(this.aba(aba).exclusoes, motivo, linha);
  }

  limitar(limitacao: Limitacao): void {
    this.limitacoes.push(limitacao);
  }

  contarAlertas(aba: string, codigo: string): number {
    let total = 0;
    for (const [chave, item] of this.aba(aba).alertas) {
      if (chave.endsWith(`|${codigo}`)) total += item.quantidade;
    }
    return total;
  }

  gerar(carregadoEm: Date, arquivoModificadoEm: Date): Diagnostico {
    const abas: DiagnosticoAba[] = [...this.abas.entries()].map(([nome, aba]) => ({
      aba: nome,
      registrosLidos: aba.registrosLidos,
      registrosExcluidos: [...aba.exclusoes.entries()]
        .map(([motivo, item]) => ({ motivo, quantidade: item.quantidade, linhas: item.linhas }))
        .sort((a, b) => b.quantidade - a.quantidade),
      alertas: [...aba.alertas.entries()]
        .map(([chave, item]): AlertaDiagnostico => {
          const [coluna, codigo] = chave.split('|');
          return { codigo, coluna: coluna || null, quantidade: item.quantidade, linhas: item.linhas };
        })
        .sort((a, b) => b.quantidade - a.quantidade),
    }));
    return {
      carregadoEm: carregadoEm.toISOString(),
      arquivoModificadoEm: arquivoModificadoEm.toISOString(),
      abas,
      limitacoes: [...this.limitacoes],
    };
  }
}
