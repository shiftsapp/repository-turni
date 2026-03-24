import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, UserCheck, Clock, PartyPopper } from 'lucide-react';

const SHIFT_COLORS = {
  mattina: 'shift-mattina',
  centrale: 'shift-centrale',
  pomeriggio: 'shift-pomeriggio'
};

const SHIFT_LABELS = {
  mattina: 'Mattina',
  centrale: 'Centrale',
  pomeriggio: 'Pomeriggio'
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Panoramica della gestione turni</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="metric-card-blue opacity-0 animate-fade-in-up" style={{ animationFillMode: 'forwards' }} data-testid="metric-total-employees">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Dipendenti Totali</p>
                <p className="text-3xl font-bold mt-1 font-[Outfit]">{stats?.total_employees || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card-green opacity-0 animate-fade-in-up animate-delay-100" style={{ animationFillMode: 'forwards' }} data-testid="metric-active-employees">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Attivi</p>
                <p className="text-3xl font-bold mt-1 font-[Outfit]">{stats?.active_employees || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card-amber opacity-0 animate-fade-in-up animate-delay-200" style={{ animationFillMode: 'forwards' }} data-testid="metric-today-shifts">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Turni Oggi</p>
                <p className="text-3xl font-bold mt-1 font-[Outfit]">{stats?.today_shifts || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card-pink opacity-0 animate-fade-in-up animate-delay-300" style={{ animationFillMode: 'forwards' }} data-testid="metric-holidays">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Festività</p>
                <p className="text-3xl font-bold mt-1 font-[Outfit]">{stats?.total_holidays || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-pink-500/15 flex items-center justify-center">
                <PartyPopper className="w-6 h-6 text-pink-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Shifts */}
      <Card className="opacity-0 animate-fade-in-up animate-delay-400" style={{ animationFillMode: 'forwards' }} data-testid="today-shifts-card">
        <CardHeader>
          <CardTitle className="text-lg font-[Outfit]">Turni di Oggi — {stats?.today}</CardTitle>
        </CardHeader>
        <CardContent>
          {stats?.today_shift_list?.length > 0 ? (
            <div className="space-y-3">
              {stats.today_shift_list.map((shift) => (
                <div key={shift.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border" data-testid={`today-shift-${shift.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-semibold text-primary">
                      {shift.employee_nome?.charAt(0)}{shift.employee_cognome?.charAt(0)}
                    </div>
                    <span className="font-medium text-sm">{shift.employee_nome} {shift.employee_cognome}</span>
                  </div>
                  <Badge className={`${SHIFT_COLORS[shift.tipo]} border-0 text-xs font-semibold`}>
                    {SHIFT_LABELS[shift.tipo]}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-6">Nessun turno programmato per oggi</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
