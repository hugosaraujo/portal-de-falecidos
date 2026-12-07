import React, { ReactNode } from 'react';
import { INDISPONIVEL } from '../../utils/formatters';

interface KpiCardProps {
  titulo: string;
  valor: string;
  subtitulo?: string;
  icone?: ReactNode;
  destaque?: 'neutro' | 'positivo' | 'alerta' | 'critico';
}

export function KpiCard({ titulo, valor, subtitulo, icone, destaque = 'neutro' }: KpiCardProps) {
  const coresDestaque = {
    neutro: 'border-slate-200 dark:border-slate-800',
    positivo: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10',
    alerta: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10',
    critico: 'border-red-200 dark:border-red-900/60 bg-red-50/20 dark:bg-red-950/10',
  };

  return (
    <div
      className={`bg-white dark:bg-slate-900 border ${coresDestaque[destaque]} rounded-xl p-5 shadow-xs transition-colors flex flex-col justify-between`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-tight">
          {titulo}
        </p>
        {icone && (
          <div className="text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true">
            {icone}
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
          {valor === INDISPONIVEL ? (
            <>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">{INDISPONIVEL}</span>
              <span className="sr-only">Não disponível</span>
            </>
          ) : (
            valor
          )}
        </div>
        {subtitulo && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
            {subtitulo}
          </p>
        )}
      </div>
    </div>
  );
}
