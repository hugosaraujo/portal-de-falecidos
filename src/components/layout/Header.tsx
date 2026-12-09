import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Sun, Moon, ShieldCheck, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

interface HeaderProps {
  tituloTela: string;
  sidebarOpen: boolean;
  toggleSidebarRef: React.Ref<HTMLButtonElement>;
  onToggleSidebar: () => void;
}

export function Header({ tituloTela, sidebarOpen, toggleSidebarRef, onToggleSidebar }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const SidebarIcon = sidebarOpen ? PanelLeftClose : PanelLeftOpen;
  const sidebarLabel = sidebarOpen ? 'Recolher menu lateral' : 'Expandir menu lateral';

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      <div className="flex items-center gap-3">
        <button
          ref={toggleSidebarRef}
          type="button"
          onClick={onToggleSidebar}
          className="shrink-0 p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-600"
          aria-label={sidebarLabel}
          title={sidebarLabel}
          aria-expanded={sidebarOpen}
          aria-controls="sidebar-principal"
        >
          <SidebarIcon className="w-5 h-5" aria-hidden="true" />
        </button>

        <div>
          <nav aria-label="Breadcrumb" className="hidden sm:block">
            <ol className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <li>Cooperforte</li>
              <li aria-hidden="true">/</li>
              <li>GECOR-COADM</li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-slate-800 dark:text-slate-200" aria-current="page">
                {tituloTela}
              </li>
            </ol>
          </nav>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {tituloTela}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Identificação de modo de operação */}
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Fase 1 · Somente Leitura</span>
        </div>

        {/* Alternador de tema claro/escuro */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-600"
          aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
          title={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
