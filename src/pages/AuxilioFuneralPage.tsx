import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getAuxilioFuneral } from '../services/dataService';
import { AuxilioFuneralDados, AuxilioFuneralItem } from '../types/domain';
import { formatarMoeda, formatarPercentual, formatarNumeroInteiro } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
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

  const alternarSerie = (entry: any) => {
    const chave = entry?.dataKey;
    if (chave) {
      setSeriesOcultas((prev) => ({
        ...prev,
        [chave]: !prev[chave],
      }));
    }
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
    <div className="space-y-6">
      {/* Barra de Filtros: Apenas Período */}
      <FilterBar showCompetencia={true} showStatus={false} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="auxilio-funeral" />

      {/* Cards de Execução Orçamentária */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Orçamento Aprovado"
          valor={isLoading ? '...' : formatarMoeda(totais.orcadoTotal)}
          subtitulo={totais.orcadoTotal === null ? 'Não disponível: orçamento ausente na fonte' : 'Dotação total para o período'}
          icone={<Wallet className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
        />

        <KpiCard
          titulo="Despesa Realizada"
          valor={isLoading ? '...' : formatarMoeda(totais.realizadoTotal)}
          subtitulo={
            totais.pagosSemValor > 0
              ? `${formatarNumeroInteiro(totais.beneficiosTotal)} benefícios pagos (soma parcial: ${formatarNumeroInteiro(totais.pagosSemValor)} sem valor)`
              : `${formatarNumeroInteiro(totais.beneficiosTotal)} benefícios pagos`
          }
          destaque="positivo"
          icone={<DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
        />

        <KpiCard
          titulo="Saldo Orçamentário Disponível"
          valor={isLoading ? '...' : formatarMoeda(totais.saldoTotal)}
          subtitulo={totais.saldoTotal === null ? 'Não disponível: depende do orçamento' : 'Margem orçamentária remanescente'}
          destaque={totais.saldoTotal === null ? 'neutro' : totais.saldoTotal >= 0 ? 'positivo' : 'critico'}
          icone={<HeartHandshake className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />}
        />

        <KpiCard
          titulo="Execução Orçamentária"
          valor={isLoading ? '...' : formatarPercentual(totais.percentualTotal)}
          subtitulo={totais.percentualTotal === null ? 'Não disponível: depende do orçamento' : 'Realizado sobre dotação aprovada'}
          destaque={(totais.percentualTotal ?? 0) > 92 ? 'alerta' : 'neutro'}
          icone={<Percent className="w-5 h-5 text-slate-600 dark:text-slate-400" />}
        />
      </div>

      {/* Tabela de Execução Mensal */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Acompanhamento Mensal: Orçado x Realizado x Saldo
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Execução contábil do benefício de auxílio funeral por competência
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" aria-label="Acompanhamento do Auxílio Funeral">
            <caption className="sr-only">Demonstrativo mensal orçado versus realizado e saldos do auxílio funeral</caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th scope="col" className="px-4 py-3">Competência</th>
                <th scope="col" className="px-4 py-3 text-right">Benefícios</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Orçado</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Realizado</th>
                <th scope="col" className="px-4 py-3 text-right">Saldo Disponível</th>
                <th scope="col" className="px-4 py-3 text-right">% Consumido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    Série mensal não disponível: o critério de competência do Auxílio Funeral ainda não foi validado.
                  </td>
                </tr>
              ) : (
                dados.map((item) => (
                  <tr key={item.competencia} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.mesRotulo}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                      {formatarNumeroInteiro(item.quantidadeBeneficios)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums font-medium">
                      {formatarMoeda(item.orcado)}
                    </td>
                    <td className="px-4 py-3 text-xs text-blue-700 dark:text-blue-400 text-right tabular-nums font-semibold">
                      {formatarMoeda(item.realizado)}
                    </td>
                    <td className={`px-4 py-3 text-xs text-right tabular-nums font-semibold ${
                      item.saldo === null ? 'text-slate-400' : item.saldo >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {formatarMoeda(item.saldo)}
                    </td>
                    <td className="px-4 py-3 text-xs text-right tabular-nums">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {formatarPercentual(item.percentualUtilizado)}
                        </span>
                        <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${
                              (item.percentualUtilizado ?? 0) > 92
                                ? 'bg-amber-500'
                                : 'bg-blue-600 dark:bg-blue-400'
                            }`}
                            style={{ width: `${Math.min(item.percentualUtilizado ?? 0, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {dados.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/60 font-semibold text-xs text-slate-900 dark:text-slate-100">
                <tr>
                  <th scope="row" className="px-4 py-3">Total Acumulado</th>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarNumeroInteiro(totais.beneficiosTotal)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarMoeda(totais.orcadoTotal)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-blue-700 dark:text-blue-400">{formatarMoeda(totais.realizadoTotal)}</td>
                  <td className={`px-4 py-3 text-right tabular-nums font-bold ${
                    totais.saldoTotal === null ? 'text-slate-400' : totais.saldoTotal >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    {formatarMoeda(totais.saldoTotal)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-slate-900 dark:text-slate-100">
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
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="mesRotulo" stroke="#64748b" fontSize={11} />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`}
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
                dataKey="orcado"
                name="Orçado"
                fill="#0284c7"
                radius={[3, 3, 0, 0]}
                hide={!!seriesOcultas['orcado']}
              />
              <Bar
                dataKey="realizado"
                name="Realizado"
                fill="#16a34a"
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
