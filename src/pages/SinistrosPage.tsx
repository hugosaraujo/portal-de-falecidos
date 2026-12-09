import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getSinistros } from '../services/dataService';
import { SinistrosDados, SinistroMensal, SinistroDistribuicao } from '../types/domain';
import { formatarMoeda, formatarPercentual, formatarNumeroInteiro } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { KpiCard } from '../components/common/KpiCard';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { ShieldAlert, CheckCircle2, AlertCircle, Percent } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const CORES_POR_TIPO: Record<string, string> = {
  Prestamista: '#0f3d64',
  FQM: '#0284c7',
  'Sem cobertura': '#94a3b8',
};

export function SinistrosPage() {
  const { filtros } = useFiltros();
  const [dados, setDados] = useState<SinistrosDados | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Estados de visibilidade para as legendas interativas
  const [seriesOcultasBar, setSeriesOcultasBar] = useState<Record<string, boolean>>({});
  const [tiposOcultosPie, setTiposOcultosPie] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    getSinistros({
      competencia: filtros.competencia,
      tipo: filtros.tipo,
    })
      .then((resultado) => {
        if (montado) {
          setDados(resultado);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (montado) {
          setDados(null);
          setErro(err instanceof Error ? err.message : 'Erro desconhecido.');
          setIsLoading(false);
        }
      });

    return () => {
      montado = false;
    };
  }, [filtros.competencia, filtros.tipo]);

  // Alternador da legenda de barras
  const alternarSerieBar = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultasBar((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  // Alternador da legenda de pizza (Prestamista, FQM, Sem cobertura)
  const alternarTipoPie = (tipo: string) => {
    if (tipo) {
      setTiposOcultosPie((prev) => ({
        ...prev,
        [tipo]: !prev[tipo],
      }));
    }
  };

  // Filtragem dinâmica dos dados do gráfico de pizza baseado nas fatias ativas
  const distribuicaoOriginal = useMemo(() => {
    return dados?.distribuicaoTipo ?? [];
  }, [dados]);

  const dadosPieFiltrados = useMemo(() => {
    return distribuicaoOriginal.filter((item) => !tiposOcultosPie[item.tipo]);
  }, [distribuicaoOriginal, tiposOcultosPie]);



  // Totais calculados no backend (null = indisponível)
  const totais = useMemo(() => {
    const t = dados?.totais;
    return {
      avisadosQtd: t?.avisadosQtd ?? null,
      avisadosValor: t?.avisadosValor ?? null,
      pagosQtd: t?.pagosQtd ?? null,
      pagosValor: t?.pagosValor ?? null,
      pagosSemValor: t?.pagosSemValor ?? 0,
      taxaQtd: t?.taxaLiquidacaoQtd ?? null,
      taxaValor: t?.taxaLiquidacaoValor ?? null,
      semCoberturaQtd: t?.semCoberturaQtd ?? null,
      ressarcidosQtd: t?.ressarcidosQtd ?? null,
      ressarcidosValor: t?.ressarcidosValor ?? null,
    };
  }, [dados]);

  return (
    <div className="space-y-6">
      {/* Filtros Contextuais: Na tela de Sinistros, Período e Cobertura são exibidos */}
      <FilterBar showCompetencia showTipo competencias={dados?.competencias} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="sinistros" />

      {/* Cards de Indicadores de Sinistros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Sinistros Avisados"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.avisadosQtd)}
          subtitulo="Valor avisado pendente de validação"
          icone={<AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
        />

        <KpiCard
          titulo="Sinistros Pagos (Liquidados)"
          valor={isLoading ? '...' : formatarNumeroInteiro(totais.pagosQtd)}
          subtitulo={`Valor pago: ${formatarMoeda(totais.pagosValor)}${totais.pagosSemValor > 0 ? ` (parcial: ${formatarNumeroInteiro(totais.pagosSemValor)} sem valor)` : ''}`}
          destaque="positivo"
          icone={<CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
        />

        <KpiCard
          titulo="Taxa de Liquidação (Quantidade)"
          valor={isLoading ? '...' : formatarPercentual(totais.taxaQtd)}
          subtitulo={totais.taxaQtd === null ? 'Indisponível sem avisos no período' : 'Pagos sobre avisados no período'}
          icone={<Percent className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        />

        <KpiCard
          titulo="Taxa de Liquidação (Financeiro)"
          valor={isLoading ? '...' : formatarPercentual(totais.taxaValor)}
          subtitulo={totais.taxaValor === null ? 'Valor avisado pendente de validação' : 'Montante pago sobre avisado'}
          destaque="positivo"
          icone={<ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />}
        />
      </div>

      {/* Gráficos de Sinistros com Alternador Acessível */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Avisos x Pagamentos por Mês */}
        <AccessibleChartWrapper<SinistroMensal>
          titulo="Avisos, pagamentos e ressarcimentos por mês"
          subtitulo="Quantidade de avisos e valores pagos e recebidos pela cooperativa"
          descricaoAcessivel="Gráfico mensal com a quantidade de avisos no eixo esquerdo e os valores pagos e ressarcidos no eixo direito."
          dadosTabela={dados?.mensal ?? []}
          colunas={[
            { header: 'Competência', accessor: (m) => m.mesRotulo },
            { header: 'Avisados (Qtd)', accessor: (m) => formatarNumeroInteiro(m.avisadosQtd), align: 'right' },
            { header: 'Avisados (R$)', accessor: (m) => formatarMoeda(m.avisadosValor), align: 'right' },
            { header: 'Pagos (Qtd)', accessor: (m) => formatarNumeroInteiro(m.pagosQtd), align: 'right' },
            { header: 'Pagos (R$)', accessor: (m) => formatarMoeda(m.pagosValor), align: 'right' },
            { header: 'Ressarcidos (Qtd)', accessor: (m) => formatarNumeroInteiro(m.ressarcidosQtd), align: 'right' },
            { header: 'Ressarcidos (R$)', accessor: (m) => formatarMoeda(m.ressarcidosValor), align: 'right' },
            { header: '% Liquidado (Qtd)', accessor: (m) => formatarPercentual(m.taxaLiquidacaoQtd), align: 'right' },
            { header: '% Liquidado (R$)', accessor: (m) => formatarPercentual(m.taxaLiquidacaoValor), align: 'right' },
          ]}
          chartNode={
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={dados?.mensal ?? []} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="mesRotulo" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={formatarMoeda}
                />
                <Tooltip formatter={(valor, nome, item) => [
                  item.dataKey === 'avisadosQtd' ? formatarNumeroInteiro(Number(valor)) : formatarMoeda(Number(valor)),
                  nome,
                ]} />
                <Legend
                  onClick={alternarSerieBar}
                  wrapperStyle={{ cursor: 'pointer', fontSize: '12px', paddingTop: '10px', userSelect: 'none' }}
                  formatter={(value, entry: any) => {
                    const isHidden = seriesOcultasBar[entry.dataKey];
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
                  dataKey="avisadosValor"
                  name="Avisados (R$)"
                  fill="#94a3b8"
                  radius={[3, 3, 0, 0]}
                  hide={!!seriesOcultasBar['avisadosQtd']}
                />
                <Bar
                  yAxisId="valor"
                  dataKey="pagosValor"
                  name="Pagos (R$)"
                  fill="#0f3d64"
                  radius={[3, 3, 0, 0]}
                  hide={!!seriesOcultasBar['pagosValor']}
                />
                <Bar
                  yAxisId="valor"
                  dataKey="ressarcidosValor"
                  name="Ressarcidos (R$)"
                  fill="#047857"
                  radius={[3, 3, 0, 0]}
                  hide={!!seriesOcultasBar['ressarcidosValor']}
                />
              </BarChart>
            </ResponsiveContainer>
          }
        />

        {/* Gráfico 2: Distribuição por Tipo de Seguro com Legenda Interativa */}
        <AccessibleChartWrapper<SinistroDistribuicao>
          titulo="Distribuição por Modalidade de Cobertura"
          subtitulo={`Sinistros pagos por modalidade (clique na legenda para alternar fatias)${
            totais.semCoberturaQtd !== null
              ? `. Sem cobertura ${formatarNumeroInteiro(totais.semCoberturaQtd)} · Ressarcidos à cooperativa ${formatarNumeroInteiro(totais.ressarcidosQtd)} (${formatarMoeda(totais.ressarcidosValor)})`
              : ''
          }`}
          descricaoAcessivel="Gráfico demonstrando a distribuição dos sinistros pagos por modalidade: Prestamista e FQM."
          dadosTabela={distribuicaoOriginal}
          colunas={[
            { header: 'Modalidade', accessor: (d) => d.tipo },
            { header: 'Quantidade', accessor: (d) => formatarNumeroInteiro(d.quantidade), align: 'right' },
            { header: 'Valor (R$)', accessor: (d) => formatarMoeda(d.valor), align: 'right' },
            { header: 'Participação (%)', accessor: (d) => formatarPercentual(d.percentual), align: 'right' },
          ]}
          chartNode={
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Tooltip
                  formatter={(val: any, name: any) => [
                    name === 'Participação (%)' ? formatarPercentual(Number(val)) : formatarMoeda(Number(val)),
                    name,
                  ]}
                />
                <Legend
                  content={() => (
                    <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-xs" style={{ userSelect: 'none' }}>
                      {distribuicaoOriginal.map((item) => {
                        const isHidden = !!tiposOcultosPie[item.tipo];
                        const cor = isHidden ? '#cbd5e1' : (CORES_POR_TIPO[item.tipo] || '#0f3d64');
                        return (
                          <button
                            key={item.tipo}
                            type="button"
                            onClick={() => alternarTipoPie(item.tipo)}
                            className="flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
                            style={{ cursor: 'pointer' }}
                            title="Clique para alternar exibição da fatia"
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: cor }}
                              aria-hidden="true"
                            />
                            <span
                              className={`text-xs ${
                                isHidden ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {item.tipo}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
                <Pie
                  data={dadosPieFiltrados}
                  dataKey="valor"
                  nameKey="tipo"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {dadosPieFiltrados.map((item) => (
                    <Cell
                      key={item.tipo}
                      fill={CORES_POR_TIPO[item.tipo] || '#0f3d64'}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          }
        />
      </div>

      {/* Tabela de Acompanhamento Mensal Detalhado */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Demonstrativo Mensal de Sinistros
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" aria-label="Avisos, pagamentos e ressarcimentos de sinistros">
            <caption className="sr-only">Demonstrativo mensal de avisos, pagamentos e ressarcimentos</caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th scope="col" className="px-4 py-3">Competência</th>
                <th scope="col" className="px-4 py-3 text-right">Avisos (Qtd)</th>
                <th scope="col" className="px-4 py-3 text-right">Avisos (Valor R$)</th>
                <th scope="col" className="px-4 py-3 text-right">Pagos (Qtd)</th>
                <th scope="col" className="px-4 py-3 text-right">Pagos (Valor R$)</th>
                <th scope="col" className="px-4 py-3 text-right">Ressarcidos (Qtd)</th>
                <th scope="col" className="px-4 py-3 text-right">Ressarcidos (R$)</th>
                <th scope="col" className="px-4 py-3 text-right">Taxa Liquidação (Qtd)</th>
                <th scope="col" className="px-4 py-3 text-right font-bold">Taxa Liquidação (R$)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(dados?.mensal ?? []).length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    {isLoading ? 'Carregando sinistros…' : 'Nenhum registro mensal para os filtros selecionados.'}
                  </td>
                </tr>
              )}
              {(dados?.mensal ?? []).map((m) => (
                <tr key={m.competencia} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {m.mesRotulo}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                    {formatarNumeroInteiro(m.avisadosQtd)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                    {formatarMoeda(m.avisadosValor)}
                  </td>
                  <td className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400 font-medium text-right tabular-nums">
                    {formatarNumeroInteiro(m.pagosQtd)}
                  </td>
                  <td className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400 font-semibold text-right tabular-nums">
                    {formatarMoeda(m.pagosValor)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                    {formatarPercentual(m.taxaLiquidacaoQtd)}
                  </td>
                  <td className="px-4 py-3 text-xs text-blue-700 dark:text-blue-400 font-bold text-right tabular-nums">
                    {formatarPercentual(m.taxaLiquidacaoValor)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60 font-semibold text-xs text-slate-900 dark:text-slate-100">
              <tr>
                <th scope="row" className="px-4 py-3">Total Consolidado</th>
                <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.avisadosQtd)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.avisadosValor)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">{formatarNumeroInteiro(totais.pagosQtd)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">{formatarMoeda(totais.pagosValor)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.ressarcidosQtd)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.ressarcidosValor)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatarPercentual(totais.taxaQtd)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-blue-700 dark:text-blue-400 font-bold">{formatarPercentual(totais.taxaValor)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
