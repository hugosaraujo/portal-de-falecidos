import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getValoresApropriados } from '../services/dataService';
import { ValorApropriadoRubrica } from '../types/domain';
import { formatarMoeda, formatarPercentual } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { KpiCard } from '../components/common/KpiCard';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { Coins, CheckCircle, Clock, PieChart } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

// Sequência padronizada solicitada pelo cliente:
// 1. Cotas, 2. Sobras, 3. DAP, 4. RDC, 5. Rendimentos
const ORDEM_RUBRICAS = ['cotas', 'sobras', 'dap', 'rdc', 'rendimentos'];

export function ValoresApropriadosPage() {
  const { filtros } = useFiltros();
  const [rubricas, setRubricas] = useState<ValorApropriadoRubrica[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [seriesOcultas, setSeriesOcultas] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    getValoresApropriados(filtros.competencia)
      .then((resultado) => {
        if (montado) {
          setRubricas(resultado);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (montado) {
          setRubricas([]);
          setErro(err instanceof Error ? err.message : 'Erro desconhecido.');
          setIsLoading(false);
        }
      });

    return () => {
      montado = false;
    };
  }, [filtros.competencia]);

  // Ordenação estrita das rubricas
  const rubricasOrdenadas = useMemo(() => {
    return [...rubricas].sort((a, b) => {
      const idxA = ORDEM_RUBRICAS.indexOf(a.rubricaId);
      const idxB = ORDEM_RUBRICAS.indexOf(b.rubricaId);
      return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
    });
  }, [rubricas]);

  // Alternância interativa de séries na legenda do Recharts
  const alternarSerie = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultas((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  // Totais consolidados
  const totais = useMemo(() => {
    // Totais só são definitivos quando todas as rubricas têm valor; caso contrário, null ou parcial.
    const conhecidos = rubricasOrdenadas.filter((r) => r.valorResgatado !== null);
    const resgatado = conhecidos.length > 0 ? conhecidos.reduce((acc, r) => acc + (r.valorResgatado ?? 0), 0) : null;
    const resgatadoParcial = conhecidos.length > 0 && conhecidos.length < rubricasOrdenadas.length;
    const todosRestantes = rubricasOrdenadas.length > 0 && rubricasOrdenadas.every((r) => r.valorRestante !== null);
    const restante = todosRestantes ? rubricasOrdenadas.reduce((acc, r) => acc + (r.valorRestante ?? 0), 0) : null;
    const total = resgatado !== null && restante !== null && !resgatadoParcial ? resgatado + restante : null;
    const percentual = total !== null && total > 0 && resgatado !== null ? (resgatado / total) * 100 : null;
    const semValor = rubricasOrdenadas.filter((r) => r.valorResgatado === null).map((r) => r.rubricaNome);

    return { resgatado, resgatadoParcial, semValor, restante, total, percentual };
  }, [rubricasOrdenadas]);

  return (
    <div className="space-y-6">
      {/* Barra de Filtros: Apenas Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="valores-apropriados" />

      {/* Cards de Totais por Rubrica */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Total Já Resgatado"
          valor={isLoading ? '...' : formatarMoeda(totais.resgatado)}
          subtitulo={totais.resgatadoParcial ? `Soma parcial: sem valor resgatado de ${totais.semValor.join(', ')}` : 'Valores liquidados aos herdeiros'}
          destaque="positivo"
          icone={<CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
        />

        <KpiCard
          titulo="Saldo Restante a Resgatar"
          valor={isLoading ? '...' : formatarMoeda(totais.restante)}
          subtitulo={totais.restante === null ? 'Não disponível: interpretação dos saldos pendente' : 'Passivo remanescente dos falecidos'}
          icone={<Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
        />

        <KpiCard
          titulo="Patrimônio Total Mapeado"
          valor={isLoading ? '...' : formatarMoeda(totais.total)}
          subtitulo={totais.total === null ? 'Não disponível: interpretação dos saldos pendente' : 'Soma total das rubricas contábeis'}
          icone={<Coins className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        />

        <KpiCard
          titulo="Taxa Global de Resgate"
          valor={isLoading ? '...' : formatarPercentual(totais.percentual)}
          subtitulo={totais.percentual === null ? 'Não disponível: interpretação dos saldos pendente' : 'Percentual já resgatado do montante'}
          destaque="positivo"
          icone={<PieChart className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />}
        />
      </div>

      {/* Tabela de Rubricas Contábeis */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Valores Apropriados por Rubrica Contábil
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Demonstrativo contábil: quanto foi resgatado e quanto resta por rubrica (Cotas, Sobras, DAP, RDC e Rendimentos)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" aria-label="Valores Apropriados por Rubrica">
            <caption className="sr-only">Demonstrativo de valores resgatados e saldos restantes por rubrica</caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th scope="col" className="px-4 py-3">Rubrica</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Resgatado</th>
                <th scope="col" className="px-4 py-3 text-right">Saldo Restante</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Total</th>
                <th scope="col" className="px-4 py-3 text-right">% Resgatado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rubricasOrdenadas.map((rub) => (
                <tr key={rub.rubricaId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-xs font-bold text-slate-900 dark:text-slate-100">
                    {rub.rubricaNome}
                  </td>
                  <td className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400 font-semibold text-right tabular-nums">
                    {formatarMoeda(rub.valorResgatado)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 text-right tabular-nums">
                    {formatarMoeda(rub.valorRestante)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-900 dark:text-slate-100 font-bold text-right tabular-nums">
                    {formatarMoeda(rub.valorTotal)}
                  </td>
                  <td className="px-4 py-3 text-xs text-right tabular-nums">
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {formatarPercentual(rub.percentualResgatado)}
                      </span>
                      <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                          style={{ width: `${Math.min(rub.percentualResgatado ?? 0, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60 font-semibold text-xs text-slate-900 dark:text-slate-100">
              <tr>
                <th scope="row" className="px-4 py-3">Total Consolidado</th>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                  {formatarMoeda(totais.resgatado)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatarMoeda(totais.restante)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-bold text-blue-700 dark:text-blue-400">
                  {formatarMoeda(totais.total)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-bold">
                  {formatarPercentual(totais.percentual)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Gráfico Comparativo por Rubrica com Alternador Acessível */}
      <AccessibleChartWrapper<ValorApropriadoRubrica>
        titulo="Comparativo por Rubrica: Resgatado vs. Restante"
        subtitulo="Distribuição financeira de Cotas, Sobras, DAP, RDC e Rendimentos"
        descricaoAcessivel="Gráfico de barras comparando o montante resgatado e o saldo restante para cada rubrica contábil."
        dadosTabela={rubricasOrdenadas}
        colunas={[
          { header: 'Rubrica', accessor: (r) => r.rubricaNome },
          { header: 'Resgatado', accessor: (r) => formatarMoeda(r.valorResgatado), align: 'right' },
          { header: 'Restante', accessor: (r) => formatarMoeda(r.valorRestante), align: 'right' },
          { header: 'Total', accessor: (r) => formatarMoeda(r.valorTotal), align: 'right' },
          { header: '% Resgatado', accessor: (r) => formatarPercentual(r.percentualResgatado), align: 'right' },
        ]}
        chartNode={
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={rubricasOrdenadas} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="rubricaNome" stroke="#64748b" fontSize={11} />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(val) => `R$ ${(val / 1000000).toFixed(1)}M`}
              />
              <Tooltip formatter={(val: any) => [formatarMoeda(val === null || val === undefined ? null : Number(val)), '']} />
              <Legend
                onClick={alternarSerie}
                wrapperStyle={{ cursor: 'pointer', fontSize: '12px', paddingTop: '10px', userSelect: 'none' }}
                formatter={(value, entry: any) => {
                  const isHidden = seriesOcultas[entry.dataKey];
                  return (
                    <span
                      style={{
                        color: isHidden ? '#94a3b8' : undefined,
                        textDecoration: isHidden ? 'line-through' : 'none',
                        cursor: 'pointer',
                      }}
                      title="Clique para alternar visibilidade"
                    >
                      {value}
                    </span>
                  );
                }}
              />
              <Bar
                dataKey="valorResgatado"
                name="Valor Resgatado"
                fill="#16a34a"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['valorResgatado']}
              />
              <Bar
                dataKey="valorRestante"
                name="Saldo Restante"
                fill="#0284c7"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['valorRestante']}
              />
            </BarChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}
