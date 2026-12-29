import React, { ReactNode } from 'react';
import { INDISPONIVEL } from '../../utils/formatters';

interface KpiCardProps {
  titulo: string;
  valor: string;
  subtitulo?: string;
  icone?: ReactNode;
  destaque?: 'neutro' | 'positivo' | 'alerta' | 'critico';
}

const coresDestaque = {
  neutro: 'text-ink',
  positivo: 'text-success',
  alerta: 'text-warning',
  critico: 'text-danger',
};

export function KpiCard({ titulo, valor, subtitulo, icone, destaque = 'neutro' }: KpiCardProps) {
  return (
    <div className="panel flex min-w-0 items-start gap-3 border-s-4 border-s-brand px-3 py-4 sm:px-4">
      {icone && (
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-accent-ink" aria-hidden="true">
          {icone}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm leading-snug font-semibold text-ink">{titulo}</p>
        <div className={`mt-1 text-xl font-bold tracking-tight wrap-anywhere xl:text-2xl ${coresDestaque[destaque]}`}>
          {valor === INDISPONIVEL ? (
            <>
              <span aria-hidden="true" className="text-muted">{INDISPONIVEL}</span>
              <span className="sr-only">Não disponível</span>
            </>
          ) : (
            valor
          )}
        </div>
        {subtitulo && <p className="mt-1 text-xs leading-snug text-muted">{subtitulo}</p>}
      </div>
    </div>
  );
}
