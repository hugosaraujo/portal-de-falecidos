/**
 * Esquema da planilha de origem e extração das abas de dados.
 *
 * Colunas sem `campo` contêm dados pessoais: o cabeçalho é validado, mas o conteúdo
 * nunca é extraído. A inscrição e a proposta são extraídas apenas para cruzamentos
 * e detecção de duplicidades em memória (ver server/anonymize) e não saem do backend.
 */

import { readFileSync, statSync } from 'node:fs';
import { abrirPastaDeTrabalho, Celula, ErroPlanilha, PastaDeTrabalho } from './xlsx';

export interface ColunaEsperada {
  cabecalho: string;
  campo?: string;
}

export interface EsquemaAba {
  chave: ChaveAba;
  nome: string;
  colunas: ColunaEsperada[]; // a partir da coluna A, na ordem
}

export type ChaveAba = 'resgates' | 'auxilio' | 'sinistro' | 'apropriacao';

export const ESQUEMA: Record<ChaveAba, EsquemaAba> = {
  resgates: {
    chave: 'resgates',
    nome: 'Resgates Falecidos Geral',
    colunas: [
      { cabecalho: 'Data', campo: 'dataDocumentacao' },
      { cabecalho: 'Inscrição', campo: 'inscricao' },
      { cabecalho: 'Nome' },
      { cabecalho: 'Status', campo: 'status' },
      { cabecalho: 'Manifestação GEJUR' },
      { cabecalho: 'Data do Resgate', campo: 'dataPagamento' },
      { cabecalho: 'Valor', campo: 'valor' },
      { cabecalho: 'Valor Apropriado', campo: 'valorApropriado' },
      { cabecalho: 'Favorecidos', campo: 'favorecidos' },
      { cabecalho: 'OBSERVAÇÕES' },
    ],
  },
  auxilio: {
    chave: 'auxilio',
    nome: 'Auxilio Funeral Geral',
    colunas: [
      { cabecalho: 'Data', campo: 'data' },
      { cabecalho: 'Inscrição', campo: 'inscricao' },
      { cabecalho: 'Nome' },
      { cabecalho: 'Status', campo: 'status' },
      { cabecalho: 'Valor', campo: 'valor' },
      { cabecalho: 'Data do Pagamento', campo: 'dataPagamento' },
      { cabecalho: 'Favorecido' },
      { cabecalho: 'CPF' },
      { cabecalho: 'Contatos' },
      { cabecalho: 'Dados bancários' },
      { cabecalho: 'OBSERVAÇÕES' },
    ],
  },
  sinistro: {
    chave: 'sinistro',
    nome: 'Sinistro',
    colunas: [
      { cabecalho: 'Data Aviso', campo: 'dataAviso' },
      { cabecalho: 'Tipo Sinistralidade', campo: 'tipo' },
      { cabecalho: 'Insc.:', campo: 'inscricao' },
      { cabecalho: 'Nome' },
      { cabecalho: 'Data Evento', campo: 'dataEvento' },
      { cabecalho: 'Recebimento Cert. Obito (FQM) / Dt.Trasm (Seguro)', campo: 'dataRecebimento' },
      { cabecalho: 'Situação', campo: 'situacao' },
      { cabecalho: 'Data Pagamento do Sinistro', campo: 'dataPagamento' },
      { cabecalho: 'Valor Sinistro', campo: 'valor' },
    ],
  },
  apropriacao: {
    chave: 'apropriacao',
    nome: 'Apropriação de Valores',
    colunas: [
      { cabecalho: 'Inscrição', campo: 'inscricao' },
      { cabecalho: 'Nome' },
      { cabecalho: 'PROPOSTA', campo: 'proposta' },
      { cabecalho: 'DATA_CONTABIL', campo: 'dataContabil' },
      { cabecalho: 'SALDO_COTAS_CAPITAL_PAGAR', campo: 'saldoCotas' },
      { cabecalho: 'SALDO_CREDORES_DIVERSOS_DAP', campo: 'saldoDap' },
      { cabecalho: 'SALDO_CREDORES_DIVERSOS_RDC', campo: 'saldoRdc' },
      { cabecalho: 'SALDO_CREDITOS_DIVERSOS_SOBRAS', campo: 'saldoSobras' },
      { cabecalho: 'RENDIMENTOS_DAP', campo: 'rendimentosDap' },
      { cabecalho: 'RENDIMENTOS_RDC', campo: 'rendimentosRdc' },
      { cabecalho: 'Data Resgate', campo: 'dataResgate' },
      { cabecalho: 'VALOR RESGATADO_COTAS_CAPITAL_PAGAR', campo: 'resgatadoCotas' },
      { cabecalho: 'VALOR RESGATADO__CREDORES_DIVERSOS_DAP', campo: 'resgatadoDap' },
      { cabecalho: 'VALOR RESGATADO__CREDORES_DIVERSOS_RDC', campo: 'resgatadoRdc' },
      { cabecalho: 'VALOR RESGATADO__CREDITOS_DIVERSOS_SOBRAS', campo: 'resgatadoSobras' },
    ],
  },
};

export interface LinhaExtraida {
  /** Número da linha na planilha original (1 = cabeçalho). */
  linha: number;
  celulas: Record<string, Celula | undefined>;
}

export type PlanilhaExtraida = Record<ChaveAba, LinhaExtraida[]>;

export interface FontePlanilha {
  planilha: PlanilhaExtraida;
  arquivoModificadoEm: Date;
}

/** Normaliza cabeçalhos: remove espaços extras, acentos e diferença de caixa. */
export function normalizarCabecalho(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function letraColuna(indice: number): string {
  let letra = '';
  let n = indice;
  while (n > 0) {
    const resto = (n - 1) % 26;
    letra = String.fromCharCode(65 + resto) + letra;
    n = Math.floor((n - 1) / 26);
  }
  return letra;
}

function celulaPreenchida(celula: Celula | undefined): boolean {
  if (!celula) return false;
  return !(celula.tipo === 'texto' && celula.valor.trim() === '');
}

/**
 * Valida a estrutura (abas e cabeçalhos) e extrai as linhas das quatro abas de dados.
 * Lança ErroPlanilha em caso de falha estrutural. As mensagens não contêm conteúdo de células.
 */
export function extrairPlanilha(pasta: PastaDeTrabalho): PlanilhaExtraida {
  const nomesNormalizados = new Map(pasta.nomesAbas.map((n) => [n.normalize('NFC').trim(), n]));
  const resultado = {} as PlanilhaExtraida;

  for (const esquema of Object.values(ESQUEMA)) {
    const nomeReal = nomesNormalizados.get(esquema.nome.normalize('NFC'));
    if (!nomeReal) {
      throw new ErroPlanilha(`Aba obrigatória não encontrada na planilha: '${esquema.nome}'.`);
    }

    const ultimaColuna = esquema.colunas.length;
    const linhas = pasta.lerAba(nomeReal, ultimaColuna);
    const cabecalho = linhas.get(1);

    esquema.colunas.forEach((coluna, i) => {
      const celula = cabecalho?.get(i + 1);
      const texto = celula && celula.tipo === 'texto' ? celula.valor : '';
      if (normalizarCabecalho(texto) !== normalizarCabecalho(coluna.cabecalho)) {
        throw new ErroPlanilha(
          `Cabeçalho inesperado na aba '${esquema.nome}', coluna ${letraColuna(i + 1)}: esperado '${coluna.cabecalho}'.`
        );
      }
    });

    const extraidas: LinhaExtraida[] = [];
    const numeros = [...linhas.keys()].filter((n) => n > 1).sort((a, b) => a - b);
    for (const numero of numeros) {
      const celulasLinha = linhas.get(numero)!;
      let preenchida = false;
      for (let c = 1; c <= ultimaColuna; c++) {
        if (celulaPreenchida(celulasLinha.get(c))) {
          preenchida = true;
          break;
        }
      }
      if (!preenchida) continue;

      const celulas: Record<string, Celula | undefined> = {};
      esquema.colunas.forEach((coluna, i) => {
        if (coluna.campo) celulas[coluna.campo] = celulasLinha.get(i + 1);
      });
      extraidas.push({ linha: numero, celulas });
    }
    resultado[esquema.chave] = extraidas;
  }
  return resultado;
}

/** Lê o arquivo em modo somente leitura e extrai as abas de dados. */
export function lerPlanilhaDoArquivo(caminho: string): FontePlanilha {
  let info;
  try {
    info = statSync(caminho);
  } catch {
    throw new ErroPlanilha('Planilha não encontrada no caminho configurado em PLANILHA_PATH.');
  }
  if (!info.isFile()) {
    throw new ErroPlanilha('O caminho configurado em PLANILHA_PATH não é um arquivo.');
  }
  const buf = readFileSync(caminho, { flag: 'r' });
  return { planilha: extrairPlanilha(abrirPastaDeTrabalho(buf)), arquivoModificadoEm: info.mtime };
}
