import React, { useRef, useState, useSyncExternalStore } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';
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
    '/consolidacao': 'Consolidação Mensal',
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
      className="min-h-dvh bg-canvas text-ink"
      onKeyDown={(event) => {
        if (mobileDrawerOpen && event.key === 'Escape') {
          event.preventDefault();
          closeMobileSidebar();
        }
      }}
    >
      <Header
        sidebarOpen={sidebarOpen}
        toggleSidebarRef={toggleSidebarRef}
        onToggleSidebar={toggleSidebar}
      />

      <div className="flex">
        <Sidebar isOpen={sidebarOpen} isMobileDrawerOpen={mobileDrawerOpen} onClose={closeMobileSidebar} />
        <main
          className="min-w-0 flex-1 p-4 sm:p-6 xl:px-8"
          inert={mobileDrawerOpen}
          tabIndex={-1}
        >
          <div className="mx-auto max-w-[100rem]">
            <div className="mb-5">
              <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
                {location.pathname === '/' && <LayoutDashboard className="size-6 shrink-0 text-accent-ink" aria-hidden="true" />}
                {tituloAtual}
              </h1>
              {location.pathname === '/' && (
                <p className="mt-1 text-sm text-muted">
                  Acompanhamento consolidado dos processos de associados falecidos.
                </p>
              )}
            </div>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
