/**
 * Gerador de arquivos .xlsx sintéticos para testes automatizados.
 * Usa exclusivamente dados fictícios definidos nos próprios testes.
 */

import { crc32, deflateRawSync } from 'node:zlib';

/** Valor de célula sintética: texto, número, data, fórmula com resultado ou vazio. */
export type ValorSintetico =
  | string
  | number
  | Date
  | null
  | undefined
  | { formula: string; resultado: number }
  | { textoInline: string };

export interface AbaSintetica {
  nome: string;
  linhas: ValorSintetico[][];
}

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function letra(indice: number): string {
  let s = '';
  let n = indice;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function serialExcel(data: Date): number {
  return (Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate()) - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function zip(arquivos: Record<string, string>): Buffer {
  const locais: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const dados = Buffer.from(conteudo, 'utf8');
    const comprimido = deflateRawSync(dados);
    const nomeBuf = Buffer.from(nome, 'utf8');
    const crc = crc32(dados);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nomeBuf.length, 26);
    locais.push(local, nomeBuf, comprimido);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(comprimido.length, 20);
    cd.writeUInt32LE(dados.length, 24);
    cd.writeUInt16LE(nomeBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nomeBuf);

    offset += 30 + nomeBuf.length + comprimido.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(arquivos).length, 8);
  eocd.writeUInt16LE(Object.keys(arquivos).length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locais, centralBuf, eocd]);
}

/** Gera um .xlsx com as abas informadas. Datas usam o estilo 1 (formato de data embutido 14). */
export function gerarXlsx(abas: AbaSintetica[]): Buffer {
  const compartilhados: string[] = [];
  const indiceCompartilhado = new Map<string, number>();
  const textoCompartilhado = (t: string) => {
    if (!indiceCompartilhado.has(t)) {
      indiceCompartilhado.set(t, compartilhados.length);
      compartilhados.push(t);
    }
    return indiceCompartilhado.get(t)!;
  };

  const arquivos: Record<string, string> = {};
  abas.forEach((aba, i) => {
    const linhasXml = aba.linhas
      .map((linha, l) => {
        const celulas = linha
          .map((valor, c) => {
            const ref = `${letra(c + 1)}${l + 1}`;
            if (valor === null || valor === undefined) return '';
            if (valor instanceof Date) return `<c r="${ref}" s="1"><v>${serialExcel(valor)}</v></c>`;
            if (typeof valor === 'number') return `<c r="${ref}"><v>${valor}</v></c>`;
            if (typeof valor === 'string') return `<c r="${ref}" t="s"><v>${textoCompartilhado(valor)}</v></c>`;
            if ('textoInline' in valor) return `<c r="${ref}" t="inlineStr"><is><t>${escapar(valor.textoInline)}</t></is></c>`;
            return `<c r="${ref}"><f>${escapar(valor.formula)}</f><v>${valor.resultado}</v></c>`;
          })
          .join('');
        return `<row r="${l + 1}">${celulas}</row>`;
      })
      .join('');
    arquivos[`xl/worksheets/sheet${i + 1}.xml`] =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${linhasXml}</sheetData></worksheet>`;
  });

  arquivos['xl/workbook.xml'] =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${abas
      .map((a, i) => `<sheet name="${escapar(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('')}</sheets></workbook>`;
  arquivos['xl/_rels/workbook.xml.rels'] =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
      )
      .join('')}</Relationships>`;
  arquivos['xl/styles.xml'] =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`;
  arquivos['xl/sharedStrings.xml'] =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${compartilhados.length}" uniqueCount="${compartilhados.length}">${compartilhados
      .map((t) => `<si><t xml:space="preserve">${escapar(t)}</t></si>`)
      .join('')}</sst>`;

  return zip(arquivos);
}
