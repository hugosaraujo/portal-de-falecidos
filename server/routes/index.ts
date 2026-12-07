/**
 * Endpoints REST do portal (somente leitura).
 * Os parâmetros são validados; parâmetros desconhecidos ou inválidos retornam 400.
 */

import { Router, Request, Response } from 'express';
import type { Store } from '../store/construir';
import {
  consultarAuxilioFuneral,
  consultarCompetencias,
  consultarConsolidacao,
  consultarResgates,
  consultarSinistros,
  consultarValoresApropriados,
  consultarVisaoGeral,
  TODAS,
  TODOS,
} from '../store/consultas';

const VALIDADORES: Record<string, (valor: string) => boolean> = {
  competencia: (v) => v === TODAS || /^\d{4}-(0[1-9]|1[0-2])$/.test(v),
  status: (v) => [TODOS, 'em_analise', 'a_pagar', 'pago', 'indeferido'].includes(v),
  tipo: (v) => [TODOS, 'Prestamista', 'FQM', 'Sem cobertura'].includes(v),
};

const PADROES: Record<string, string> = { competencia: TODAS, status: TODOS, tipo: TODOS };

class ErroParametro extends Error {}

function lerParametros<K extends string>(req: Request, permitidos: K[]): Record<K, string> {
  for (const chave of Object.keys(req.query)) {
    if (!permitidos.includes(chave as K)) throw new ErroParametro(`Parâmetro não suportado: '${chave}'.`);
  }
  const resultado = {} as Record<K, string>;
  for (const chave of permitidos) {
    const bruto = req.query[chave];
    if (bruto !== undefined && typeof bruto !== 'string') throw new ErroParametro(`Parâmetro inválido: '${chave}'.`);
    const valor = bruto ?? PADROES[chave];
    if (!VALIDADORES[chave](valor)) throw new ErroParametro(`Valor inválido para o parâmetro '${chave}'.`);
    resultado[chave] = valor;
  }
  return resultado;
}

function rota<K extends string>(permitidos: K[], responder: (params: Record<K, string>) => unknown) {
  return (req: Request, res: Response) => {
    try {
      res.json(responder(lerParametros(req, permitidos)));
    } catch (erro) {
      if (erro instanceof ErroParametro) {
        res.status(400).json({ erro: erro.message });
        return;
      }
      res.status(500).json({ erro: 'Falha interna ao processar a consulta.' });
    }
  };
}

export function criarRotas(store: Store): Router {
  const router = Router();

  router.get('/resgates', rota(['competencia', 'status'], (p) => consultarResgates(store, p)));
  router.get('/consolidacao', rota(['competencia'], (p) => consultarConsolidacao(store, p.competencia)));
  router.get('/auxilio-funeral', rota(['competencia'], (p) => consultarAuxilioFuneral(store, p.competencia)));
  router.get('/sinistros', rota(['competencia', 'tipo'], (p) => consultarSinistros(store, p)));
  router.get('/valores-apropriados', rota(['competencia'], (p) => consultarValoresApropriados(store, p.competencia)));
  router.get('/visao-geral', rota(['competencia'], (p) => consultarVisaoGeral(store, p.competencia)));
  router.get('/competencias', rota([], () => consultarCompetencias(store)));
  router.get('/diagnostico', rota([], () => store.diagnostico));

  router.use((_req, res) => {
    res.status(404).json({ erro: 'Recurso não encontrado.' });
  });

  return router;
}
