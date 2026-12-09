import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getConsolidacaoMensal } from '../services/dataService';
import { ConsolidacaoMensal } from '../types/domain';
import { formatarMoeda, formatarNumeroInteiro } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { KpiCard } from '../components/common/KpiCard';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { CalendarCheck, DollarSign, Users, PieChart } from 'lucide-react';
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

export function ConsolidacaoPage() {
  const { filtros } = useFiltros();
  const [dados, setDados] = useState<ConsolidacaoMensal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [seriesOcultas, setSeriesOcultas] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    getConsolidacaoMensal(filtros.competencia)
      .then((resultado) => {
        if (montado) {
          setDados(resultado);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (montado) {
          setErro(err instanceof Error ? err.message : 'Erro desconhecido.');
          setIsLoading(false);
        }
      });

    return () => {
      montado = false;
    };
  }, [filtros.competencia]);

  const alternarSerie = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultas((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  // Totais consolidados acumulados
  const totais = useMemo(() => {
    return dados.reduce(
      (acc, item) => ({
        resgates: acc.resgates + item.quantidadeResgates,
        herdeiros: acc.herdeiros + item.quantidadeHerdeiros,
        apropriado: acc.apropriado + item.valorApropriado,
        naoApropriado: acc.naoApropriado + item.valorNaoApropriado,
        total: acc.total + item.valorTotal,
        semHerdeiros: acc.semHerdeiros + item.registrosIncompletos.quantidadeHerdeiros,
        semApropriado: acc.semApropriado + item.registrosIncompletos.valorApropriado,
        semNaoApropriado: acc.semNaoApropriado + item.registrosIncompletos.valorNaoApropriado,
        semTotal: acc.semTotal + item.registrosIncompletos.valorTotal,
      }),
      { resgates: 0, herdeiros: 0, apropriado: 0, naoApropriado: 0, total: 0, semHerdeiros: 0, semApropriado: 0, semNaoApropriado: 0, semTotal: 0 }
    );
  }, [dados]);

  return (
    <div className="space-y-6">
      {/* Barra de Filtros: Apenas Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="consolidacao" />

      {/* Cards de Totais Acumulados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Total de Resgates no Período"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.resgates)}
          subtitulo="Processos consolidados"
          icone={<CalendarCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        />

        <KpiCard
          titulo="Total de Herdeiros Atendidos"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.herdeiros)}
          subtitulo={totais.semHerdeiros > 0 ? `Soma parcial: ${formatarNumeroInteiro(totais.semHerdeiros)} processo(s) sem informação` : 'Beneficiários habilitados'}
          icone={<Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />}
        />

        <KpiCard
          titulo="Valor Total Apropriado"
          valor={isLoading ? '...' : formatarMoeda(totais.apropriado)}
          subtitulo={
            totais.semApropriado > 0
              ? `Soma parcial: ${formatarNumeroInteiro(totais.semApropriado)} processo(s) sem valor apropriado`
              : `${totais.total > 0 ? ((totais.apropriado / totais.total) * 100).toFixed(1) : 0}% do total`
          }
          destaque="positivo"
          icone={<DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
        />

        <KpiCard
          titulo="Valor Total Consolidado"
          valor={isLoading ? '...' : formatarMoeda(totais.total)}
          subtitulo={
            totais.semTotal > 0
              ? `Soma parcial: ${formatarNumeroInteiro(totais.semTotal)} processo(s) sem valor`
              : `Não apropriado: ${formatarMoeda(totais.naoApropriado)}${totais.semNaoApropriado > 0 ? ' (parcial)' : ''}`
          }
          icone={<PieChart className="w-5 h-5 text-slate-600 dark:text-slate-400" />}
        />
      </div>

      {/* Tabela de Consolidação Resgate */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Demonstrativo de Consolidação Resgate
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Agrupamento por competência da data de documentação completa
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" aria-label="Consolidação Mensal">
            <caption className="sr-only">Demonstrativo mensal de processos, herdeiros e valores apropriados</caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th scope="col" className="px-4 py-3">Mês / Ano</th>
                <th scope="col" className="px-4 py-3 text-right">Qtd. Resgates</th>
                <th scope="col" className="px-4 py-3 text-right">Qtd. Herdeiros</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Apropriado</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Não Apropriado</th>
                <th scope="col" className="px-4 py-3 text-right font-bold">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhum registro para o período selecionado.
                  </td>
                </tr>
              ) : (
                dados.map((item) => (
                  <tr key={item.competencia} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.mesRotulo}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeResgates)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeHerdeiros)}
                    </td>
                    <td className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400 font-medium text-right tabular-nums">
                      {formatarMoeda(item.valorApropriado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 text-right tabular-nums">
                      {formatarMoeda(item.valorNaoApropriado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-900 dark:text-slate-100 font-bold text-right tabular-nums">
                      {formatarMoeda(item.valorTotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {dados.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60 font-semibold text-xs text-slate-900 dark:text-slate-100">
                <tr>
                  <th scope="row" className="px-4 py-3">Total Consolidado</th>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.resgates)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.herdeiros)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">{formatarMoeda(totais.apropriado)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.naoApropriado)}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-blue-700 dark:text-blue-400">{formatarMoeda(totais.total)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Gráfico Analítico com Alternador Acessível */}
      <AccessibleChartWrapper<ConsolidacaoMensal>
        titulo="Distribuição Mensal: Apropriado vs. Não Apropriado"
        subtitulo="Comparativo de composição financeira por mês de competência"
        descricaoAcessivel="Gráfico de barras comparando montantes apropriados e não apropriados mês a mês."
        dadosTabela={dados}
        colunas={[
          { header: 'Mês', accessor: (d) => d.mesRotulo },
          { header: 'Apropriado', accessor: (d) => formatarMoeda(d.valorApropriado), align: 'right' },
          { header: 'Não Apropriado', accessor: (d) => formatarMoeda(d.valorNaoApropriado), align: 'right' },
          { header: 'Total', accessor: (d) => formatarMoeda(d.valorTotal), align: 'right' },
        ]}
        chartNode={
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={dados} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="mesRotulo" stroke="#64748b" fontSize={11} />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(val) => `R$ ${(val / 1000000).toFixed(1)}M`}
              />
              <Tooltip formatter={(val: any) => [formatarMoeda(Number(val)), '']} />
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
                dataKey="valorApropriado"
                name="Valor Apropriado"
                fill="#16a34a"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['valorApropriado']}
              />
              <Bar
                dataKey="valorNaoApropriado"
                name="Valor Não Apropriado"
                fill="#94a3b8"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['valorNaoApropriado']}
              />
            </BarChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}
