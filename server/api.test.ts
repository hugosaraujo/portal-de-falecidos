// @vitest-environment node
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  validateAuxilioFuneral,
  validateCompetencias,
  validateConsolidacao,
  validateDiagnostico,
  validateIndicadoresVisaoGeral,
  validateResgates,
  validateSinistros,
  validateValoresApropriados,
} from '../src/services/validators';
import { criarApp } from './app';
import { extrairPlanilha } from './loader/planilha';
import { abrirPastaDeTrabalho } from './loader/xlsx';
import { construirStore } from './store/construir';
import { DADOS_PESSOAIS_FICTICIOS, DATA_CARGA_TESTE, gerarPlanilhaSintetica } from './test/fixture';

let servidor: Server;
let base: string;

beforeAll(async () => {
  let n = 0;
  const store = construirStore(extrairPlanilha(abrirPastaDeTrabalho(gerarPlanilhaSintetica())), {
    carregadoEm: DATA_CARGA_TESTE,
    arquivoModificadoEm: DATA_CARGA_TESTE,
    gerarId: () => {
      n += 1;
      const id = `ID${String(n).padStart(6, '0')}`;
      return { id, numeroProcesso: `#TMP-${id}` };
    },
  });
  servidor = criarApp(store).listen(0, '127.0.0.1');
  await new Promise((resolve) => servidor.once('listening', resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
});

afterAll(() => new Promise<void>((resolve) => servidor.close(() => resolve())));

async function obter(caminho: string) {
  const resposta = await fetch(`${base}${caminho}`);
  return { status: resposta.status, corpo: await resposta.json(), headers: resposta.headers };
}

describe('API REST — contratos', () => {
  const casos: [string, (dados: unknown) => unknown][] = [
    ['/resgates', validateResgates],
    ['/resgates?competencia=2026-01&status=pago', validateResgates],
    ['/consolidacao', validateConsolidacao],
    ['/consolidacao?competencia=2026-01', validateConsolidacao],
    ['/auxilio-funeral', validateAuxilioFuneral],
    ['/auxilio-funeral?competencia=2026-01', validateAuxilioFuneral],
    ['/sinistros', validateSinistros],
    ['/sinistros?tipo=FQM', validateSinistros],
    ['/valores-apropriados', validateValoresApropriados],
    ['/visao-geral', validateIndicadoresVisaoGeral],
    ['/visao-geral?competencia=2026-02', validateIndicadoresVisaoGeral],
    ['/competencias', validateCompetencias],
    ['/diagnostico', validateDiagnostico],
  ];

  it.each(casos)('GET %s responde 200 em conformidade com o contrato', async (caminho, validar) => {
    const { status, corpo, headers } = await obter(caminho);
    expect(status).toBe(200);
    expect(headers.get('cache-control')).toBe('no-store');
    expect(() => validar(corpo)).not.toThrow();
  });

  it('aplica os filtros de cada módulo', async () => {
    expect((await obter('/resgates?competencia=2026-01')).corpo).toHaveLength(3);
    expect((await obter('/resgates?status=indeferido')).corpo).toHaveLength(2);
    expect((await obter('/sinistros?tipo=Prestamista')).corpo.totais.pagosQtd).toBe(2);
  });
});

describe('API REST — validação de parâmetros', () => {
  it.each([
    '/resgates?competencia=2026-13',
    '/resgates?competencia=jan',
    '/resgates?status=aprovado',
    '/resgates?tipo=FQM',
    '/sinistros?tipo=Outro',
    '/consolidacao?status=pago',
    '/competencias?x=1',
    '/resgates?competencia=2026-01&competencia=2026-02',
  ])('GET %s responde 400', async (caminho) => {
    const { status, corpo } = await obter(caminho);
    expect(status).toBe(400);
    expect(typeof corpo.erro).toBe('string');
  });

  it('responde 404 para rotas inexistentes', async () => {
    expect((await obter('/inexistente')).status).toBe(404);
  });
});

describe('API REST — privacidade', () => {
  it('nenhuma resposta contém nomes, inscrições, propostas, contatos ou observações', async () => {
    const caminhos = ['/resgates', '/consolidacao', '/auxilio-funeral', '/sinistros', '/valores-apropriados', '/visao-geral', '/competencias', '/diagnostico'];
    for (const caminho of caminhos) {
      const texto = await (await fetch(`${base}${caminho}`)).text();
      for (const proibido of DADOS_PESSOAIS_FICTICIOS) {
        expect(texto, `${caminho} contém '${proibido}'`).not.toContain(proibido);
      }
    }
  });

  it('não expõe cabeçalho de identificação do servidor', async () => {
    const { headers } = await obter('/competencias');
    expect(headers.get('x-powered-by')).toBeNull();
  });
});
