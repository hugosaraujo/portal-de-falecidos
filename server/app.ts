/**
 * Aplicação Express: API em /api e, opcionalmente, os arquivos estáticos do build do frontend.
 */

import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { criarRotas } from './routes';
import type { Store } from './store/construir';

export function criarApp(store: Store, opcoes: { diretorioEstatico?: string } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use('/api', criarRotas(store));

  const estatico = opcoes.diretorioEstatico;
  if (estatico && existsSync(path.join(estatico, 'index.html'))) {
    app.use(express.static(estatico, { index: 'index.html' }));
    // Navegação do SPA: qualquer rota fora de /api devolve o index.html.
    app.get('*', (_req, res) => res.sendFile(path.join(estatico, 'index.html')));
  }

  return app;
}
