/**
 * Tratamento de identificadores pessoais.
 *
 * - A inscrição é usada exclusivamente em memória: cruzamento de cobertura (decisão P2)
 *   e detecção de possíveis duplicidades. Nenhuma função daqui devolve a inscrição.
 * - Os identificadores expostos pela API são opacos, aleatórios e temporários: únicos
 *   apenas dentro da carga atual e sem relação com a inscrição (pendência P17).
 */

import { randomBytes } from 'node:crypto';
import type { CoberturaResgate } from '../../src/types/domain';

export type Modalidade = 'Prestamista' | 'FQM';

/** Índice inscrição → modalidades encontradas na aba Sinistro. */
export class IndiceCobertura {
  private readonly modalidades = new Map<string, Set<Modalidade>>();

  registrar(inscricao: string, modalidade: Modalidade): void {
    const conjunto = this.modalidades.get(inscricao) ?? new Set<Modalidade>();
    conjunto.add(modalidade);
    this.modalidades.set(inscricao, conjunto);
  }

  /**
   * Regra P2: somente Prestamista → Prestamista; somente FQM → FQM;
   * ambas → indeterminada; nenhuma correspondência (ou inscrição inválida) → nao_identificada.
   */
  cobertura(inscricao: string | null): CoberturaResgate {
    if (!inscricao) return 'nao_identificada';
    const conjunto = this.modalidades.get(inscricao);
    if (!conjunto || conjunto.size === 0) return 'nao_identificada';
    if (conjunto.size > 1) return 'indeterminada';
    return [...conjunto][0];
  }
}

/**
 * Retorna as linhas cuja chave se repete. A chave é montada pelo chamador (ex.: inscrição + data)
 * e descartada ao fim da função; somente os números de linha são devolvidos.
 */
export function linhasComChaveRepetida(itens: { linha: number; chave: string | null }[]): Set<number> {
  const porChave = new Map<string, number[]>();
  for (const { linha, chave } of itens) {
    if (chave === null) continue;
    const linhas = porChave.get(chave) ?? [];
    linhas.push(linha);
    porChave.set(chave, linhas);
  }
  const repetidas = new Set<number>();
  for (const linhas of porChave.values()) {
    if (linhas.length > 1) linhas.forEach((l) => repetidas.add(l));
  }
  return repetidas;
}

/** Alfabeto só de consoantes: o identificador nunca contém números (que poderiam lembrar inscrições) nem palavras. */
const ALFABETO_ID = 'BCDFGHJKLMNPQRSTVWXZ';
const TAMANHO_ID = 8;

/** Gera identificadores opacos únicos dentro de uma carga (ex.: "#TMP-KXBQRMZD"). */
export function criarGeradorIdTemporario(aleatorio: (bytes: number) => Buffer = randomBytes) {
  const usados = new Set<string>();
  return (): { id: string; numeroProcesso: string } => {
    let id: string;
    do {
      id = [...aleatorio(TAMANHO_ID)].map((b) => ALFABETO_ID[b % ALFABETO_ID.length]).join('');
    } while (usados.has(id));
    usados.add(id);
    return { id, numeroProcesso: `#TMP-${id}` };
  };
}
