import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import logoCooperforte from '../../assets/logos/Logo_COOPERFORTE.png';
import logoCooperforteNegativo from '../../assets/logos/Logo_COOPERFORTE_negativo.png';
import simboloCooperforte from '../../assets/logos/simbolo1000X1000 1.png';
import { useTheme } from '../../contexts/ThemeContext';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  HeartHandshake,
  ShieldAlert,
  Coins,
  PlusCircle,
  FileEdit,
  Mail,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  isMobileDrawerOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, isMobileDrawerOpen, onClose }: SidebarProps) {
  const { theme } = useTheme();
  const sidebarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (isMobileDrawerOpen) sidebarRef.current?.focus({ preventScroll: true });
  }, [isMobileDrawerOpen]);

  const paineisAtivos = [
    { to: '/', label: 'Visão Geral', icon: LayoutDashboard },
    { to: '/resgates', label: 'Resgates a Herdeiros', icon: Users },
    { to: '/consolidacao', label: 'Consolidação Resgate', icon: CalendarCheck },
    { to: '/auxilio-funeral', label: 'Auxílio Funeral', icon: HeartHandshake },
    { to: '/sinistros', label: 'Sinistros', icon: ShieldAlert },
    { to: '/valores-apropriados', label: 'Valores Apropriados', icon: Coins },
  ];

  const modulosFuturos = [
    { label: 'Novo Cadastro', icon: PlusCircle },
    { label: 'Edição de Processo', icon: FileEdit },
    { label: 'Notificações', icon: Mail },
    { label: 'Remessa CNAB', icon: FileSpreadsheet },
    { label: 'Autenticação', icon: Lock },
  ];

  return (
    <>
      <div
        className={`fixed inset-x-0 top-(--header-height) bottom-0 z-30 bg-on-brand/50 md:hidden motion-safe:transition-opacity motion-safe:duration-300 ${
          isMobileDrawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`fixed top-(--header-height) left-0 z-40 w-(--sidebar-width) overflow-hidden md:sticky md:h-[calc(100dvh-var(--header-height))] md:shrink-0 motion-safe:transition-[width] motion-safe:duration-300 ${
          isOpen ? 'md:w-(--sidebar-width)' : 'pointer-events-none md:w-14'
        }`}
      >
        {!isOpen && (
          <div className="absolute inset-y-0 left-0 hidden w-14 items-start justify-center border-r border-line bg-sidebar pt-5 md:flex" aria-hidden="true">
            <img src={simboloCooperforte} alt="" width={1000} height={1000} className="size-7 object-contain" />
          </div>
        )}
        <aside
          ref={sidebarRef}
          id="sidebar-principal"
          tabIndex={-1}
          inert={!isOpen}
          aria-label="Navegação Principal do Portal"
          className={`h-[calc(100dvh-var(--header-height))] w-(--sidebar-width) bg-sidebar text-ink flex flex-col border-r border-line motion-safe:transition-transform motion-safe:duration-300 ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Topo institucional */}
          <div className="shrink-0 px-5 pt-5 pb-1">
            <div className="text-xs font-bold tracking-wide uppercase">
              Portal de Falecidos
            </div>
          </div>

          {/* Links de navegação */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
            {/* Seção 1: Painéis Analíticos da Fase 1 */}
            <div>
              <nav aria-label="Painéis analíticos" className="space-y-1">
                {paineisAtivos.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={isMobileDrawerOpen ? onClose : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                          isActive
                            ? 'bg-brand text-on-brand font-semibold'
                            : 'text-ink hover:bg-hover'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Seção 2: Módulos Operacionais Futuros */}
            <div className="pt-4 border-t border-line">
              <div className="px-3 pb-2 text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center justify-between">
                <span>Módulos Operacionais</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-subtle text-muted">
                  Fase 2
                </span>
              </div>
              <ul className="space-y-1">
                {modulosFuturos.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <li key={idx}>
                      <div
                        className="flex items-center justify-between px-3 py-1.5 text-xs font-normal text-muted rounded-lg cursor-not-allowed select-none"
                        title="Disponível na próxima fase do projeto"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </div>
                        <span className="text-[10px] text-muted">(Em breve)</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Rodapé da sidebar */}
          <div className="px-5 py-3 border-t border-line text-xs text-muted">
            <img
              src={theme === 'dark' ? logoCooperforteNegativo : logoCooperforte}
              alt=""
              width={7646}
              height={1563}
              className="mb-2 h-auto w-32"
            />
            <div className="font-medium text-ink">GECOR/COADM</div>
            <div className="text-[10px] text-muted mt-0.5">Rede Interna</div>
          </div>
        </aside>
      </div>
    </>
  );
}
