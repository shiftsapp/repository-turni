import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Trash2, UserX } from 'lucide-react';

const ABSENCE_COLORS = {
  ferie: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  permesso: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
  malattia: 'bg-red-500/15 text-red-400 border border-red-500/25'
};

const ABSENCE_LABELS = {
  ferie: 'Ferie',
  permesso: 'Permesso',
  malattia: 'Malattia'
};

const DAYS_IT = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MONTHS_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

export default function AbsencesPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [absences, setAbsences] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [services, setServices] = useState([]);
  const [cdcList, setCdcList] = useState([]);
  const [selectedService, setSelectedService] = useState(() => localStorage.getItem('absences_selectedService') || null);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedAbsenceType, setSelectedAbsenceType] = useState('');
  const [dataInizio, setDataInizio] = useState('');
  const [dataFine, setDataFine] = useState('');
  const [saving, setSaving] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [absRes, empRes, holRes, svcRes, cdcRes] = await Promise.all([
        api.get(`/absences/month?year=${year}&month=${month + 1}`),
        api.get('/employees'),
        api.get('/holidays'),
        api.get('/services'),
        api.get('/cdc')
      ]);
      setAbsences(absRes.data);
      setEmployees(empRes.data);
      setHolidays(holRes.data);
      setServices(svcRes.data);
      setCdcList(cdcRes.data);
      if (svcRes.data.length > 0 && !selectedService) {
        const saved = localStorage.getItem('absences_selectedService');
        const match = svcRes.data.find(s => s.servizio === saved);
        setSelectedService(match ? saved : svcRes.data[0].servizio);
      }
    } catch (err) {
      toast.error('Errore nel caricamento dati');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const getDaysInMonth = () => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = (firstDay.getDay() + 6) % 7;
    const daysInMonth = lastDay.getDate();
    const days = [];
    for (let i = 0; i < startDayOfWeek; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  };

  const getDateStr = (day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const isHoliday = (day) => {
    if (!day) return false;
    const dateStr = getDateStr(day);
    const mmdd = dateStr.substring(5);
    return holidays.some(h => h.data === dateStr || (h.ricorrente && h.data.endsWith(mmdd)));
  };

  const getHolidayName = (day) => {
    if (!day) return null;
    const dateStr = getDateStr(day);
    const mmdd = dateStr.substring(5);
    const found = holidays.find(h => h.data === dateStr || (h.ricorrente && h.data.endsWith(mmdd)));
    return found?.nome;
  };

  const getAbsencesForDay = (day) => {
    if (!day) return [];
    const dateStr = getDateStr(day);
    return filteredAbsences.filter(a => dateStr >= a.data_inizio && dateStr <= a.data_fine);
  };

  const isToday = (day) => {
    if (!day) return false;
    const today = new Date();
    return day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  };

  const openAbsenceDialog = (day) => {
    const dateStr = getDateStr(day);
    setSelectedDate(dateStr);
    setSelectedEmployee('');
    setSelectedAbsenceType('');
    setDataInizio(dateStr);
    setDataFine(dateStr);
    setDialogOpen(true);
  };

  const handleCreateAbsence = async () => {
    if (!selectedEmployee || !selectedAbsenceType || !dataInizio || !dataFine) {
      toast.error('Compila tutti i campi');
      return;
    }
    setSaving(true);
    try {
      await api.post('/absences', {
        employee_id: selectedEmployee,
        tipo: selectedAbsenceType,
        data_inizio: dataInizio,
        data_fine: dataFine
      });
      toast.success('Assenza registrata');
      setDialogOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Errore nella registrazione");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAbsence = async (absenceId) => {
    try {
      await api.delete(`/absences/${absenceId}`);
      toast.success('Assenza eliminata');
      fetchData();
    } catch (err) {
      toast.error("Errore nell'eliminazione");
    }
  };

  const activeEmployees = employees.filter(e => !selectedService || e.servizio === selectedService);
  const filteredAbsences = selectedService
    ? absences.filter(a => {
        const emp = employees.find(e => e.id === a.employee_id);
        return emp && emp.servizio === selectedService;
      })
    : absences;
  const days = getDaysInMonth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="absences-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="absences-title">Gestione Assenze</h1>
          <p className="text-muted-foreground mt-1">Registra ferie, permessi e malattie</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/25 text-xs">Ferie</Badge>
          <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/25 text-xs">Permesso</Badge>
          <Badge className="bg-red-500/15 text-red-400 border-red-500/25 text-xs">Malattia</Badge>
        </div>
      </div>

      {/* Service Tabs */}
      {services.length > 0 && (
        <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-1" data-testid="absence-service-tabs">
          {services.map(svc => {
            const cdcDesc = cdcList.find(c => c.codice === svc.cdc)?.descrizione;
            return (
              <button
                key={svc.id}
                onClick={() => { setSelectedService(svc.servizio); localStorage.setItem('absences_selectedService', svc.servizio); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedService === svc.servizio
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
                data-testid={`absence-service-tab-${svc.id}`}
              >
                <div className="flex flex-col items-center leading-tight">
                  {cdcDesc && <span className="text-[11px] opacity-70">{cdcDesc}</span>}
                  <span>{svc.servizio}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Card data-testid="absences-calendar-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon" onClick={prevMonth} data-testid="abs-prev-month-btn">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-xl font-[Outfit] min-w-[200px] text-center" data-testid="abs-current-month-label">
                {MONTHS_IT[month]} {year}
              </CardTitle>
              <Button variant="outline" size="icon" onClick={nextMonth} data-testid="abs-next-month-btn">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={goToday} data-testid="abs-today-btn">Oggi</Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {DAYS_IT.map((d, i) => (
              <div key={d} className={`text-center text-xs font-medium py-2 uppercase tracking-wider ${i === 6 ? 'text-red-400' : 'text-muted-foreground'}`}>{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => {
              const dayAbsences = getAbsencesForDay(day);
              const holiday = isHoliday(day);
              const holidayName = getHolidayName(day);
              const today = isToday(day);
              const isSunday = idx % 7 === 6;

              return (
                <div
                  key={idx}
                  className={`min-h-[100px] rounded-md border p-1.5 ${
                    day ? 'bg-card border-border hover:border-primary/40 cursor-pointer transition-colors' : 'border-transparent'
                  } ${holiday ? 'calendar-holiday border-red-500/20' : ''} ${today ? 'ring-1 ring-primary/50' : ''}`}
                  onClick={() => day && openAbsenceDialog(day)}
                  data-testid={day ? `abs-calendar-day-${day}` : undefined}
                >
                  {day && (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-medium ${today ? 'text-primary' : (holiday || isSunday) ? 'text-red-400' : 'text-foreground'}`}>{day}</span>
                        {holiday && <span className="text-[9px] text-red-400 truncate max-w-[60px]">{holidayName}</span>}
                      </div>
                      <div className="space-y-0.5">
                        {dayAbsences.map(a => (
                          <div
                            key={a.id}
                            className={`${ABSENCE_COLORS[a.tipo]} text-[10px] px-1 py-0.5 rounded flex items-center justify-between group`}
                            data-testid={`absence-badge-${a.id}`}
                          >
                            <span className="truncate">{a.employee_cognome}</span>
                            <button
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => { e.stopPropagation(); handleDeleteAbsence(a.id); }}
                              data-testid={`delete-absence-${a.id}`}
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Add Absence Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="add-absence-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit] flex items-center gap-2">
              <UserX className="w-5 h-5" />
              Registra Assenza
            </DialogTitle>
            <DialogDescription>Seleziona il dipendente, la tipologia e il periodo di assenza</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Dipendente</Label>
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger data-testid="absence-employee-select">
                  <SelectValue placeholder="Seleziona dipendente" />
                </SelectTrigger>
                <SelectContent>
                  {activeEmployees.map(emp => (
                    <SelectItem key={emp.id} value={emp.id} data-testid={`absence-employee-option-${emp.id}`}>
                      {emp.nome} {emp.cognome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tipologia Assenza</Label>
              <Select value={selectedAbsenceType} onValueChange={setSelectedAbsenceType}>
                <SelectTrigger data-testid="absence-type-select">
                  <SelectValue placeholder="Seleziona tipologia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ferie" data-testid="absence-type-ferie">Ferie</SelectItem>
                  <SelectItem value="permesso" data-testid="absence-type-permesso">Permesso</SelectItem>
                  <SelectItem value="malattia" data-testid="absence-type-malattia">Malattia</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data Inizio</Label>
                <Input
                  type="date"
                  value={dataInizio}
                  onChange={(e) => setDataInizio(e.target.value)}
                  data-testid="absence-data-inizio"
                />
              </div>
              <div className="space-y-2">
                <Label>Data Fine</Label>
                <Input
                  type="date"
                  value={dataFine}
                  onChange={(e) => setDataFine(e.target.value)}
                  data-testid="absence-data-fine"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="absence-cancel-btn">Annulla</Button>
            <Button onClick={handleCreateAbsence} disabled={saving} data-testid="absence-submit-btn">
              {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : 'Registra Assenza'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
