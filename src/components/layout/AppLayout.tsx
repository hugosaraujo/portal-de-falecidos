import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const titulosPorRota: Record<string, string> = {
    '/': 'Visão Geral',
    '/resgates': 'Resgates a Herdeiros',
    '/consolidacao': 'Consolidação Resgate',
    '/auxilio-funeral': 'Auxílio Funeral',
    '/sinistros': 'Sinistros',
    '/valores-apropriados': 'Valores Apropriados',
  };

  const tituloAtual = titulosPorRota[location.pathname] || 'Painel de Acompanhamento';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors">
      {/* Menu Lateral Institucional */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Área Principal de Conteúdo */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          tituloTela={tituloAtual}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
