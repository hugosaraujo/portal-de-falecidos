import React, { useEffect, useState } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getIndicadoresVisaoGeral, getConsolidacaoMensal, getResgates } from '../services/dataService';
import { IndicadoresVisaoGeral, ConsolidacaoMensal, ProcessoResgate } from '../types/domain';
import { formatarMoeda, formatarPercentual, formatarNumeroInteiro } from '../utils/formatters';
import { calcularPercentual } from '../utils/calculations';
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

type CampoAgregado = 'valorTotal' | 'valorApropriado' | 'quantidadeHerdeiros';

const seriesValores = [
  { chave: 'valorTotal', nome: 'Valor Total', cor: '#0284c7' },
  { chave: 'valorApropriado', nome: 'Valor Apropriado', cor: '#16a34a' },
] as const;

function indiceMes(competencia: string) {
  const [ano, mes] = competencia.split('-').map(Number);
  return ano * 12 + mes - 1;
}

function agruparAnos(meses: ConsolidacaoMensal[]) {
  const anos = new Map<string, ConsolidacaoMensal>();
  for (const mes of meses) {
    const ano = mes.competencia.slice(0, 4);
    const acumulado = anos.get(ano);
    if (!acumulado) {
      anos.set(ano, { ...mes, mesRotulo: ano, registrosIncompletos: { ...mes.registrosIncompletos } });
      continue;
    }
    acumulado.quantidadeResgates += mes.quantidadeResgates;
    for (const campo of ['quantidadeHerdeiros', 'valorTotal', 'valorApropriado', 'valorNaoApropriado'] as const) {
      acumulado[campo] += mes[campo];
      acumulado.registrosIncompletos[campo] += mes.registrosIncompletos[campo];
    }
  }
  return [...anos.values()];
}

function valorDisponivel(item: ConsolidacaoMensal, campo: CampoAgregado) {
  return item.registrosIncompletos[campo] === item.quantidadeResgates ? null : item[campo];
}

function formatarAgregado(item: ConsolidacaoMensal, campo: CampoAgregado, formatar: (valor: number | null) => string) {
  const valor = valorDisponivel(item, campo);
  const parcial = valor !== null && item.registrosIncompletos[campo] > 0;
  return `${formatar(valor)}${parcial ? ' (soma parcial)' : ''}`;
}

export function VisaoGeralPage() {
  const { filtros } = useFiltros();
  const [indicadores, setIndicadores] = useState<IndicadoresVisaoGeral | null>(null);
  const [consolidacao, setConsolidacao] = useState<ConsolidacaoMensal[]>([]);
  const [resgates, setResgates] = useState<ProcessoResgate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Estados de visibilidade das séries para alternância dinâmica via clique na legenda
  const [seriesOcultas, setSeriesOcultas] = useState<Record<string, boolean>>({});
  const [periodo, setPeriodo] = useState('12');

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

  const alternarSerie = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultas((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
  };

  const disponivel = !isLoading && erro === null;
  const anual = periodo === 'anual';
  const meses = disponivel ? consolidacao : [];
  const ultimaCompetencia = meses[meses.length - 1]?.competencia;
  const dadosEvolucao = anual ? agruparAnos(meses) : meses.filter(
    ({ competencia }) => indiceMes(ultimaCompetencia) - indiceMes(competencia) < Number(periodo),
  );
  const dadosGrafico = dadosEvolucao.map((item) => ({
    ...item,
    valorTotal: valorDisponivel(item, 'valorTotal'),
    valorApropriado: valorDisponivel(item, 'valorApropriado'),
  }));

  const contagemStatus = [
    { chave: 'em_analise', rotulo: 'Em análise', classeCor: 'bg-amber-700 dark:bg-amber-400', constaNaFonte: false },
    { chave: 'a_pagar', rotulo: 'A pagar', classeCor: 'bg-sky-700 dark:bg-sky-400', constaNaFonte: false },
    { chave: 'pago', rotulo: 'Pago', classeCor: 'bg-blue-900 dark:bg-blue-300', constaNaFonte: true },
    { chave: 'indeferido', rotulo: 'Indeferido', classeCor: 'bg-rose-700 dark:bg-rose-400', constaNaFonte: true },
  ].map(({ chave, rotulo, classeCor, constaNaFonte }) => {
    const contagem = resgates.filter((resgate) => resgate.status === chave).length;
    const quantidade = disponivel && (constaNaFonte || contagem > 0) ? contagem : null;
    const percentual = quantidade !== null && resgates.length > 0
      ? calcularPercentual(quantidade, resgates.length)
      : null;
    return { rotulo, classeCor, quantidade, percentual };
  });

  const GraficoValores = anual ? BarChart : LineChart;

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
        <AccessibleChartWrapper
          titulo={anual ? 'Evolução Anual de Valores' : 'Evolução Mensal de Valores'}
          subtitulo="Comparativo de valores apropriados e totais por competência"
          descricaoAcessivel={anual
            ? 'Gráfico de colunas com valores consolidados por ano de competência.'
            : 'Gráfico de linhas com valores consolidados por mês de competência.'}
          controles={
            <label className="inline-flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              Período da evolução
              <select
                value={periodo}
                onChange={(event) => setPeriodo(event.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <option value="6">Últimos 6 meses</option>
                <option value="12">Últimos 12 meses</option>
                <option value="anual">Histórico anual</option>
              </select>
            </label>
          }
          dadosTabela={dadosEvolucao}
          colunas={[
            { header: anual ? 'Ano' : 'Competência', accessor: (item) => item.mesRotulo },
            { header: 'Resgates', accessor: (item) => formatarNumeroInteiro(item.quantidadeResgates), align: 'right' },
            { header: 'Herdeiros', accessor: (item) => formatarAgregado(item, 'quantidadeHerdeiros', formatarNumeroInteiro), align: 'right' },
            { header: 'Valor Apropriado', accessor: (item) => formatarAgregado(item, 'valorApropriado', formatarMoeda), align: 'right' },
            { header: 'Valor Total', accessor: (item) => formatarAgregado(item, 'valorTotal', formatarMoeda), align: 'right' },
          ]}
          chartNode={dadosGrafico.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isLoading ? 'Carregando dados…' : 'Nenhum dado disponível no período selecionado.'}
            </p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={320}>
                <GraficoValores data={dadosGrafico} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="mesRotulo" stroke="#64748b" fontSize={11} />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickFormatter={(val) => `R$ ${(val / 1000000).toFixed(1)}M`}
                    />
                    <Tooltip
                      formatter={(_valor, nome, entrada) => {
                        const campo = entrada.dataKey as CampoAgregado;
                        const item = entrada.payload as ConsolidacaoMensal;
                        return [formatarAgregado(item, campo, formatarMoeda), nome];
                      }}
                      labelStyle={{ color: '#0f172a' }}
                    />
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
                  {seriesValores.map(({ chave, nome, cor }) => anual ? (
                    <Bar key={chave} dataKey={chave} name={nome} fill={cor}
                      radius={[4, 4, 0, 0]} hide={!!seriesOcultas[chave]} />
                  ) : (
                    <Line key={chave} dataKey={chave} name={nome} stroke={cor} strokeWidth={2}
                      strokeDasharray={chave === 'valorApropriado' ? '4 4' : undefined}
                      dot={{ r: 3 }} hide={!!seriesOcultas[chave]} />
                  ))}
                </GraficoValores>
              </ResponsiveContainer>
              {dadosEvolucao.some((item) => seriesValores.some(({ chave }) => item.registrosIncompletos[chave] > 0)) && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Há registros sem valor informado. Consulte a tabela para identificar somas parciais e valores indisponíveis.
                </p>
              )}
            </>
          )}
        />

        <AccessibleChartWrapper
          titulo="Processos por Status"
          subtitulo="Percentuais sobre os resgates do período. — indica informação indisponível."
          descricaoAcessivel="Barra proporcional com quantidade e percentual de processos por status."
          alturaGrafico={0}
          dadosTabela={contagemStatus}
          colunas={[
            { header: 'Status', accessor: (item) => item.rotulo },
            { header: 'Quantidade', accessor: (item) => formatarNumeroInteiro(item.quantidade), align: 'right' },
            { header: 'Percentual', accessor: (item) => formatarPercentual(item.percentual), align: 'right' },
          ]}
          chartNode={
            <>
              <div aria-hidden="true" className="flex h-5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ring-1 ring-slate-500 dark:ring-slate-400">
                {contagemStatus.map(({ rotulo, quantidade, classeCor }) => quantidade ? (
                  <span key={rotulo} className={classeCor} style={{ width: `${quantidade / resgates.length * 100}%` }} />
                ) : null)}
              </div>
              <ul className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                {contagemStatus.map(({ rotulo, quantidade, percentual, classeCor }) => (
                  <li key={rotulo} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className={`size-2.5 rounded-full ${classeCor}`} />
                      {rotulo}
                    </span>
                    <span className="tabular-nums text-slate-900 dark:text-slate-100">
                      {formatarNumeroInteiro(quantidade)} · {formatarPercentual(percentual)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          }
        />
      </div>
    </div>
  );
}
