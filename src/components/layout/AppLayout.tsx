import React, { useRef, useState, useSyncExternalStore } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const DESKTOP_QUERY = '(min-width: 48rem)';

function subscribeDesktop(onChange: () => void) {
  const media = window.matchMedia?.(DESKTOP_QUERY);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

function getIsDesktop() {
  return window.matchMedia?.(DESKTOP_QUERY).matches ?? true;
}

export function AppLayout() {
  const isDesktop = useSyncExternalStore(subscribeDesktop, getIsDesktop, () => true);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const toggleSidebarRef = useRef<HTMLButtonElement>(null);
  const sidebarOpen = isDesktop ? desktopSidebarOpen : mobileSidebarOpen;
  const mobileDrawerOpen = !isDesktop && mobileSidebarOpen;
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

  function closeMobileSidebar() {
    setMobileSidebarOpen(false);
    toggleSidebarRef.current?.focus();
  }

  function toggleSidebar() {
    if (isDesktop) {
      setDesktopSidebarOpen((open) => !open);
    } else if (mobileSidebarOpen) {
      closeMobileSidebar();
    } else {
      setMobileSidebarOpen(true);
    }
  }

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors"
      onKeyDown={(event) => {
        if (mobileDrawerOpen && event.key === 'Escape') {
          event.preventDefault();
          closeMobileSidebar();
        }
      }}
    >
      {/* Menu Lateral Institucional */}
      <Sidebar isOpen={sidebarOpen} isMobileDrawerOpen={mobileDrawerOpen} onClose={closeMobileSidebar} />

      {/* Área Principal de Conteúdo */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          tituloTela={tituloAtual}
          sidebarOpen={sidebarOpen}
          toggleSidebarRef={toggleSidebarRef}
          onToggleSidebar={toggleSidebar}
        />

        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 w-full mx-auto motion-safe:transition-[max-width] motion-safe:duration-300 ${
            isDesktop && !sidebarOpen ? 'max-w-full' : 'max-w-7xl'
          }`}
          inert={mobileDrawerOpen}
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
