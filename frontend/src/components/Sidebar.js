import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, CalendarDays, PartyPopper, Clock, Shield, Building2, FolderOpen, ChevronDown, Hash, UserX, Timer, Palette, FileBarChart } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const anagraficheItems = [
  { to: '/anagrafiche/cdc', icon: Hash, label: 'CDC' },
  { to: '/anagrafiche/servizi', icon: Building2, label: 'Servizio' },
  { to: '/anagrafiche/dipendenti', icon: Users, label: 'Dipendenti' },
  { to: '/anagrafiche/turni', icon: Timer, label: 'Turni' },
  { to: '/holidays', icon: PartyPopper, label: 'Festività' },
];

const mainItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/shifts', icon: Clock, label: 'Turni' },
  { to: '/absences', icon: UserX, label: 'Assenze' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendario' },
  { to: '/report', icon: FileBarChart, label: 'Report' },
  { to: '/theme', icon: Palette, label: 'Tema' },
];

export const Sidebar = () => {
  const location = useLocation();
  const isAnagraficheActive = location.pathname.startsWith('/anagrafiche') || location.pathname === '/holidays';
  const [anagraficheOpen, setAnagraficheOpen] = useState(isAnagraficheActive);

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border flex flex-col z-40" data-testid="sidebar">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight font-[Outfit]" data-testid="app-title">TurniFy</h1>
            <p className="text-xs text-muted-foreground">Gestione Turni</p>
          </div>
        </div>
      </div>

      <Separator />

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto" data-testid="nav-menu">
        {/* Dashboard */}
        <NavLink
          to="/"
          end
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          data-testid="nav-dashboard"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
        </NavLink>

        {/* Anagrafiche group */}
        <div>
          <button
            onClick={() => setAnagraficheOpen(!anagraficheOpen)}
            className={`sidebar-link w-full justify-between ${isAnagraficheActive ? 'text-primary' : ''}`}
            data-testid="nav-anagrafiche-toggle"
          >
            <div className="flex items-center gap-3">
              <FolderOpen className="w-4 h-4" />
              <span>Anagrafiche</span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${anagraficheOpen ? 'rotate-180' : ''}`} />
          </button>
          <div
            className={`overflow-hidden transition-all duration-200 ${anagraficheOpen ? 'max-h-52 opacity-100' : 'max-h-0 opacity-0'}`}
          >
            <div className="ml-4 pl-3 border-l border-border/50 space-y-0.5 mt-1">
              {anagraficheItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `sidebar-link text-[13px] py-2 ${isActive ? 'active' : ''}`}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>

        {/* Other items */}
        {mainItems.slice(1).map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            data-testid={`nav-${item.label.toLowerCase()}`}
          >
            <item.icon className="w-4 h-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
            <Shield className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" data-testid="user-name">Amministratore</p>
            <p className="text-xs text-muted-foreground truncate">Accesso completo</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
