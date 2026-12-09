/**
 * Barra de Filtros Contextuais — GECOR/COADM Cooperforte
 * Exibe apenas os filtros pertinentes à tela ativa.
 */

import React from 'react';
import { useFiltros } from '../../contexts/FilterContext';
import type { CompetenciaDisponivel } from '../../types/domain';
import { Filter, RotateCcw } from 'lucide-react';

interface FilterBarProps {
  showCompetencia?: boolean;
  showStatus?: boolean;
  showTipo?: boolean;
  competencias?: CompetenciaDisponivel[];
}

export function FilterBar({
  showCompetencia = true,
  showStatus = false,
  showTipo = false,
  competencias,
}: FilterBarProps) {
  const {
    filtros,
    setCompetencia,
    setStatus,
    setTipo,
    resetFiltros,
    competenciasDisponiveis,
    isLoadingCompetencias,
  } = useFiltros();

  const temFiltroAtivo =
    (showCompetencia && filtros.competencia !== 'todas') ||
    (showStatus && filtros.status !== 'todos') ||
    (showTipo && filtros.tipo !== 'todos');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 mb-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mr-1">
          <Filter className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          <span>Filtros:</span>
        </div>

        {/* Filtro de Competência / Período */}
        {showCompetencia && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="filtro-competencia" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Período:
            </label>
            <select
              id="filtro-competencia"
              value={filtros.competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              disabled={competencias === undefined && isLoadingCompetencias}
              className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden"
            >
              <option value="todas">Todos os períodos</option>
              {(competencias ?? competenciasDisponiveis).map((item) => (
                <option key={item.valor} value={item.valor}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Filtro de Status (Somente tela de Resgates a Herdeiros) */}
        {showStatus && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="filtro-status" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Status:
            </label>
            <select
              id="filtro-status"
              value={filtros.status}
              onChange={(e) => setStatus(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden"
            >
              <option value="todos">Todos os status</option>
              <option value="em_analise">Em análise</option>
              <option value="a_pagar">A pagar</option>
              <option value="pago">Pago</option>
              <option value="indeferido">Indeferido</option>
            </select>
          </div>
        )}

        {/* Filtro de Tipo / Cobertura (Somente tela de Sinistros) */}
        {showTipo && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="filtro-tipo" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Cobertura:
            </label>
            <select
              id="filtro-tipo"
              value={filtros.tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden"
            >
              <option value="todos">Todas as coberturas</option>
              <option value="Prestamista">Prestamista</option>
              <option value="FQM">FQM</option>
              <option value="Sem cobertura">Sem cobertura</option>
            </select>
          </div>
        )}
      </div>

      {temFiltroAtivo && (
        <button
          type="button"
          onClick={resetFiltros}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1.5 py-1"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Limpar filtros</span>
        </button>
      )}
    </div>
  );
}
