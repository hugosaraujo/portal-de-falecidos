/**
 * Estados de dados compartilhados — GECOR/COADM Cooperforte
 * - AvisoErro: falha ao obter dados do serviço.
 * - AvisoLimitacoes: indicadores indisponíveis ou parciais do módulo (pendências de negócio).
 */

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { getLimitacoes } from '../../services/dataService';
import { Limitacao, ModuloPortal } from '../../types/domain';

export function AvisoErro({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-danger bg-danger-soft px-4 py-3 text-xs text-danger"
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-semibold">Não foi possível carregar os dados desta tela.</p>
        <p className="mt-0.5">{mensagem}</p>
      </div>
    </div>
  );
}

export function AvisoLimitacoes({ modulo }: { modulo: ModuloPortal }) {
  const [limitacoes, setLimitacoes] = useState<Limitacao[]>([]);

  useEffect(() => {
    let montado = true;
    getLimitacoes(modulo)
      .then((itens) => {
        if (montado) setLimitacoes(itens);
      })
      .catch(() => {
        // A falha de carga já é exibida pelo AvisoErro da própria tela.
      });
    return () => {
      montado = false;
    };
  }, [modulo]);

  if (limitacoes.length === 0) return null;

  return (
    <details className="group rounded-xl border border-line bg-subtle px-4 py-2.5 text-xs text-muted">
      <summary className="flex items-center gap-2 cursor-pointer select-none font-medium text-ink rounded">
        <Info className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
        <span>
          Limitações dos dados nesta tela ({limitacoes.length}) — indicadores marcados com"—" estão indisponíveis
        </span>
      </summary>
      <ul className="mt-2 space-y-1.5 pl-5 list-disc">
        {limitacoes.map((l) => (
          <li key={`${l.indicador}-${l.motivo}`}>
            <span className="font-semibold text-ink">{l.indicador}:</span> {l.motivo}
            {l.pendencia && <span className="text-muted"> (pendência {l.pendencia})</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
