/**
 * Ponto de entrada do backend do Portal de Falecidos.
 * Carrega a planilha uma única vez na inicialização; para recarregar, reinicie o serviço.
 * Logs exibem apenas contagens — nunca conteúdo de células.
 */

import dotenv from 'dotenv';
import path from 'node:path';
import { criarApp } from './app';
import { ErroConfiguracao, lerConfiguracao } from './config';
import { lerPlanilhaDoArquivo } from './loader/planilha';
import { ErroPlanilha } from './loader/xlsx';
import { construirStore } from './store/construir';

dotenv.config({ quiet: true });

function encerrar(mensagem: string): never {
  console.error(`[portal-falecidos] Falha na inicialização: ${mensagem}`);
  process.exit(1);
}

let configuracao;
try {
  configuracao = lerConfiguracao(process.env);
} catch (erro) {
  encerrar(erro instanceof ErroConfiguracao ? erro.message : 'configuração inválida.');
}

let store;
try {
  const inicio = Date.now();
  const fonte = lerPlanilhaDoArquivo(configuracao.planilhaPath);
  store = construirStore(fonte.planilha, { carregadoEm: new Date(), arquivoModificadoEm: fonte.arquivoModificadoEm });
  console.log(`[portal-falecidos] Planilha carregada em ${Date.now() - inicio} ms.`);
  for (const aba of store.diagnostico.abas) {
    const alertas = aba.alertas.reduce((s, a) => s + a.quantidade, 0);
    console.log(`[portal-falecidos]   ${aba.aba}: ${aba.registrosLidos} registros lidos, ${alertas} alertas de qualidade.`);
  }
} catch (erro) {
  // Erros estruturais têm mensagens próprias e seguras; demais erros não são detalhados.
  encerrar(erro instanceof ErroPlanilha ? erro.message : 'erro inesperado ao processar a planilha.');
}

const diretorioEstatico = path.resolve(process.cwd(), 'dist');
const app = criarApp(store, { diretorioEstatico });

app.listen(configuracao.porta, configuracao.host, () => {
  console.log(`[portal-falecidos] API disponível em http://${configuracao.host}:${configuracao.porta}/api`);
});
