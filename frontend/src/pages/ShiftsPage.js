import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Plus, Trash2, Clock, Pencil } from 'lucide-react';

const DYNAMIC_COLORS = [
  { bg: 'rgba(251, 191, 36, 0.15)', text: '#fbbf24', border: 'rgba(251, 191, 36, 0.25)' },
  { bg: 'rgba(59, 130, 246, 0.15)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.25)' },
  { bg: 'rgba(244, 114, 182, 0.15)', text: '#f472b6', border: 'rgba(244, 114, 182, 0.25)' },
  { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: 'rgba(16, 185, 129, 0.25)' },
  { bg: 'rgba(168, 85, 247, 0.15)', text: '#a855f7', border: 'rgba(168, 85, 247, 0.25)' },
  { bg: 'rgba(6, 182, 212, 0.15)', text: '#06b6d4', border: 'rgba(6, 182, 212, 0.25)' },
  { bg: 'rgba(249, 115, 22, 0.15)', text: '#f97316', border: 'rgba(249, 115, 22, 0.25)' },
  { bg: 'rgba(244, 63, 94, 0.15)', text: '#f43f5e', border: 'rgba(244, 63, 94, 0.25)' },
];

const DAYS_IT = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MONTHS_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

export default function ShiftsPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [services, setServices] = useState([]);
  const [cdcList, setCdcList] = useState([]);
  const [selectedService, setSelectedService] = useState(() => localStorage.getItem('shifts_selectedService') || null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedShiftType, setSelectedShiftType] = useState('');
  const [shiftDataInizio, setShiftDataInizio] = useState('');
  const [shiftDataFine, setShiftDataFine] = useState('');
  const [shiftTypes, setShiftTypes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [permessoTipo, setPermessoTipo] = useState('');
  const [permessoDurata, setPermessoDurata] = useState('');
  const [permessoUnita, setPermessoUnita] = useState('ore');
  const [oreExtra, setOreExtra] = useState('');
  const [oreExtraUnita, setOreExtraUnita] = useState('ore');
  const todayRef = useRef(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [shiftsRes, empRes, holRes, svcRes, stRes, cdcRes] = await Promise.all([
        api.get(`/shifts/month?year=${year}&month=${month + 1}`),
        api.get('/employees'),
        api.get('/holidays'),
        api.get('/services'),
        api.get('/shift-types'),
        api.get('/cdc')
      ]);
      setShifts(shiftsRes.data);
      setEmployees(empRes.data);
      setHolidays(holRes.data);
      setServices(svcRes.data);
      setShiftTypes(stRes.data);
      setCdcList(cdcRes.data);
      if (svcRes.data.length > 0 && !selectedService) {
        const saved = localStorage.getItem('shifts_selectedService');
        const match = svcRes.data.find(s => s.servizio === saved);
        setSelectedService(match ? saved : svcRes.data[0].servizio);
      }
    } catch (err) {
      toast.error('Errore nel caricamento dati');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const refreshShifts = useCallback(async () => {
    try {
      const res = await api.get(`/shifts/month?year=${year}&month=${month + 1}`);
      setShifts(res.data);
    } catch (err) {
      console.error('Errore aggiornamento turni');
    }
  }, [year, month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!loading && todayRef.current) {
      setTimeout(() => {
        todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 200);
    }
  }, [loading]);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const getTodayWeekRow = (daysArray) => {
    const now = new Date();
    if (month !== now.getMonth() || year !== now.getFullYear()) return -1;
    const todayIdx = daysArray.findIndex(d => d === now.getDate());
    return todayIdx >= 0 ? Math.floor(todayIdx / 7) : -1;
  };

  const getDaysInMonth = () => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = (firstDay.getDay() + 6) % 7; // Monday=0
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

  const getShiftsForDay = (day) => {
    if (!day) return [];
    const dateStr = getDateStr(day);
    return filteredShifts.filter(s => s.data === dateStr);
  };

  const isToday = (day) => {
    if (!day) return false;
    const today = new Date();
    return day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  };

  const openShiftDialog = (day) => {
    const dateStr = getDateStr(day);
    setSelectedDate(dateStr);
    setSelectedEmployee('');
    setSelectedShiftType('');
    setShiftDataInizio(dateStr);
    setShiftDataFine(dateStr);
    setEditingShift(null);
    setPermessoTipo('');
    setPermessoDurata('');
    setPermessoUnita('ore');
    setOreExtra('');
    setOreExtraUnita('ore');
    setDialogOpen(true);
  };

  const openEditShiftDialog = (shift) => {
    const today = new Date().toISOString().split('T')[0];
    if (shift.data < today) return;
    setEditingShift(shift);
    setSelectedEmployee(shift.employee_id);
    setSelectedShiftType(shift.tipo);
    setShiftDataInizio(shift.data);
    setShiftDataFine(shift.data);
    setSelectedDate(shift.data);
    setPermessoTipo(shift.permesso_tipo || '');
    if (shift.permesso_durata_minuti) {
      if (shift.permesso_durata_minuti >= 60 && shift.permesso_durata_minuti % 60 === 0) {
        setPermessoDurata(String(shift.permesso_durata_minuti / 60));
        setPermessoUnita('ore');
      } else {
        setPermessoDurata(String(shift.permesso_durata_minuti));
        setPermessoUnita('minuti');
      }
    } else {
      setPermessoDurata('');
      setPermessoUnita('ore');
    }
    if (shift.ore_extra_minuti) {
      if (shift.ore_extra_minuti >= 60 && shift.ore_extra_minuti % 60 === 0) {
        setOreExtra(String(shift.ore_extra_minuti / 60));
        setOreExtraUnita('ore');
      } else {
        setOreExtra(String(shift.ore_extra_minuti));
        setOreExtraUnita('minuti');
      }
    } else {
      setOreExtra('');
      setOreExtraUnita('ore');
    }
    setDialogOpen(true);
  };

  const handleCreateShift = async () => {
    if (!selectedEmployee || !selectedShiftType) {
      toast.error('Seleziona dipendente e tipo turno');
      return;
    }
    setSaving(true);
    try {
      if (editingShift) {
        const durataMinuti = permessoDurata
          ? (permessoUnita === 'ore' ? parseFloat(permessoDurata) * 60 : parseInt(permessoDurata))
          : null;
        const extraMinuti = oreExtra
          ? (oreExtraUnita === 'ore' ? parseFloat(oreExtra) * 60 : parseInt(oreExtra))
          : null;
        await api.put(`/shifts/${editingShift.id}`, {
          employee_id: selectedEmployee,
          tipo: selectedShiftType,
          data_inizio: shiftDataInizio,
          data_fine: shiftDataFine,
          permesso_tipo: permessoTipo || null,
          permesso_durata_minuti: permessoTipo && permessoTipo !== 'nessuno' ? Math.round(durataMinuti) : null,
          ore_extra_minuti: extraMinuti ? Math.round(extraMinuti) : null
        });
        toast.success('Turno aggiornato');
      } else {
        const payload = {
          employee_id: selectedEmployee,
          tipo: selectedShiftType
        };
        if (shiftDataInizio && shiftDataFine && shiftDataInizio !== shiftDataFine) {
          payload.data_inizio = shiftDataInizio;
          payload.data_fine = shiftDataFine;
        } else {
          payload.data = shiftDataInizio || selectedDate;
        }
        await api.post('/shifts', payload);
        toast.success('Turno assegnato');
      }
      setDialogOpen(false);
      refreshShifts();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nell\'assegnazione');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShift = async (shiftId) => {
    try {
      await api.delete(`/shifts/${shiftId}`);
      toast.success('Turno eliminato');
      refreshShifts();
    } catch (err) {
      toast.error('Errore nell\'eliminazione');
    }
  };

  const activeEmployees = employees.filter(e => e.attivo && (!selectedService || e.servizio === selectedService));
  const filteredShifts = selectedService
    ? shifts.filter(s => {
        const emp = employees.find(e => e.id === s.employee_id);
        return emp && emp.servizio === selectedService;
      })
    : shifts;
  const days = getDaysInMonth();
  const todayWeekRow = getTodayWeekRow(days);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="shifts-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="shifts-title">Gestione Turni</h1>
          <p className="text-muted-foreground mt-1">Assegna e gestisci i turni del personale</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {shiftTypes.map((st, idx) => {
            const color = DYNAMIC_COLORS[idx % DYNAMIC_COLORS.length];
            return (
              <Badge key={st.id} style={{ backgroundColor: color.bg, color: color.text, border: `1px solid ${color.border}` }} className="text-xs">
                {st.nome} {st.ora_inizio}-{st.ora_fine}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* Service Tabs */}
      {services.length > 0 && (
        <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-1" data-testid="service-tabs">
          {services.map(svc => {
            const cdcDesc = cdcList.find(c => c.codice === svc.cdc)?.descrizione;
            return (
              <button
                key={svc.id}
                onClick={() => { setSelectedService(svc.servizio); localStorage.setItem('shifts_selectedService', svc.servizio); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedService === svc.servizio
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
                data-testid={`service-tab-${svc.id}`}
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

      <Card data-testid="shifts-calendar-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon" onClick={prevMonth} data-testid="prev-month-btn">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-xl font-[Outfit] min-w-[200px] text-center" data-testid="current-month-label">
                {MONTHS_IT[month]} {year}
              </CardTitle>
              <Button variant="outline" size="icon" onClick={nextMonth} data-testid="next-month-btn">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={goToday} data-testid="today-btn">Oggi</Button>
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
              const dayShifts = getShiftsForDay(day);
              const holiday = isHoliday(day);
              const holidayName = getHolidayName(day);
              const today = isToday(day);
              const isSunday = idx % 7 === 6;
              const isCurrentWeek = Math.floor(idx / 7) === todayWeekRow;
              const isPastWeek = todayWeekRow >= 0 && Math.floor(idx / 7) < todayWeekRow;

              return (
                <div
                  key={idx}
                  ref={today ? todayRef : undefined}
                  className={`min-h-[100px] rounded-md border p-1.5 transition-colors ${
                    day ? 'border-border hover:border-primary/40 cursor-pointer' : 'border-transparent'
                  } ${day && !isCurrentWeek && !today ? (isPastWeek ? 'bg-card/50 opacity-50' : 'bg-card') : ''} ${holiday ? 'calendar-holiday border-red-500/20' : ''} ${today ? 'ring-2 ring-primary bg-primary/10' : ''} ${isCurrentWeek && day && !today ? 'bg-primary/[0.06] border-primary/30' : ''}`}
                  style={isCurrentWeek && day && idx % 7 === 0 ? { borderLeft: '3px solid hsl(var(--primary))' } : undefined}
                  onClick={() => day && openShiftDialog(day)}
                  data-testid={day ? `calendar-day-${day}` : undefined}
                >
                  {day && (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-medium ${today ? 'text-primary' : (holiday || isSunday) ? 'text-red-400' : 'text-foreground'}`}>{day}</span>
                        {holiday && <span className="text-[9px] text-red-400 truncate max-w-[60px]">{holidayName}</span>}
                      </div>
                      <div className="space-y-0.5">
                        {[...dayShifts].sort((a, b) => {
                          const stA = shiftTypes.find(t => t.nome === a.tipo);
                          const stB = shiftTypes.find(t => t.nome === b.tipo);
                          return (stA?.ora_inizio || '99:99').localeCompare(stB?.ora_inizio || '99:99');
                        }).map(s => {
                          const stIdx = shiftTypes.findIndex(t => t.nome === s.tipo);
                          const st = stIdx >= 0 ? shiftTypes[stIdx] : null;
                          const color = DYNAMIC_COLORS[stIdx >= 0 ? stIdx % DYNAMIC_COLORS.length : 0];
                          const todayStr = new Date().toISOString().split('T')[0];
                          const isFuture = s.data >= todayStr;
                          return (
                            <div
                              key={s.id}
                              style={{ backgroundColor: color.bg, color: color.text, border: `1px solid ${color.border}` }}
                              className={`text-[10px] px-1 py-0.5 rounded flex items-center justify-between group ${isFuture ? 'cursor-pointer hover:brightness-125' : ''}`}
                              onClick={(e) => { if (isFuture) { e.stopPropagation(); openEditShiftDialog(s); } }}
                              data-testid={`shift-badge-${s.id}`}
                            >
                              <div className="flex flex-col leading-tight min-w-0">
                                <span className="font-medium truncate">{s.employee_cognome}</span>
                                {st && <span className="opacity-70">{st.ora_inizio}-{st.ora_fine}</span>}
                                {s.permesso_tipo && s.permesso_tipo !== 'nessuno' && (
                                  <span className="text-amber-400 opacity-90 truncate">P {s.permesso_durata_minuti >= 60 ? `${Math.round(s.permesso_durata_minuti / 60)}h` : `${s.permesso_durata_minuti}m`}</span>
                                )}
                                {s.ore_extra_minuti > 0 && (
                                  <span className="text-emerald-400 opacity-90 truncate">E {s.ore_extra_minuti >= 60 ? `${Math.round(s.ore_extra_minuti / 60)}h` : `${s.ore_extra_minuti}m`}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0 ml-0.5">
                                {isFuture && (
                                  <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => { e.stopPropagation(); openEditShiftDialog(s); }}
                                  />
                                )}
                                <button
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => { e.stopPropagation(); handleDeleteShift(s.id); }}
                                  data-testid={`delete-shift-${s.id}`}
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Add Shift Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="add-shift-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit] flex items-center gap-2">
              <Clock className="w-5 h-5" />
              {editingShift ? 'Modifica Turno' : 'Assegna Turno'}
            </DialogTitle>
            <DialogDescription>{editingShift ? 'Modifica il dipendente o il tipo di turno' : 'Seleziona il dipendente, il tipo di turno e il periodo'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Dipendente</Label>
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger data-testid="shift-employee-select">
                  <SelectValue placeholder="Seleziona dipendente" />
                </SelectTrigger>
                <SelectContent>
                  {activeEmployees.map(emp => (
                    <SelectItem key={emp.id} value={emp.id} data-testid={`shift-employee-option-${emp.id}`}>
                      {emp.nome} {emp.cognome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tipo Turno</Label>
              <Select value={selectedShiftType} onValueChange={setSelectedShiftType}>
                <SelectTrigger data-testid="shift-type-select">
                  <SelectValue placeholder="Seleziona tipo turno" />
                </SelectTrigger>
                <SelectContent>
                  {shiftTypes.map(st => (
                    <SelectItem key={st.id} value={st.nome} data-testid={`shift-type-${st.id}`}>
                      {st.nome} ({st.ora_inizio} - {st.ora_fine})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!editingShift && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Data Inizio</Label>
                    <Input type="date" value={shiftDataInizio} onChange={(e) => setShiftDataInizio(e.target.value)} data-testid="shift-data-inizio" />
                  </div>
                  <div className="space-y-2">
                    <Label>Data Fine</Label>
                    <Input type="date" value={shiftDataFine} onChange={(e) => setShiftDataFine(e.target.value)} data-testid="shift-data-fine" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Se le date non vengono modificate, il turno viene assegnato per il giorno selezionato.</p>
              </>
            )}
            {editingShift && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Data Inizio</Label>
                  <Input type="date" value={shiftDataInizio} onChange={(e) => setShiftDataInizio(e.target.value)} data-testid="shift-data-inizio" />
                </div>
                <div className="space-y-2">
                  <Label>Data Fine</Label>
                  <Input type="date" value={shiftDataFine} onChange={(e) => setShiftDataFine(e.target.value)} data-testid="shift-data-fine" />
                </div>
              </div>
            )}
            {editingShift && (
              <>
                <div className="space-y-2">
                  <Label>Tipo Permesso</Label>
                  <Select value={permessoTipo} onValueChange={setPermessoTipo}>
                    <SelectTrigger data-testid="shift-permesso-tipo-select">
                      <SelectValue placeholder="Nessun permesso" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nessuno">Nessun permesso</SelectItem>
                      <SelectItem value="permesso_personale">Permesso personale</SelectItem>
                      <SelectItem value="visita_medica">Visita medica</SelectItem>
                      <SelectItem value="permesso_sindacale">Permesso sindacale</SelectItem>
                      <SelectItem value="permesso_studio">Permesso studio</SelectItem>
                      <SelectItem value="allattamento">Allattamento</SelectItem>
                      <SelectItem value="altro">Altro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {permessoTipo && permessoTipo !== 'nessuno' && (
                  <div className="space-y-2">
                    <Label>Durata Permesso</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        step={permessoUnita === 'ore' ? '0.5' : '1'}
                        value={permessoDurata}
                        onChange={(e) => setPermessoDurata(e.target.value)}
                        placeholder="Durata"
                        className="flex-1"
                        data-testid="shift-permesso-durata"
                      />
                      <Select value={permessoUnita} onValueChange={setPermessoUnita}>
                        <SelectTrigger className="w-[120px]" data-testid="shift-permesso-unita">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ore">Ore</SelectItem>
                          <SelectItem value="minuti">Minuti</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Ore Extra</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      step={oreExtraUnita === 'ore' ? '0.5' : '1'}
                      value={oreExtra}
                      onChange={(e) => setOreExtra(e.target.value)}
                      placeholder="0"
                      className="flex-1"
                      data-testid="shift-ore-extra"
                    />
                    <Select value={oreExtraUnita} onValueChange={setOreExtraUnita}>
                      <SelectTrigger className="w-[120px]" data-testid="shift-ore-extra-unita">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ore">Ore</SelectItem>
                        <SelectItem value="minuti">Minuti</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="shift-cancel-btn">Annulla</Button>
            <Button onClick={handleCreateShift} disabled={saving} data-testid="shift-submit-btn">
              {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingShift ? 'Aggiorna Turno' : 'Assegna Turno'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
