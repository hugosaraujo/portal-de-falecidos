import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Sun, Moon, ShieldCheck, PanelLeftClose, PanelLeftOpen, ChevronRight } from 'lucide-react';
import logoCooperforte from '../../assets/logos/Logo_COOPERFORTE_reverso.png';

interface HeaderProps {
  sidebarOpen: boolean;
  toggleSidebarRef: React.Ref<HTMLButtonElement>;
  onToggleSidebar: () => void;
}

export function Header({ sidebarOpen, toggleSidebarRef, onToggleSidebar }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const SidebarIcon = sidebarOpen ? PanelLeftClose : PanelLeftOpen;
  const sidebarLabel = sidebarOpen ? 'Recolher menu lateral' : 'Expandir menu lateral';
  const themeLabel = theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro';
  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  return (
    <header className="institutional-header sticky top-0 z-50">
      <div className="flex h-12 items-center justify-between gap-3 px-4 sm:px-6">
        <img
          src={logoCooperforte}
          alt="Cooperforte"
          width={7646}
          height={1563}
          className="h-7 w-auto min-w-0 object-contain object-left sm:h-8"
        />

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-1.5 text-xs font-semibold sm:flex">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span>Fase 1 · Somente Leitura</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="header-control"
            aria-label={themeLabel}
            title={themeLabel}
          >
            <ThemeIcon className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex h-10 items-center bg-brand-hover px-4 sm:px-6">
        <button
          ref={toggleSidebarRef}
          type="button"
          onClick={onToggleSidebar}
          className="header-control mr-3 size-7 border-transparent hover:border-on-brand/35"
          aria-label={sidebarLabel}
          title={sidebarLabel}
          aria-expanded={sidebarOpen}
          aria-controls="sidebar-principal"
        >
          <SidebarIcon className="size-4" aria-hidden="true" />
        </button>
        <ChevronRight className="mr-1 hidden size-4 shrink-0 sm:block" aria-hidden="true" />
        <span className="text-xs leading-tight font-semibold sm:text-sm">
          Portal de Gerenciamento de Associados Falecidos
        </span>
      </div>
    </header>
  );
}
