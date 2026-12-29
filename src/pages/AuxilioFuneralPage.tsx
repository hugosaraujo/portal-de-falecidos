import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getAuxilioFuneral } from '../services/dataService';
import { AuxilioFuneralDados, AuxilioFuneralItem } from '../types/domain';
import { formatarMoeda, formatarPercentual, formatarNumeroInteiro } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { chartTooltip, SeriesLegend } from '../components/common/chartTheme';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { KpiCard } from '../components/common/KpiCard';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { HeartHandshake, DollarSign, Wallet, Percent } from 'lucide-react';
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

export function AuxilioFuneralPage() {
  const { filtros } = useFiltros();
  const [resposta, setResposta] = useState<AuxilioFuneralDados | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [seriesOcultas, setSeriesOcultas] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    getAuxilioFuneral(filtros.competencia)
      .then((resultado) => {
        if (montado) {
          setResposta(resultado);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (montado) {
          setResposta(null);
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

  // Série mensal e totais calculados no backend (null = indisponível)
  const dados: AuxilioFuneralItem[] = useMemo(() => resposta?.mensal ?? [], [resposta]);
  const totais = useMemo(() => {
    const t = resposta?.totais;
    return {
      orcadoTotal: t?.orcado ?? null,
      realizadoTotal: t?.realizado ?? null,
      saldoTotal: t?.saldo ?? null,
      percentualTotal: t?.percentualUtilizado ?? null,
      beneficiosTotal: t?.quantidadeBeneficios ?? null,
      pagosSemValor: t?.pagosSemValor ?? 0,
    };
  }, [resposta]);

  return (
    <div className="space-y-5">
      {/* Barra de Filtros: Apenas Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="auxilio-funeral" />

      {/* Cards de Execução Orçamentária */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          titulo="Orçamento Aprovado"
          valor={isLoading ? '...' : formatarMoeda(totais.orcadoTotal)}
          subtitulo={totais.orcadoTotal === null ? 'Não disponível: orçamento ausente na fonte' : 'Dotação total para o período'}
          icone={<Wallet className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Despesa Realizada"
          valor={isLoading ? '...' : formatarMoeda(totais.realizadoTotal)}
          subtitulo={
            totais.pagosSemValor > 0
              ?`${formatarNumeroInteiro(totais.beneficiosTotal)} benefícios pagos (soma parcial: ${formatarNumeroInteiro(totais.pagosSemValor)} sem valor)`
              :`${formatarNumeroInteiro(totais.beneficiosTotal)} benefícios pagos`
          }
          destaque="positivo"
          icone={<DollarSign className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Saldo Orçamentário Disponível"
          valor={isLoading ? '...' : formatarMoeda(totais.saldoTotal)}
          subtitulo={totais.saldoTotal === null ? 'Não disponível: depende do orçamento' : 'Margem orçamentária remanescente'}
          destaque={totais.saldoTotal === null ? 'neutro' : totais.saldoTotal >= 0 ? 'positivo' : 'critico'}
          icone={<HeartHandshake className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Execução Orçamentária"
          valor={isLoading ? '...' : formatarPercentual(totais.percentualTotal)}
          subtitulo={totais.percentualTotal === null ? 'Não disponível: depende do orçamento' : 'Realizado sobre dotação aprovada'}
          destaque={(totais.percentualTotal ?? 0) > 92 ? 'alerta' : 'neutro'}
          icone={<Percent className="w-5 h-5" />}
        />
      </div>

      {/* Tabela de Execução Mensal */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-line bg-subtle">
          <h2 className="text-base font-semibold text-ink">
            Acompanhamento Mensal: Orçado x Realizado x Saldo
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Execução contábil do benefício de auxílio funeral por competência
          </p>
        </div>

        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Acompanhamento do Auxílio Funeral">
          <table className="w-full text-left text-sm border-collapse" aria-label="Acompanhamento do Auxílio Funeral">
            <caption className="sr-only">Demonstrativo mensal orçado versus realizado e saldos do auxílio funeral</caption>
            <thead>
              <tr className="border-b border-line bg-table-heading text-xs font-semibold text-muted">
                <th scope="col" className="px-4 py-3">Competência</th>
                <th scope="col" className="px-4 py-3 text-right">Benefícios</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Orçado</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Realizado</th>
                <th scope="col" className="px-4 py-3 text-right">Saldo Disponível</th>
                <th scope="col" className="px-4 py-3 text-right">% Consumido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {dados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                    Série mensal não disponível: o critério de competência do Auxílio Funeral ainda não foi validado.
                  </td>
                </tr>
              ) : (
                dados.map((item) => (
                  <tr key={item.competencia} className="hover:bg-hover transition-colors">
                    <td className="px-4 py-3 text-xs font-semibold text-ink">
                      {item.mesRotulo}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeBeneficios)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink text-right tabular-nums font-medium">
                      {formatarMoeda(item.orcado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink text-right tabular-nums font-semibold">
                      {formatarMoeda(item.realizado)}
                    </td>
                    <td className={`px-4 py-3 text-xs text-right tabular-nums font-semibold ${
                      item.saldo === null ? 'text-muted' : item.saldo >= 0 ? 'text-success' : 'text-danger'
                    }`}>
                      {formatarMoeda(item.saldo)}
                    </td>
                    <td className="px-4 py-3 text-xs text-right tabular-nums">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-medium text-ink">
                          {formatarPercentual(item.percentualUtilizado)}
                        </span>
                        <div className="w-16 bg-subtle rounded-full h-1.5 overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${
                              (item.percentualUtilizado ?? 0) > 92
                                ? 'bg-warning'
                                : 'bg-brand'
                            }`}
                            style={{ width:`${Math.min(item.percentualUtilizado ?? 0, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {dados.length > 0 && (
              <tfoot className="border-t-2 border-line bg-subtle font-semibold text-xs text-ink">
                <tr>
                  <th scope="row" className="px-4 py-3">Total Acumulado</th>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.beneficiosTotal)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.orcadoTotal)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink">{formatarMoeda(totais.realizadoTotal)}</td>
                  <td className={`px-4 py-3 text-right tabular-nums font-bold ${
                    totais.saldoTotal === null ? 'text-muted' : totais.saldoTotal >= 0 ? 'text-success' : 'text-danger'
                  }`}>
                    {formatarMoeda(totais.saldoTotal)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-ink">
                    {formatarPercentual(totais.percentualTotal)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Gráfico Comparativo com Alternador Acessível */}
      <AccessibleChartWrapper<AuxilioFuneralItem>
        titulo="Comparativo: Orçado vs. Realizado"
        subtitulo="Evolução da dotação aprovada e da despesa liquidada mês a mês"
        descricaoAcessivel="Gráfico de colunas comparando o valor orçado aprovado e o valor liquidado realizado do auxílio funeral."
        dadosTabela={dados}
        colunas={[
          { header: 'Competência', accessor: (d) => d.mesRotulo },
          { header: 'Orçado', accessor: (d) => formatarMoeda(d.orcado), align: 'right' },
          { header: 'Realizado', accessor: (d) => formatarMoeda(d.realizado), align: 'right' },
          { header: 'Saldo', accessor: (d) => formatarMoeda(d.saldo), align: 'right' },
          { header: '% Utilizado', accessor: (d) => formatarPercentual(d.percentualUtilizado), align: 'right' },
        ]}
        chartNode={
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={dados} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid stroke="var(--control-line)" opacity={0.35} vertical={false} />
              <XAxis dataKey="mesRotulo" stroke="var(--muted)" fontSize={11} />
              <YAxis
                stroke="var(--muted)"
                fontSize={11}
                tickFormatter={(val) =>`R$ ${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip {...chartTooltip} formatter={(val: any) => [formatarMoeda(Number(val)), '']} />
              <Legend content={({ payload }) => (
                <SeriesLegend payload={payload} hidden={seriesOcultas} onToggle={alternarSerie} />
              )} />
              <Bar
                dataKey="orcado"
                name="Orçado"
                fill="var(--chart-paid)"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['orcado']}
              />
              <Bar
                dataKey="realizado"
                name="Realizado"
                fill="var(--chart-history)"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['realizado']}
              />
            </BarChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}
