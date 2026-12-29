import React from 'react';

export const chartTooltip = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--control-line)',
    borderRadius: '0.5rem',
    boxShadow: 'var(--panel-shadow)',
    color: 'var(--ink)',
  },
  labelStyle: { color: 'var(--ink)', fontWeight: 600 },
  itemStyle: { color: 'var(--ink)' },
  cursor: { fill: 'var(--hover)', stroke: 'var(--line)' },
};

interface SeriesLegendProps {
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: string; color?: string }>;
  hidden: Record<string, boolean>;
  onToggle: (key: string) => void;
}

export function SeriesLegend({ payload, hidden, onToggle }: SeriesLegendProps) {
  return (
    <div className="chart-legend">
      {payload?.map(({ dataKey, value, color }) => {
        if (typeof dataKey !== 'string') return null;
        return (
          <button
            key={dataKey}
            type="button"
            aria-pressed={!hidden[dataKey]}
            onClick={() => onToggle(dataKey)}
          >
            <span className="size-2.5 shrink-0 rounded-xs border border-current" style={{ backgroundColor: color }} aria-hidden="true" />
            {value}
          </button>
        );
      })}
    </div>
  );
}
