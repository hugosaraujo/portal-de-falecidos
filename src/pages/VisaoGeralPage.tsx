import React, { useEffect, useState } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getIndicadoresVisaoGeral, getConsolidacaoMensal, getResgates } from '../services/dataService';
import { IndicadoresVisaoGeral, ConsolidacaoMensal, ProcessoResgate } from '../types/domain';
import { formatarMoeda, formatarPercentual, formatarNumeroInteiro } from '../utils/formatters';
import { KpiCard } from '../components/common/KpiCard';
import { FilterBar } from '../components/common/FilterBar';
import { AccessibleChartWrapper } from '../components/common/AccessibleChartWrapper';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { Users, DollarSign, HeartHandshake, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from 'recharts';

export function VisaoGeralPage() {
  const { filtros } = useFiltros();
  const [indicadores, setIndicadores] = useState<IndicadoresVisaoGeral | null>(null);
  const [consolidacao, setConsolidacao] = useState<ConsolidacaoMensal[]>([]);
  const [resgates, setResgates] = useState<ProcessoResgate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Estados de visibilidade das séries para alternância dinâmica via clique na legenda
  const [seriesOcultasLine, setSeriesOcultasLine] = useState<Record<string, boolean>>({});
  const [seriesOcultasBar, setSeriesOcultasBar] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    Promise.all([
      getIndicadoresVisaoGeral(filtros.competencia),
      getConsolidacaoMensal(filtros.competencia),
      getResgates({ competencia: filtros.competencia }),
    ])
      .then(([ind, cons, resg]) => {
        if (montado) {
          setIndicadores(ind);
          setConsolidacao(cons);
          setResgates(resg);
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

  const alternarSerieLine = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultasLine((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  const alternarSerieBar = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultasBar((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  // Contagem de processos por status para visualização
  const contagemStatus = [
    {
      status: 'Em análise',
      quantidade: resgates.filter((r) => r.status === 'em_analise').length,
      valor: resgates
        .filter((r) => r.status === 'em_analise')
        .reduce((sum, r) => sum + (r.valorTotal ?? 0), 0),
    },
    {
      status: 'A pagar',
      quantidade: resgates.filter((r) => r.status === 'a_pagar').length,
      valor: resgates
        .filter((r) => r.status === 'a_pagar')
        .reduce((sum, r) => sum + (r.valorTotal ?? 0), 0),
    },
    {
      status: 'Pago',
      quantidade: resgates.filter((r) => r.status === 'pago').length,
      valor: resgates
        .filter((r) => r.status === 'pago')
        .reduce((sum, r) => sum + (r.valorTotal ?? 0), 0),
    },
    {
      status: 'Indeferido',
      quantidade: resgates.filter((r) => r.status === 'indeferido').length,
      valor: resgates
        .filter((r) => r.status === 'indeferido')
        .reduce((sum, r) => sum + (r.valorTotal ?? 0), 0),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Barra de Filtros Contextuais: Na Visão Geral, somente Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="visao-geral" />

      {/* Faixa de Indicadores de Topo (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Resgates no Período"
          valor={isLoading ? '...' : formatarNumeroInteiro(indicadores?.totalResgatesPeriodo)}
          subtitulo="Processos registrados no período de competência"
          icone={<Users className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Valor Total Resgatado"
          valor={isLoading ? '...' : formatarMoeda(indicadores?.valorTotalResgatado)}
          subtitulo={
            indicadores && indicadores.resgatesPagosSemValor > 0
              ? `Soma parcial: ${formatarNumeroInteiro(indicadores.resgatesPagosSemValor)} pago(s) sem valor informado`
              : 'Montante liquidado aos herdeiros'
          }
          destaque="positivo"
          icone={<DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
        />

        <KpiCard
          titulo="Orçamento Auxílio Funeral Usado"
          valor={isLoading ? '...' : formatarPercentual(indicadores?.percentualAuxilioFuneralUsado)}
          subtitulo={
            indicadores?.orcamentoAuxilioTotal == null
              ? 'Não disponível: orçamento ausente na fonte'
              : `${formatarMoeda(indicadores.realizadoAuxilioTotal)} de ${formatarMoeda(indicadores.orcamentoAuxilioTotal)}`
          }
          destaque={
            (indicadores?.percentualAuxilioFuneralUsado ?? 0) > 90
              ? 'alerta'
              : 'neutro'
          }
          icone={<HeartHandshake className="w-5 h-5" />}
        />

        <KpiCard
          titulo="Sinistros Pagos sobre Avisados"
          valor={
            isLoading
              ? '...'
              : formatarPercentual(indicadores?.sinistrosPagosSobreAvisadosPercentual)
          }
          subtitulo={`${formatarNumeroInteiro(indicadores?.sinistrosPagosQtd)} pagos / ${
            indicadores?.sinistrosAvisadosQtd == null ? 'avisados não disponíveis' : `${formatarNumeroInteiro(indicadores.sinistrosAvisadosQtd)} avisados`
          }`}
          icone={<ShieldAlert className="w-5 h-5" />}
        />
      </div>

      {/* Gráficos com Alternância Acessível para Tabela Semântica */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Evolução de Valores Consolidados */}
        <AccessibleChartWrapper<ConsolidacaoMensal>
          titulo="Evolução Mensal de Valores"
          subtitulo="Comparativo de valores apropriados e totais por competência"
          descricaoAcessivel="Gráfico de linhas demonstrando a evolução de valores apropriados e valor total consolidado ao longo dos meses."
          dadosTabela={consolidacao}
          colunas={[
            { header: 'Competência', accessor: (item) => item.mesRotulo },
            { header: 'Resgates', accessor: (item) => formatarNumeroInteiro(item.quantidadeResgates), align: 'right' },
            { header: 'Herdeiros', accessor: (item) => formatarNumeroInteiro(item.quantidadeHerdeiros), align: 'right' },
            { header: 'Valor Apropriado', accessor: (item) => formatarMoeda(item.valorApropriado), align: 'right' },
            { header: 'Valor Total', accessor: (item) => formatarMoeda(item.valorTotal), align: 'right' },
          ]}
          chartNode={
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={consolidacao} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="mesRotulo" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(val) => `R$ ${(val / 1000000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(val: any) => [formatarMoeda(Number(val)), '']}
                  labelStyle={{ color: '#0f172a' }}
                />
                <Legend
                  onClick={alternarSerieLine}
                  wrapperStyle={{ cursor: 'pointer', fontSize: '12px', paddingTop: '10px', userSelect: 'none' }}
                  formatter={(value, entry: any) => {
                    const isHidden = seriesOcultasLine[entry.dataKey];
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
                <Line
                  type="monotone"
                  dataKey="valorTotal"
                  name="Valor Total"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  hide={!!seriesOcultasLine['valorTotal']}
                />
                <Line
                  type="monotone"
                  dataKey="valorApropriado"
                  name="Valor Apropriado"
                  stroke="#16a34a"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                  hide={!!seriesOcultasLine['valorApropriado']}
                />
              </LineChart>
            </ResponsiveContainer>
          }
        />

        {/* Gráfico 2: Processos por Status no Período */}
        <AccessibleChartWrapper<{ status: string; quantidade: number; valor: number }>
          titulo="Processos por Status"
          subtitulo="Distribuição da quantidade e valor total por situação na esteira"
          descricaoAcessivel="Gráfico de barras apresentando o volume de processos divididos por status: em análise, a pagar, pago e indeferido."
          dadosTabela={contagemStatus}
          colunas={[
            { header: 'Status', accessor: (item) => item.status },
            { header: 'Quantidade', accessor: (item) => formatarNumeroInteiro(item.quantidade), align: 'right' },
            { header: 'Valor Total', accessor: (item) => formatarMoeda(item.valor), align: 'right' },
          ]}
          chartNode={
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={contagemStatus} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="status" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    name === 'Quantidade' ? formatarNumeroInteiro(Number(val)) : formatarMoeda(Number(val)),
                    name,
                  ]}
                  labelStyle={{ color: '#0f172a' }}
                />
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
                  dataKey="quantidade"
                  name="Quantidade"
                  fill="#0f3d64"
                  radius={[4, 4, 0, 0]}
                  hide={!!seriesOcultasBar['quantidade']}
                />
              </BarChart>
            </ResponsiveContainer>
          }
        />
      </div>
    </div>
  );
}
