// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ABAS_SINTETICAS, CABECALHOS, gerarPlanilhaSintetica } from '../test/fixture';
import { gerarXlsx } from '../test/xlsxSintetico';
import { ESQUEMA, extrairPlanilha, lerPlanilhaDoArquivo } from './planilha';
import { abrirPastaDeTrabalho, ErroPlanilha } from './xlsx';

const diretorio = mkdtempSync(path.join(tmpdir(), 'portal-falecidos-teste-'));
afterAll(() => rmSync(diretorio, { recursive: true, force: true }));

describe('leitor .xlsx', () => {
  it('lê textos compartilhados e inline, números, datas e fórmulas (texto e resultado)', () => {
    const pasta = abrirPastaDeTrabalho(
      gerarXlsx([
        {
          nome: 'Teste',
          linhas: [
            ['texto & <especial>', { textoInline: 'inline' }, 12.5, new Date('2026-01-10T00:00:00Z'), { formula: '1+2', resultado: 3 }],
          ],
        },
      ])
    );
    expect(pasta.nomesAbas).toEqual(['Teste']);
    const linha = pasta.lerAba('Teste', 5).get(1)!;
    expect(linha.get(1)).toEqual({ tipo: 'texto', valor: 'texto & <especial>' });
    expect(linha.get(2)).toEqual({ tipo: 'texto', valor: 'inline' });
    expect(linha.get(3)).toEqual({ tipo: 'numero', valor: 12.5 });
    expect(linha.get(4)).toEqual({ tipo: 'data', valor: '2026-01-10' });
    expect(linha.get(5)).toEqual({ tipo: 'numero', valor: 3, formula: '1+2' });
  });

  it('ignora colunas além do limite solicitado', () => {
    const pasta = abrirPastaDeTrabalho(gerarXlsx([{ nome: 'T', linhas: [['a', 'b', 'c']] }]));
    expect([...pasta.lerAba('T', 2).get(1)!.keys()]).toEqual([1, 2]);
  });

  it('rejeita arquivos que não são .xlsx', () => {
    expect(() => abrirPastaDeTrabalho(Buffer.from('não é uma planilha'))).toThrow(ErroPlanilha);
  });
});

describe('extração das quatro abas', () => {
  const planilha = extrairPlanilha(abrirPastaDeTrabalho(gerarPlanilhaSintetica()));

  it('lê as quatro abas de dados e ignora linhas vazias e abas-modelo', () => {
    expect(planilha.resgates.map((l) => l.linha)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(planilha.auxilio).toHaveLength(4);
    expect(planilha.sinistro).toHaveLength(7);
    expect(planilha.apropriacao).toHaveLength(4);
  });

  it('não extrai colunas com dados pessoais', () => {
    const campos = new Set(
      Object.values(planilha).flatMap((linhas) => linhas.flatMap((l) => Object.keys(l.celulas)))
    );
    for (const proibido of ['nome', 'Nome', 'favorecido', 'cpf', 'contatos', 'dadosBancarios', 'observacoes']) {
      expect(campos.has(proibido)).toBe(false);
    }
    const textos = JSON.stringify(planilha);
    expect(textos).not.toContain('PESSOA FICTICIA');
    expect(textos).not.toContain('FAVORECIDO FICTICIO');
    expect(textos).not.toContain('OBSERVACAO FICTICIA');
  });
});

describe('validação estrutural', () => {
  it('falha quando falta uma aba obrigatória', () => {
    const semSinistro = ABAS_SINTETICAS.filter((a) => a.nome !== 'Sinistro');
    expect(() => extrairPlanilha(abrirPastaDeTrabalho(gerarXlsx(semSinistro)))).toThrow(
      "Aba obrigatória não encontrada na planilha: 'Sinistro'."
    );
  });

  it('falha quando um cabeçalho esperado não confere, sem expor o conteúdo encontrado', () => {
    const abas = ABAS_SINTETICAS.map((a) =>
      a.nome === 'Sinistro'
        ? { ...a, linhas: [CABECALHOS.sinistro.map((h, i) => (i === 3 ? 'CONTEUDO SIGILOSO' : h)), ...a.linhas.slice(1)] }
        : a
    );
    let mensagem = '';
    try {
      extrairPlanilha(abrirPastaDeTrabalho(gerarXlsx(abas)));
    } catch (erro) {
      mensagem = (erro as Error).message;
    }
    expect(mensagem).toBe("Cabeçalho inesperado na aba 'Sinistro', coluna D: esperado 'Nome'.");
    expect(mensagem).not.toContain('SIGILOSO');
  });

  it('aceita cabeçalhos com espaços extras e caixa diferente', () => {
    const abas = ABAS_SINTETICAS.map((a) =>
      a.nome === 'Auxilio Funeral Geral'
        ? { ...a, linhas: [CABECALHOS.auxilio.map((h) => `  ${h.toUpperCase()}  `), ...a.linhas.slice(1)] }
        : a
    );
    expect(() => extrairPlanilha(abrirPastaDeTrabalho(gerarXlsx(abas)))).not.toThrow();
  });

  it('lê o arquivo do disco e falha com mensagem clara quando o caminho não existe', () => {
    const caminho = path.join(diretorio, 'sintetica.xlsx');
    writeFileSync(caminho, gerarPlanilhaSintetica());
    const fonte = lerPlanilhaDoArquivo(caminho);
    expect(fonte.planilha.resgates.length).toBeGreaterThan(0);
    expect(fonte.arquivoModificadoEm).toBeInstanceOf(Date);

    expect(() => lerPlanilhaDoArquivo(path.join(diretorio, 'inexistente.xlsx'))).toThrow(
      'Planilha não encontrada no caminho configurado em PLANILHA_PATH.'
    );
  });

  it('o esquema cobre exatamente os intervalos A–J, A–K, A–I e A–O', () => {
    expect(ESQUEMA.resgates.colunas).toHaveLength(10);
    expect(ESQUEMA.auxilio.colunas).toHaveLength(11);
    expect(ESQUEMA.sinistro.colunas).toHaveLength(9);
    expect(ESQUEMA.apropriacao.colunas).toHaveLength(15);
  });
});
