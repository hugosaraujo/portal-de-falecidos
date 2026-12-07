/**
 * Contexto de Filtros Contextuais — GECOR/COADM Cooperforte
 * Gerencia o estado de filtros aplicados dinamicamente em cada tela.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { FiltrosGlobais } from '../types/domain';
import { getCompetenciasDisponiveis } from '../services/dataService';

interface FilterContextType {
  filtros: FiltrosGlobais;
  setCompetencia: (competencia: string) => void;
  setStatus: (status: string) => void;
  setTipo: (tipo: string) => void;
  resetFiltros: () => void;
  competenciasDisponiveis: { valor: string; rotulo: string }[];
  isLoadingCompetencias: boolean;
}

const FILTROS_INICIAIS: FiltrosGlobais = {
  competencia: 'todas',
  status: 'todos',
  tipo: 'todos',
};

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filtros, setFiltros] = useState<FiltrosGlobais>(FILTROS_INICIAIS);
  const [competenciasDisponiveis, setCompetenciasDisponiveis] = useState<{ valor: string; rotulo: string }[]>([]);
  const [isLoadingCompetencias, setIsLoadingCompetencias] = useState(true);

  useEffect(() => {
    let montado = true;
    getCompetenciasDisponiveis()
      .then((itens) => {
        if (montado) {
          setCompetenciasDisponiveis(itens);
          setIsLoadingCompetencias(false);
        }
      })
      .catch(() => {
        if (montado) {
          setIsLoadingCompetencias(false);
        }
      });

    return () => {
      montado = false;
    };
  }, []);

  const setCompetencia = (competencia: string) => {
    setFiltros((prev) => ({ ...prev, competencia }));
  };

  const setStatus = (status: string) => {
    setFiltros((prev) => ({ ...prev, status }));
  };

  const setTipo = (tipo: string) => {
    setFiltros((prev) => ({ ...prev, tipo }));
  };

  const resetFiltros = () => {
    setFiltros(FILTROS_INICIAIS);
  };

  return (
    <FilterContext.Provider
      value={{
        filtros,
        setCompetencia,
        setStatus,
        setTipo,
        resetFiltros,
        competenciasDisponiveis,
        isLoadingCompetencias,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useFiltros() {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFiltros deve ser utilizado dentro de um FilterProvider');
  }
  return context;
}
