import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getConsolidacaoMensal } from '../services/dataService';
import { ConsolidacaoMensal } from '../types/domain';
import { formatarMoeda, formatarNumeroInteiro } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { chartTooltip, SeriesLegend } from '../components/common/chartTheme';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { KpiCard } from '../components/common/KpiCard';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { CalendarCheck, DollarSign, Users, PieChart } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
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

  const alternarSerie = (key: string) => {
    setSeriesOcultas((prev) => ({ ...prev, [key]: !prev[key] }));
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
    <div className="space-y-5">
      {/* Barra de Filtros: Apenas Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="consolidacao" />

      {/* Cards de Totais Acumulados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          titulo="Total de Resgates no Período"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.resgates)}
          subtitulo="Processos consolidados"
          icone={<CalendarCheck className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Total de Herdeiros Atendidos"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.herdeiros)}
          subtitulo={totais.semHerdeiros > 0 ?`Soma parcial: ${formatarNumeroInteiro(totais.semHerdeiros)} processo(s) sem informação` : 'Beneficiários habilitados'}
          icone={<Users className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Valor Total Apropriado"
          valor={isLoading ? '...' : formatarMoeda(totais.apropriado)}
          subtitulo={
            totais.semApropriado > 0
              ?`Soma parcial: ${formatarNumeroInteiro(totais.semApropriado)} processo(s) sem valor apropriado`
              :`${totais.total > 0 ? ((totais.apropriado / totais.total) * 100).toFixed(1) : 0}% do total`
          }
          destaque="positivo"
          icone={<DollarSign className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Valor Total Consolidado"
          valor={isLoading ? '...' : formatarMoeda(totais.total)}
          subtitulo={
            totais.semTotal > 0
              ?`Soma parcial: ${formatarNumeroInteiro(totais.semTotal)} processo(s) sem valor`
              :`Não apropriado: ${formatarMoeda(totais.naoApropriado)}${totais.semNaoApropriado > 0 ? ' (parcial)' : ''}`
          }
          icone={<PieChart className="w-5 h-5" />}
        />
      </div>

      {/* Tabela de Consolidação Resgate */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-line bg-subtle">
          <h2 className="text-base font-semibold text-ink">
            Demonstrativo de Consolidação Resgate
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Agrupamento por competência da data de documentação completa
          </p>
        </div>

        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Consolidação Mensal">
          <table className="w-full text-left text-sm border-collapse" aria-label="Consolidação Mensal">
            <caption className="sr-only">Demonstrativo mensal de processos, herdeiros e valores apropriados</caption>
            <thead>
              <tr className="border-b border-line bg-table-heading text-xs font-semibold text-muted">
                <th scope="col" className="px-4 py-3">Mês / Ano</th>
                <th scope="col" className="px-4 py-3 text-right">Qtd. Resgates</th>
                <th scope="col" className="px-4 py-3 text-right">Qtd. Herdeiros</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Apropriado</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Não Apropriado</th>
                <th scope="col" className="px-4 py-3 text-right font-bold">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {dados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                    Nenhum registro para o período selecionado.
                  </td>
                </tr>
              ) : (
                dados.map((item) => (
                  <tr key={item.competencia} className="hover:bg-hover transition-colors">
                    <td className="px-4 py-3 text-xs font-semibold text-ink">
                      {item.mesRotulo}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeResgates)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeHerdeiros)}
                    </td>
                    <td className="px-4 py-3 text-xs text-success font-medium text-right tabular-nums">
                      {formatarMoeda(item.valorApropriado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted text-right tabular-nums">
                      {formatarMoeda(item.valorNaoApropriado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink font-bold text-right tabular-nums">
                      {formatarMoeda(item.valorTotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {dados.length > 0 && (
              <tfoot className="border-t-2 border-line bg-subtle font-semibold text-xs text-ink">
                <tr>
                  <th scope="row" className="px-4 py-3">Total Consolidado</th>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.resgates)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.herdeiros)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-success">{formatarMoeda(totais.apropriado)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.naoApropriado)}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-ink">{formatarMoeda(totais.total)}</td>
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
              <CartesianGrid stroke="var(--control-line)" opacity={0.35} vertical={false} />
              <XAxis dataKey="mesRotulo" stroke="var(--muted)" fontSize={11} />
              <YAxis
                stroke="var(--muted)"
                fontSize={11}
                tickFormatter={(val) =>`R$ ${(val / 1000000).toFixed(1)}M`}
              />
              <Tooltip {...chartTooltip} formatter={(val: any) => [formatarMoeda(Number(val)), '']} />
              <Legend content={({ payload }) => (
                <SeriesLegend payload={payload} hidden={seriesOcultas} onToggle={alternarSerie} />
              )} />
              <Bar
                dataKey="valorApropriado"
                name="Valor Apropriado"
                fill="var(--chart-history)"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['valorApropriado']}
                stroke="var(--chart-edge)"
              >
                {dados.map(({ competencia }) => (
                  <Cell
                    key={competencia}
                    fill={competencia === filtros.competencia ? 'var(--brand)' : 'var(--chart-history)'}
                  />
                ))}
              </Bar>
              <Bar
                dataKey="valorNaoApropriado"
                name="Valor Não Apropriado"
                fill="var(--chart-neutral)"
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
