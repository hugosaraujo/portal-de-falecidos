import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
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
        className={`fixed inset-x-0 top-16 bottom-0 z-30 bg-slate-900/50 backdrop-blur-xs md:hidden motion-safe:transition-opacity motion-safe:duration-300 ${
          isMobileDrawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`fixed top-16 left-0 z-40 overflow-hidden w-64 md:sticky md:top-0 md:h-dvh md:shrink-0 motion-safe:transition-[width] motion-safe:duration-300 ${
          isOpen ? 'md:w-64' : 'pointer-events-none md:w-0'
        }`}
      >
        <aside
          ref={sidebarRef}
          id="sidebar-principal"
          tabIndex={-1}
          inert={!isOpen}
          aria-label="Navegação Principal do Portal"
          className={`h-[calc(100dvh-4rem)] md:h-dvh w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 motion-safe:transition-transform motion-safe:duration-300 ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Topo institucional */}
          <div className="h-16 shrink-0 flex flex-col justify-center px-5 border-b border-slate-800/80">
            <div className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
              COOPERFORTE
            </div>
            <div className="text-sm font-bold text-white tracking-tight">
              GECOR / COADM
            </div>
          </div>

          {/* Links de navegação */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {/* Seção 1: Painéis Analíticos da Fase 1 */}
            <div>
              <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Painéis Analíticos
              </div>
              <nav className="space-y-1">
                {paineisAtivos.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={isMobileDrawerOpen ? onClose : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        } focus-visible:ring-2 focus-visible:ring-blue-400`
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
            <div className="pt-2 border-t border-slate-800/60">
              <div className="px-3 pb-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Módulos Operacionais</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                  Fase 2
                </span>
              </div>
              <ul className="space-y-1">
                {modulosFuturos.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <li key={idx}>
                      <div
                        className="flex items-center justify-between px-3 py-1.5 text-xs font-normal text-slate-500 rounded-lg cursor-not-allowed select-none"
                        title="Disponível na próxima fase do projeto"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </div>
                        <span className="text-[10px] text-slate-600">(Em breve)</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Rodapé da sidebar */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/40 text-[11px] text-slate-400">
            <div className="font-medium text-slate-300">Gestão de Falecidos</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Rede Interna · Cooperforte</div>
          </div>
        </aside>
      </div>
    </>
  );
}
