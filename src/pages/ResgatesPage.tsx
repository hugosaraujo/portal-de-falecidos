import React, { useEffect, useState, useMemo } from 'react';
import { useFiltros } from '../contexts/FilterContext';
import { getDiagnostico, getResgates } from '../services/dataService';
import { ProcessoResgate, StatusProcesso } from '../types/domain';
import { calcularPrazo60Dias } from '../utils/calculations';
import { formatarMoeda, formatarData, formatarNumeroInteiro, INDISPONIVEL } from '../utils/formatters';
import { FilterBar } from '../components/common/FilterBar';
import { ProcessoBadge, PrazoBadge } from '../components/common/StatusBadge';
import { AvisoErro, AvisoLimitacoes } from '../components/common/EstadoDados';
import { KpiCard } from '../components/common/KpiCard';
import { Search, ArrowUpDown, Clock, Wallet, CheckCircle2, XCircle } from 'lucide-react';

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
    <div className="space-y-5">
      {/* Filtros Contextuais: Na tela de Resgates, Período e Status são exibidos */}
      <FilterBar showCompetencia={true} showStatus={true} showTipo={false} />
      <AvisoErro mensagem={erro} />
      <AvisoLimitacoes modulo="resgates" />

      {/* Indicadores de status */}
      <div className="grid grid-cols-1 gap-3 min-[26rem]:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          titulo="Em Análise"
          valor={isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.emAnalise)}
          icone={<Clock className="size-5" />}
        />
        <KpiCard
          titulo="A Pagar"
          valor={isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.aPagar)}
          icone={<Wallet className="size-5" />}
        />
        <KpiCard
          titulo="Pago"
          valor={isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.pago)}
          icone={<CheckCircle2 className="size-5" />}
          destaque="positivo"
        />
        <KpiCard
          titulo="Indeferido"
          valor={isLoading ? '...' : formatarNumeroInteiro(erro ? null : totaisStatus.indeferido)}
          icone={<XCircle className="size-5" />}
        />
      </div>

      {/* Tabela de Prazos Detalhada */}
      <div className="panel overflow-hidden">
        {/* Barra de Ações da Tabela */}
        <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-subtle">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-ink">
              Acompanhamento de Prazos (Regra: Doc. Completa + 60 dias corridos)
            </h2>
            <span className="text-xs bg-subtle text-ink px-2 py-0.5 rounded-full tabular-nums">
              {processosFiltrados.length} processos
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Campo de Busca Rápida por ID */}
            <div className="relative max-w-full">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar processo..."
                aria-label="Buscar processo"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="text-xs pl-8 pr-3 py-1.5 form-control rounded-lg text-ink placeholder-muted"
              />
            </div>

            {/* Ordenação por Urgência de Prazo */}
            <button
              type="button"
              onClick={() => setOrdenarPorPrazo((prev) => !prev)}
              aria-pressed={ordenarPorPrazo}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                ordenarPorPrazo
                  ? 'button-primary'
                  : 'button-secondary'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Priorizar Urgência</span>
            </button>
          </div>
        </div>

        {/* Tabela de Dados com Destaque de Prazos (Coluna Cobertura removida conforme solicitação) */}
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Processos de Resgates a Herdeiros">
          <table className="w-full text-left text-sm border-collapse" aria-label="Processos de Resgates a Herdeiros">
            <caption className="sr-only">
              Tabela de processos de resgate a herdeiros com status operacional e prazos limites de 60 dias corridos.
            </caption>
            <thead>
              <tr className="border-b border-line bg-table-heading text-xs font-semibold text-muted">
                <th scope="col" className="px-4 py-3">Identificador</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Doc. Completa</th>
                <th scope="col" className="px-4 py-3">Data Limite (+60d)</th>
                <th scope="col" className="px-4 py-3">Situação do Prazo</th>
                <th scope="col" className="px-4 py-3 text-right">Herdeiros</th>
                <th scope="col" className="px-4 py-3 text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {processosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-muted">
                    {isLoading ? 'Carregando dados…' : 'Nenhum processo encontrado com os filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                processosFiltrados.map((proc) => {
                  const { prazo } = proc;

                  // Destaque visual estrito de linha
                  let linhaClasse = 'hover:bg-hover transition-colors';
                  if (prazo?.isVencido) {
                    linhaClasse = 'bg-danger-soft hover:bg-danger-soft transition-colors';
                  } else if (prazo?.isAtencao) {
                    linhaClasse = 'bg-warning-soft hover:bg-warning-soft transition-colors';
                  }

                  return (
                    <tr key={proc.id} className={linhaClasse}>
                      {/* Identificador Sintético */}
                      <td className="px-4 py-3 text-xs font-bold text-ink whitespace-nowrap">
                        {proc.numeroProcesso}
                      </td>

                      {/* Status do Processo */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <ProcessoBadge status={proc.status} />
                      </td>

                      {/* Data Documentação Completa (Marco Inicial) */}
                      <td className="px-4 py-3 text-xs text-ink tabular-nums whitespace-nowrap">
                        {formatarData(proc.dataDocumentacaoCompleta)}
                      </td>

                      {/* Data Limite (+60 dias corridos) com Destaque Cromático Estrito */}
                      <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap font-medium">
                        {!prazo ? (
                          <span className="text-muted">{INDISPONIVEL}</span>
                        ) : prazo.isVencido ? (
                          <span className="text-danger font-bold underline decoration-danger underline-offset-2">
                            {prazo.dataLimiteFormatada}
                          </span>
                        ) : prazo.isAtencao ? (
                          <span className="text-warning font-bold underline decoration-warning underline-offset-2">
                            {prazo.dataLimiteFormatada}
                          </span>
                        ) : (
                          <span className="text-ink">
                            {prazo.dataLimiteFormatada}
                          </span>
                        )}
                      </td>

                      {/* Situação do Prazo / Contagem Regressiva */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {prazo ? (
                          <PrazoBadge statusPrazo={prazo.statusPrazo} diasRestantes={prazo.diasRestantes} />
                        ) : (
                          <span className="text-xs text-muted">Sem data de documentação</span>
                        )}
                      </td>

                      {/* Quantidade de Herdeiros */}
                      <td className="px-4 py-3 text-xs text-ink text-right tabular-nums whitespace-nowrap">
                        {formatarNumeroInteiro(proc.quantidadeHerdeiros)}
                      </td>

                      {/* Valor Total */}
                      <td className="px-4 py-3 text-xs font-semibold text-ink text-right tabular-nums whitespace-nowrap">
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
        <div className="p-3 border-t border-line bg-subtle text-[11px] text-muted flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-danger" aria-hidden="true" />
              <span>Vermelho: Vencido (&lt; 0 dias)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
              <span>Âmbar: Prazo Crítico (&le; 10 dias)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-chart-neutral" aria-hidden="true" />
              <span>Neutro: Regular / Concluído</span>
            </span>
          </div>
          <div className="text-muted">
            Base de referência do painel: {formatarData(dataReferencia)}
          </div>
        </div>
      </div>
    </div>
  );
}
