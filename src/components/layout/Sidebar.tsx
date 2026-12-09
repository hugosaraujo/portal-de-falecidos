import React from 'react';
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
  X,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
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
      {/* Backdrop móvel */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-30 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-slate-900 text-slate-100 flex flex-col z-40 transition-transform duration-200 border-r border-slate-800 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        aria-label="Navegação Principal do Portal"
      >
        {/* Topo institucional */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
              COOPERFORTE
            </div>
            <div className="text-sm font-bold text-white tracking-tight">
              GECOR / COADM
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-lg"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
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
                    onClick={() => {
                      if (window.innerWidth < 768) onClose();
                    }}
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
    </>
  );
}
