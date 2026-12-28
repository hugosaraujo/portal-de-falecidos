import React from 'react';
import { StatusProcesso, StatusPrazo } from '../../types/domain';
import { INDISPONIVEL } from '../../utils/formatters';
import { Clock, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface ProcessoBadgeProps {
  status: StatusProcesso;
}

export function ProcessoBadge({ status }: ProcessoBadgeProps) {
  const configs: Record<StatusProcesso, { label: string; classe: string }> = {
    em_analise: {
      label: 'Em análise',
      classe: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    },
    a_pagar: {
      label: 'A pagar',
      classe: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    },
    pago: {
      label: 'Pago',
      classe: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    },
    indeferido: {
      label: 'Indeferido',
      classe: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
    },
  };

  if (!Object.hasOwn(configs, status)) {
    return <span className="text-xs text-slate-500 dark:text-slate-400" aria-label="Status indisponível">{INDISPONIVEL}</span>;
  }
  const { label, classe } = configs[status];

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${classe} whitespace-nowrap`}
    >
      {label}
    </span>
  );
}

interface PrazoBadgeProps {
  statusPrazo: StatusPrazo;
  diasRestantes: number;
}

export function PrazoBadge({ statusPrazo, diasRestantes }: PrazoBadgeProps) {
  if (statusPrazo === 'concluido') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Concluído</span>
      </span>
    );
  }

  if (statusPrazo === 'vencido') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Vencido ({Math.abs(diasRestantes)}d)</span>
      </span>
    );
  }

  if (statusPrazo === 'atencao') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{diasRestantes === 0 ? 'Vence hoje' : `Restam ${diasRestantes}d`}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{diasRestantes}d restantes</span>
    </span>
  );
}
