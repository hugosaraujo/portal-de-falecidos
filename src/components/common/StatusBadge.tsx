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
      classe: 'bg-subtle text-ink border-line',
    },
    a_pagar: {
      label: 'A pagar',
      classe: 'bg-brand-soft text-accent-ink border-line',
    },
    pago: {
      label: 'Pago',
      classe: 'bg-success-soft text-success border-success',
    },
    indeferido: {
      label: 'Indeferido',
      classe: 'bg-subtle text-ink border-line',
    },
  };

  if (!Object.hasOwn(configs, status)) {
    return <span className="text-xs text-muted" aria-label="Status indisponível">{INDISPONIVEL}</span>;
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
      <span className="inline-flex items-center gap-1 text-xs text-muted">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Concluído</span>
      </span>
    );
  }

  if (statusPrazo === 'vencido') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-danger-soft text-danger border border-danger whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Vencido ({Math.abs(diasRestantes)}d)</span>
      </span>
    );
  }

  if (statusPrazo === 'atencao') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-warning-soft text-warning border border-warning whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{diasRestantes === 0 ? 'Vence hoje' :`Restam ${diasRestantes}d`}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{diasRestantes}d restantes</span>
    </span>
  );
}
