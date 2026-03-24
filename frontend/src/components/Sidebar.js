import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, CalendarDays, PartyPopper, Clock, Shield, Building2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/employees', icon: Users, label: 'Anagrafica Dipendenti' },
  { to: '/services', icon: Building2, label: 'Anagrafica Servizio' },
  { to: '/shifts', icon: Clock, label: 'Turni' },
  { to: '/holidays', icon: PartyPopper, label: 'Festività' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendario' },
];

export const Sidebar = () => {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border flex flex-col z-40" data-testid="sidebar">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight font-[Outfit]" data-testid="app-title">TurniGuard</h1>
            <p className="text-xs text-muted-foreground">Gestione Turni</p>
          </div>
        </div>
      </div>

      <Separator />

      <nav className="flex-1 p-4 space-y-1" data-testid="nav-menu">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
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
