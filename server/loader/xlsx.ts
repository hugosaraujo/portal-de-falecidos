/**
 * Leitor mínimo de arquivos .xlsx (somente leitura), sem dependências externas.
 *
 * Motivo: a biblioteca ExcelJS (sem manutenção desde 2024) traz dependências transitivas com
 * vulnerabilidades conhecidas, o que viola a regra de `npm audit` limpo. Este leitor cobre
 * apenas o necessário para o portal: valores das células, resultado armazenado das fórmulas,
 * texto das fórmulas e identificação de células formatadas como data.
 *
 * Nunca registra em log nem inclui em mensagens de erro o conteúdo das células.
 */

import { inflateRawSync } from 'node:zlib';

export class ErroPlanilha extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErroPlanilha';
  }
}

export type Celula =
  | { tipo: 'numero'; valor: number; formula?: string | null }
  | { tipo: 'data'; valor: string; formula?: string | null } // "YYYY-MM-DD"
  | { tipo: 'texto'; valor: string; formula?: string | null }
  | { tipo: 'booleano'; valor: boolean; formula?: string | null }
  | { tipo: 'erro'; valor: string; formula?: string | null };

/** linha (1-based) → coluna (1-based) → célula. Células vazias não são armazenadas. */
export type LinhasAba = Map<number, Map<number, Celula>>;

export interface PastaDeTrabalho {
  nomesAbas: string[];
  /** Lê uma aba, considerando apenas as colunas 1..ultimaColuna. */
  lerAba(nome: string, ultimaColuna: number): LinhasAba;
}

// ---------------------------------------------------------------------------
// ZIP
// ---------------------------------------------------------------------------

interface EntradaZip {
  metodo: number;
  inicio: number;
  tamanhoComprimido: number;
}

function indexarZip(buf: Buffer): Map<string, EntradaZip> {
  let eocd = -1;
  const limite = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= limite; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ErroPlanilha('O arquivo informado não é um .xlsx válido (estrutura ZIP não encontrada).');

  const totalEntradas = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entradas = new Map<string, EntradaZip>();

  for (let n = 0; n < totalEntradas; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) {
      throw new ErroPlanilha('O arquivo informado não é um .xlsx válido (diretório ZIP corrompido).');
    }
    const metodo = buf.readUInt16LE(p + 10);
    const tamanhoComprimido = buf.readUInt32LE(p + 20);
    const lenNome = buf.readUInt16LE(p + 28);
    const lenExtra = buf.readUInt16LE(p + 30);
    const lenComentario = buf.readUInt16LE(p + 32);
    const offsetLocal = buf.readUInt32LE(p + 42);
    const nome = buf.toString('utf8', p + 46, p + 46 + lenNome);

    const lenNomeLocal = buf.readUInt16LE(offsetLocal + 26);
    const lenExtraLocal = buf.readUInt16LE(offsetLocal + 28);
    entradas.set(nome, { metodo, inicio: offsetLocal + 30 + lenNomeLocal + lenExtraLocal, tamanhoComprimido });

    p += 46 + lenNome + lenExtra + lenComentario;
  }
  return entradas;
}

function extrairTexto(buf: Buffer, entradas: Map<string, EntradaZip>, nome: string): string | null {
  const entrada = entradas.get(nome);
  if (!entrada) return null;
  const dados = buf.subarray(entrada.inicio, entrada.inicio + entrada.tamanhoComprimido);
  if (entrada.metodo === 0) return dados.toString('utf8');
  if (entrada.metodo === 8) return inflateRawSync(dados).toString('utf8');
  throw new ErroPlanilha('O arquivo .xlsx usa um método de compressão não suportado.');
}

// ---------------------------------------------------------------------------
// XML (subconjunto do SpreadsheetML)
// ---------------------------------------------------------------------------

function decodificarXml(texto: string): string {
  return texto
    .replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_, ent: string) => {
      switch (ent) {
        case 'lt': return '<';
        case 'gt': return '>';
        case 'amp': return '&';
        case 'quot': return '"';
        case 'apos': return "'";
        default:
          return String.fromCodePoint(ent[1] === 'x' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10));
      }
    })
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function atributos(tag: string): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    resultado[m[1]] = decodificarXml(m[2] ?? m[3] ?? '');
  }
  return resultado;
}

/** Concatena os textos <t> de um <si>/<is>, ignorando a anotação fonética <rPh>. */
function textoRico(xml: string): string {
  const semFonetica = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let texto = '';
  for (const m of semFonetica.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) texto += decodificarXml(m[1]);
  return texto;
}

const FORMATOS_DATA_EMBUTIDOS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);

function formatoEhData(codigo: string): boolean {
  const limpo = codigo
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '');
  return /[dmyhs]/i.test(limpo) && !/^general$/i.test(limpo.trim());
}

function lerEstilosData(xml: string | null): boolean[] {
  if (!xml) return [];
  const formatosPersonalizados = new Map<number, string>();
  for (const m of xml.matchAll(/<numFmt\b[^>]*>/g)) {
    const a = atributos(m[0]);
    formatosPersonalizados.set(Number(a.numFmtId), a.formatCode ?? '');
  }
  const blocoXfs = xml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/);
  if (!blocoXfs) return [];
  const estilos: boolean[] = [];
  for (const m of blocoXfs[1].matchAll(/<xf\b[^>]*>/g)) {
    const id = Number(atributos(m[0]).numFmtId ?? 0);
    const personalizado = formatosPersonalizados.get(id);
    estilos.push(personalizado !== undefined ? formatoEhData(personalizado) : FORMATOS_DATA_EMBUTIDOS.has(id));
  }
  return estilos;
}

function serialParaIso(serial: number, data1904: boolean): string | null {
  if (!Number.isFinite(serial) || serial < 0) return null;
  const dias = Math.floor(serial);
  const base = data1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const d = new Date(base + dias * 86_400_000);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function indiceColuna(ref: string): number {
  let indice = 0;
  for (const ch of ref) {
    const code = ch.charCodeAt(0);
    if (code < 65 || code > 90) break;
    indice = indice * 26 + (code - 64);
  }
  return indice;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export function abrirPastaDeTrabalho(buf: Buffer): PastaDeTrabalho {
  const entradas = indexarZip(buf);
  const workbookXml = extrairTexto(buf, entradas, 'xl/workbook.xml');
  const relsXml = extrairTexto(buf, entradas, 'xl/_rels/workbook.xml.rels');
  if (!workbookXml || !relsXml) {
    throw new ErroPlanilha('O arquivo informado não é uma planilha Excel (.xlsx) válida.');
  }

  const data1904 = /<workbookPr\b[^>]*date1904\s*=\s*["'](1|true)["']/.test(workbookXml);

  const alvos = new Map<string, string>();
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
    const a = atributos(m[0]);
    if (a.Id && a.Target) alvos.set(a.Id, a.Target);
  }

  const abas = new Map<string, string>();
  for (const m of workbookXml.matchAll(/<sheet\b[^>]*>/g)) {
    const a = atributos(m[0]);
    const alvo = alvos.get(a['r:id'] ?? '');
    if (!a.name || !alvo) continue;
    const caminho = alvo.startsWith('/') ? alvo.slice(1) : `xl/${alvo.replace(/^\.\//, '')}`;
    abas.set(a.name, caminho);
  }

  const sharedXml = extrairTexto(buf, entradas, 'xl/sharedStrings.xml');
  const textosCompartilhados: string[] = [];
  if (sharedXml) {
    for (const m of sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g)) {
      textosCompartilhados.push(m[1] ? textoRico(m[1]) : '');
    }
  }

  const estilosData = lerEstilosData(extrairTexto(buf, entradas, 'xl/styles.xml'));

  return {
    nomesAbas: [...abas.keys()],
    lerAba(nome: string, ultimaColuna: number): LinhasAba {
      const caminho = abas.get(nome);
      if (!caminho) throw new ErroPlanilha(`Aba não encontrada: '${nome}'.`);
      const xml = extrairTexto(buf, entradas, caminho);
      if (xml === null) throw new ErroPlanilha(`Conteúdo da aba '${nome}' não encontrado no arquivo.`);

      const linhas: LinhasAba = new Map();
      const sheetData = xml.match(/<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/);
      if (!sheetData) return linhas;

      let linhaSequencial = 0;
      for (const mLinha of sheetData[1].matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const attrLinha = atributos(mLinha[1]);
        const numeroLinha = attrLinha.r ? Number(attrLinha.r) : linhaSequencial + 1;
        linhaSequencial = numeroLinha;
        if (!mLinha[2]) continue;

        const celulas = new Map<number, Celula>();
        let colunaSequencial = 0;
        for (const mCel of mLinha[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const a = atributos(mCel[1]);
          const coluna = a.r ? indiceColuna(a.r) : colunaSequencial + 1;
          colunaSequencial = coluna;
          if (coluna > ultimaColuna || !mCel[2]) continue;

          const conteudo = mCel[2];
          const mFormula = conteudo.match(/<f\b([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/);
          // Fórmula compartilhada sem texto próprio é representada como `null`.
          const formula = mFormula ? (mFormula[2] !== undefined ? decodificarXml(mFormula[2]) : null) : undefined;
          const mValor = conteudo.match(/<v>([\s\S]*?)<\/v>/);
          const bruto = mValor ? decodificarXml(mValor[1]) : undefined;
          const tipo = a.t ?? 'n';

          let celula: Celula | null = null;
          if (tipo === 's') {
            if (bruto !== undefined) celula = { tipo: 'texto', valor: textosCompartilhados[Number(bruto)] ?? '' };
          } else if (tipo === 'inlineStr') {
            const is = conteudo.match(/<is>([\s\S]*?)<\/is>/);
            if (is) celula = { tipo: 'texto', valor: textoRico(is[1]) };
          } else if (tipo === 'str') {
            if (bruto !== undefined) celula = { tipo: 'texto', valor: bruto };
          } else if (tipo === 'b') {
            if (bruto !== undefined) celula = { tipo: 'booleano', valor: bruto === '1' };
          } else if (tipo === 'e') {
            celula = { tipo: 'erro', valor: bruto ?? '#ERRO' };
          } else if (tipo === 'd') {
            if (bruto) celula = { tipo: 'data', valor: bruto.slice(0, 10) };
          } else if (bruto !== undefined && bruto !== '') {
            const numero = Number(bruto);
            const ehData = estilosData[Number(a.s ?? 0)] ?? false;
            const iso = ehData ? serialParaIso(numero, data1904) : null;
            celula = iso ? { tipo: 'data', valor: iso } : { tipo: 'numero', valor: numero };
          }

          if (!celula && formula !== undefined) celula = { tipo: 'erro', valor: '#SEM_RESULTADO' };
          if (celula) {
            if (formula !== undefined) celula.formula = formula;
            celulas.set(coluna, celula);
          }
        }
        if (celulas.size > 0) linhas.set(numeroLinha, celulas);
      }
      return linhas;
    },
  };
}
