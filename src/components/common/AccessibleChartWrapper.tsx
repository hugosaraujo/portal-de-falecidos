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
    <div className="panel min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-line">
        <div>
          <h2 className="text-lg font-semibold text-ink tracking-tight">
            {titulo}
          </h2>
          {subtitulo && (
            <p className="text-xs text-muted mt-0.5">
              {subtitulo}
            </p>
          )}
        </div>

        {/* Alternador acessível de visualização */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg">
          <button
            type="button"
            onClick={() => setModoVisualizacao('grafico')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              modoVisualizacao === 'grafico'
                ? 'bg-brand text-on-brand'
                : 'text-muted hover:bg-hover hover:text-ink'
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
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              modoVisualizacao === 'tabela'
                ? 'bg-brand text-on-brand'
                : 'text-muted hover:bg-hover hover:text-ink'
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
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Dados de ${titulo}`}>
            <table className="w-full text-left text-sm border-collapse" aria-label={titulo}>
              <caption className="sr-only">{descricaoAcessivel}</caption>
              <thead>
                <tr className="border-b border-line bg-table-heading">
                  {colunas.map((col, idx) => (
                    <th
                      key={idx}
                      scope="col"
                      className={`px-3 py-2.5 text-xs font-semibold text-ink ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {dadosTabela.length === 0 ? (
                  <tr>
                    <td
                      colSpan={colunas.length}
                      className="px-3 py-6 text-center text-xs text-muted"
                    >
                      Nenhum dado disponível no período selecionado.
                    </td>
                  </tr>
                ) : (
                  dadosTabela.map((item, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="hover:bg-hover transition-colors"
                    >
                      {colunas.map((col, colIdx) => {
                        const Celula = colIdx === 0 ? 'th' : 'td';
                        return (
                          <Celula
                            scope={colIdx === 0 ? 'row' : undefined}
                            key={colIdx}
                            className={`px-3 py-2.5 text-xs text-ink tabular-nums font-normal ${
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
