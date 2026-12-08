/**
 * AccessibleChartWrapper — GECOR/COADM Cooperforte
 * Requisito estrito de Acessibilidade (WCAG AA):
 * Como o Recharts não é acessível por padrão para leitores de tela,
 * este componente envolve o gráfico e oferece alternância instantânea
 * para uma tabela HTML semântica completa com <caption> e escopos.
 */

import React, { useState, ReactNode } from 'react';
import { BarChart3, Table as TableIcon } from 'lucide-react';

export interface ColumnDef<T> {
  header: string;
  accessor: (item: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
}

interface AccessibleChartWrapperProps<T> {
  titulo: string;
  subtitulo?: string;
  chartNode: ReactNode;
  controles?: ReactNode;
  dadosTabela: T[];
  colunas: ColumnDef<T>[];
  descricaoAcessivel: string;
  alturaGrafico?: number | string;
}

export function AccessibleChartWrapper<T>({
  titulo,
  subtitulo,
  chartNode,
  controles,
  dadosTabela,
  colunas,
  descricaoAcessivel,
  alturaGrafico = 320,
}: AccessibleChartWrapperProps<T>) {
  const [modoVisualizacao, setModoVisualizacao] = useState<'grafico' | 'tabela'>('grafico');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl min-w-0 p-5 shadow-sm transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {titulo}
          </h3>
          {subtitulo && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitulo}
            </p>
          )}
        </div>

        {/* Alternador acessível de visualização */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setModoVisualizacao('grafico')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-blue-600 ${
              modoVisualizacao === 'grafico'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            aria-pressed={modoVisualizacao === 'grafico'}
            aria-label={`Visualizar ${titulo} como gráfico interativo`}
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gráfico</span>
          </button>

          <button
            type="button"
            onClick={() => setModoVisualizacao('tabela')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-blue-600 ${
              modoVisualizacao === 'tabela'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            aria-pressed={modoVisualizacao === 'tabela'}
            aria-label={`Visualizar ${titulo} como tabela de dados acessível`}
          >
            <TableIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tabela Acessível</span>
          </button>
        </div>
      </div>

      <div className="pt-4">
        {controles && <div className="mb-4">{controles}</div>}
        {modoVisualizacao === 'grafico' ? (
          <div>
            <div
              className="w-full relative"
              style={{ minHeight: alturaGrafico }}
              role="region"
              aria-label={descricaoAcessivel}
            >
              {chartNode}
            </div>
            <p className="sr-only">{descricaoAcessivel}. Utilize o botão Tabela Acessível para navegar pelos dados linha a linha.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse" aria-label={titulo}>
              <caption className="sr-only">{descricaoAcessivel}</caption>
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40">
                  {colunas.map((col, idx) => (
                    <th
                      key={idx}
                      scope="col"
                      className={`px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dadosTabela.length === 0 ? (
                  <tr>
                    <td
                      colSpan={colunas.length}
                      className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Nenhum dado disponível no período selecionado.
                    </td>
                  </tr>
                ) : (
                  dadosTabela.map((item, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {colunas.map((col, colIdx) => {
                        const Celula = colIdx === 0 ? 'th' : 'td';
                        return (
                          <Celula
                            scope={colIdx === 0 ? 'row' : undefined}
                            key={colIdx}
                            className={`px-3 py-2.5 text-xs text-slate-800 dark:text-slate-200 tabular-nums font-normal ${
                              col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                            }`}
                          >
                            {col.accessor(item)}
                          </Celula>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
