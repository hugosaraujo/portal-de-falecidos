import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getDiagnostico, getResgates } from '../services/dataService';
import { ProcessoResgate, StatusProcesso } from '../types/domain';
import { calcularPrazo60Dias } from '../utils/calculations';
import { formatarMoeda, formatarData, formatarNumeroInteiro, INDISPONIVEL } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { ProcessoBadge, PrazoBadge } from '../components/common/StatusBadge';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { Search, ArrowUpDown } from 'lucide-react';

export function ResgatesPage() {
  const { filtros } = useFiltros();
  const [resgates, setResgates] = useState<ProcessoResgate[]>([]);
  const [statusObservados, setStatusObservados] = useState<StatusProcesso[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [ordenarPorPrazo, setOrdenarPorPrazo] = useState(false);

  // Data de referência dos prazos: o dia atual
  const dataReferencia = useMemo(() => new Date(), []);

  useEffect(() => {
    let montado = true;
    setIsLoading(true);
    setErro(null);

    getResgates({
      competencia: filtros.competencia,
      status: filtros.status,
    })
      .then((dados) => {
        if (montado) {
          setResgates(dados);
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
  }, [filtros.competencia, filtros.status]);

  useEffect(() => {
    let montado = true;
    getDiagnostico()
      .then(({ statusResgateObservados }) => {
        if (montado && statusResgateObservados) setStatusObservados(statusResgateObservados);
      })
      .catch(() => {
        // A lista de resgates permanece disponível se o diagnóstico falhar.
      });
    return () => {
      montado = false;
    };
  }, []);

  // Contadores rápidos por status
  const totaisStatus = useMemo(() => {
    const emAnalise = resgates.filter((r) => r.status === 'em_analise').length;
    const aPagar = resgates.filter((r) => r.status === 'a_pagar').length;
    return {
      emAnalise: emAnalise > 0 || statusObservados.includes('em_analise') ? emAnalise : null,
      aPagar: aPagar > 0 || statusObservados.includes('a_pagar') ? aPagar : null,
      pago: resgates.filter((r) => r.status === 'pago').length,
      indeferido: resgates.filter((r) => r.status === 'indeferido').length,
    };
  }, [resgates, statusObservados]);

  // Processos com cálculo de prazo incorporado
  const processosComPrazo = useMemo(() => {
    return resgates.map((processo) => {
      // Sem data de documentação completa válida não há prazo calculável.
      const prazo = processo.dataDocumentacaoCompleta
        ? calcularPrazo60Dias(processo.dataDocumentacaoCompleta, processo.status, dataReferencia)
        : null;
      return {
        ...processo,
        prazo,
      };
    });
  }, [resgates, dataReferencia]);

  // Filtragem e ordenação
  const processosFiltrados = useMemo(() => {
    let resultado = [...processosComPrazo];

    if (busca.trim()) {
      const termo = busca.trim().toLowerCase();
      resultado = resultado.filter((p) =>
        p.numeroProcesso.toLowerCase().includes(termo)
      );
    }

    if (ordenarPorPrazo) {
      resultado.sort((a, b) => {
        // Vencidos primeiro, depois em atenção, depois regulares, e concluídos por último
        // Processos sem prazo calculável ficam por último
        const peso = (status: string | undefined) => {
          if (status === 'vencido') return 1;
          if (status === 'atencao') return 2;
          if (status === 'regular') return 3;
          if (status === 'concluido') return 4;
          return 5;
        };
        const difPeso = peso(a.prazo?.statusPrazo) - peso(b.prazo?.statusPrazo);
        if (difPeso !== 0) return difPeso;
        return (a.prazo?.diasRestantes ?? 0) - (b.prazo?.diasRestantes ?? 0);
      });
    }

    return resultado;
  }, [processosComPrazo, busca, ordenarPorPrazo]);

  return (
    <div className="space-y-6">
      {/* Filtros Contextuais: Na tela de Resgates, Período e Status são exibidos */}
      <FilterBar showCompetencia={true} showStatus={true} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="resgates" />

      {/* Cartões de Status da Esteira */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Em Análise</div>
          <div className="text-xl sm:text-2xl font-bold text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
            {isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.emAnalise)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">A Pagar</div>
          <div className="text-xl sm:text-2xl font-bold text-indigo-700 dark:text-indigo-400 mt-1 tabular-nums">
            {isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.aPagar)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Pago</div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.pago)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Indeferido</div>
          <div className="text-xl sm:text-2xl font-bold text-slate-700 dark:text-slate-300 mt-1 tabular-nums">
            {isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.indeferido)}
          </div>
        </div>
      </div>

      {/* Tabela de Prazos Detalhada */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        {/* Barra de Ações da Tabela */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-850/50">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Acompanhamento de Prazos (Regra: Doc. Completa + 60 dias corridos)
            </h2>
            <span className="text-xs bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full tabular-nums">
              {processosFiltrados.length} processos
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Campo de Busca Rápida por ID */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar processo..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="text-xs pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden"
              />
            </div>

            {/* Ordenação por Urgência de Prazo */}
            <button
              type="button"
              onClick={() => setOrdenarPorPrazo((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors focus-visible:ring-2 focus-visible:ring-blue-600 ${
                ordenarPorPrazo
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Priorizar Urgência</span>
            </button>
          </div>
        </div>

        {/* Tabela de Dados com Destaque de Prazos (Coluna Cobertura removida conforme solicitação) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" aria-label="Processos de Resgates a Herdeiros">
            <caption className="sr-only">
              Tabela de processos de resgate a herdeiros com status operacional e prazos limites de 60 dias corridos.
            </caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th scope="col" className="px-4 py-3">Identificador</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Doc. Completa</th>
                <th scope="col" className="px-4 py-3">Data Limite (+60d)</th>
                <th scope="col" className="px-4 py-3">Situação do Prazo</th>
                <th scope="col" className="px-4 py-3 text-right">Herdeiros</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {processosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhum processo encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                processosFiltrados.map((proc) => {
                  const { prazo } = proc;

                  // Destaque visual estrito de linha
                  let linhaClasse = 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors';
                  if (prazo?.isVencido) {
                    linhaClasse = 'bg-red-50/30 dark:bg-red-950/15 hover:bg-red-50/50 dark:hover:bg-red-950/25 transition-colors';
                  } else if (prazo?.isAtencao) {
                    linhaClasse = 'bg-amber-50/30 dark:bg-amber-950/15 hover:bg-amber-50/50 dark:hover:bg-amber-950/25 transition-colors';
                  }

                  return (
                    <tr key={proc.id} className={linhaClasse}>
                      {/* Identificador Sintético */}
                      <td className="px-4 py-3 text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {proc.numeroProcesso}
                      </td>

                      {/* Status do Processo */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <ProcessoBadge status={proc.status} />
                      </td>

                      {/* Data Documentação Completa (Marco Inicial) */}
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatarData(proc.dataDocumentacaoCompleta)}
                      </td>

                      {/* Data Limite (+60 dias corridos) com Destaque Cromático Estrito */}
                      <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap font-medium">
                        {!prazo ? (
                          <span className="text-slate-400 dark:text-slate-500">{INDISPONIVEL}</span>
                        ) : prazo.isVencido ? (
                          <span className="text-red-700 dark:text-red-400 font-bold underline decoration-red-400 underline-offset-2">
                            {prazo.dataLimiteFormatada}
                          </span>
                        ) : prazo.isAtencao ? (
                          <span className="text-amber-700 dark:text-amber-400 font-bold underline decoration-amber-400 underline-offset-2">
                            {prazo.dataLimiteFormatada}
                          </span>
                        ) : (
                          <span className="text-slate-800 dark:text-slate-200">
                            {prazo.dataLimiteFormatada}
                          </span>
                        )}
                      </td>

                      {/* Situação do Prazo / Contagem Regressiva */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {prazo ? (
                          <PrazoBadge statusPrazo={prazo.statusPrazo} diasRestantes={prazo.diasRestantes} />
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-slate-400">Sem data de documentação</span>
                        )}
                      </td>

                      {/* Quantidade de Herdeiros */}
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                        {formatarNumeroInteiro(proc.quantidadeHerdeiros)}
                      </td>

                      {/* Valor Total */}
                      <td className="px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100 text-right tabular-nums whitespace-nowrap">
                        {formatarMoeda(proc.valorTotal)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé explicativo da regra homologada */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" aria-hidden="true" />
              <span>Vermelho: Vencido (&lt; 0 dias)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" aria-hidden="true" />
              <span>Âmbar: Prazo Crítico (&le; 10 dias)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" aria-hidden="true" />
              <span>Neutro: Regular / Concluído</span>
            </span>
          </div>
          <div className="text-slate-400 dark:text-slate-500">
            Base de referência do painel: {formatarData(dataReferencia)}
          </div>
        </div>
      </div>
    </div>
  );
}
