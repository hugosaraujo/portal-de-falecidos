/**
 * Configuração por variáveis de ambiente (ver .env.example).
 */

export interface Configuracao {
  planilhaPath: string;
  host: string;
  porta: number;
}

export class ErroConfiguracao extends Error {}

export function lerConfiguracao(env: NodeJS.ProcessEnv): Configuracao {
  const planilhaPath = env.PLANILHA_PATH?.trim();
  if (!planilhaPath) {
    throw new ErroConfiguracao(
      'Variável PLANILHA_PATH não definida. Informe o caminho local da planilha no arquivo .env (ver .env.example).'
    );
  }
  const porta = Number(env.API_PORT ?? 3001);
  if (!Number.isInteger(porta) || porta <= 0 || porta > 65535) {
    throw new ErroConfiguracao('Variável API_PORT inválida.');
  }
  // Padrão restrito à própria máquina; liberar a rede exige configuração explícita.
  const host = env.API_HOST?.trim() || '127.0.0.1';
  return { planilhaPath, host, porta };
}
