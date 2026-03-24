import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { toast } from 'sonner';
import { CalendarDays } from 'lucide-react';
import { it } from 'date-fns/locale';

const SHIFT_COLORS = {
  mattina: 'shift-mattina',
  centrale: 'shift-centrale',
  pomeriggio: 'shift-pomeriggio'
};

const SHIFT_LABELS = {
  mattina: 'Mattina 07:00 - 15:00',
  centrale: 'Centrale 10:00 - 17:00',
  pomeriggio: 'Pomeriggio 14:00 - 22:00'
};

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [holidays, setHolidays] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [monthShifts, setMonthShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHolidays();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      fetchDayData();
      fetchMonthShifts();
    }
  }, [selectedDate]);

  const fetchHolidays = async () => {
    try {
      const res = await api.get('/holidays');
      setHolidays(res.data);
    } catch (err) {
      console.error('Error fetching holidays');
    }
  };

  const fetchDayData = async () => {
    setLoading(true);
    try {
      const dateStr = formatDateStr(selectedDate);
      const res = await api.get(`/shifts?data=${dateStr}`);
      setShifts(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento turni');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthShifts = async () => {
    try {
      const y = selectedDate.getFullYear();
      const m = selectedDate.getMonth() + 1;
      const res = await api.get(`/shifts/month?year=${y}&month=${m}`);
      setMonthShifts(res.data);
    } catch (err) {
      console.error('Error fetching month shifts');
    }
  };

  const formatDateStr = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const isHolidayDate = (date) => {
    const dateStr = formatDateStr(date);
    const mmdd = dateStr.substring(5);
    return holidays.some(h => h.data === dateStr || (h.ricorrente && h.data.endsWith(mmdd)));
  };

  const getHolidayName = (date) => {
    const dateStr = formatDateStr(date);
    const mmdd = dateStr.substring(5);
    const found = holidays.find(h => h.data === dateStr || (h.ricorrente && h.data.endsWith(mmdd)));
    return found?.nome;
  };

  const holidayDates = holidays.map(h => {
    const parts = h.data.split('-');
    if (h.ricorrente && parts.length === 3) {
      return new Date(selectedDate.getFullYear(), parseInt(parts[1]) - 1, parseInt(parts[2]));
    }
    return new Date(parts[0], parseInt(parts[1]) - 1, parseInt(parts[2]));
  });

  const shiftDates = monthShifts.map(s => {
    const parts = s.data.split('-');
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  });

  const selectedDateStr = formatDateStr(selectedDate);
  const selectedIsHoliday = isHolidayDate(selectedDate);
  const selectedHolidayName = getHolidayName(selectedDate);

  const formatDisplayDate = (date) => {
    return date.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div data-testid="calendar-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="calendar-title">Calendario</h1>
        <p className="text-muted-foreground mt-1">Visualizza festività e turni programmati</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar */}
        <Card className="lg:col-span-2" data-testid="calendar-widget-card">
          <CardContent className="p-6">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              locale={it}
              modifiers={{
                holiday: holidayDates,
                hasShift: shiftDates,
                sunday: { dayOfWeek: [0] }
              }}
              modifiersClassNames={{
                holiday: 'bg-red-500/15 text-red-400 font-semibold',
                hasShift: 'border-2 border-primary/30',
                sunday: 'text-red-400'
              }}
              className="w-full"
              classNames={{
                months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 w-full",
                month: "space-y-4 w-full",
                table: "w-full border-collapse space-y-1",
                head_row: "flex w-full",
                head_cell: "text-muted-foreground rounded-md flex-1 font-normal text-[0.8rem] text-center",
                row: "flex w-full mt-2",
                cell: "relative p-0 text-center text-sm focus-within:relative focus-within:z-20 flex-1 [&:has([aria-selected])]:bg-accent [&:has([aria-selected])]:rounded-md",
                day: "h-10 w-full p-0 font-normal aria-selected:opacity-100 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors",
                day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                day_today: "bg-accent text-accent-foreground font-bold",
              }}
              data-testid="calendar-picker"
            />
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/40" />
                <span className="text-xs text-muted-foreground">Festività</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border-2 border-primary" />
                <span className="text-xs text-muted-foreground">Turni assegnati</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-xs text-muted-foreground">Giorno selezionato</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Day Detail */}
        <div className="space-y-6">
          <Card data-testid="day-detail-card">
            <CardHeader>
              <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                Dettaglio Giorno
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium capitalize mb-4" data-testid="selected-date-label">{formatDisplayDate(selectedDate)}</p>
              
              {selectedIsHoliday && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20" data-testid="holiday-alert">
                  <p className="text-sm font-medium text-red-400">{selectedHolidayName}</p>
                  <p className="text-xs text-red-400/70 mt-1">Giorno festivo</p>
                </div>
              )}

              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : shifts.length > 0 ? (
                <div className="space-y-3" data-testid="day-shifts-list">
                  {shifts.map(s => (
                    <div key={s.id} className="p-3 rounded-lg bg-secondary/50 border border-border" data-testid={`day-shift-${s.id}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{s.employee_nome} {s.employee_cognome}</span>
                        <Badge className={`${SHIFT_COLORS[s.tipo]} border-0 text-xs`}>
                          {s.tipo.charAt(0).toUpperCase() + s.tipo.slice(1)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{SHIFT_LABELS[s.tipo]}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm text-center py-6" data-testid="no-shifts-for-day">Nessun turno programmato</p>
              )}
            </CardContent>
          </Card>

          {/* Shift Legend */}
          <Card data-testid="shift-legend-card">
            <CardHeader>
              <CardTitle className="text-sm font-[Outfit]">Turni Disponibili</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 p-2 rounded-md bg-amber-500/8">
                <div className="w-2 h-8 rounded-full bg-amber-500" />
                <div>
                  <p className="text-sm font-medium text-amber-500">Mattina</p>
                  <p className="text-xs text-muted-foreground">07:00 - 15:00 (pausa 30 min)</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-md bg-blue-500/8">
                <div className="w-2 h-8 rounded-full bg-blue-500" />
                <div>
                  <p className="text-sm font-medium text-blue-500">Centrale</p>
                  <p className="text-xs text-muted-foreground">10:00 - 17:00 (pausa 30 min)</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 rounded-md bg-pink-500/8">
                <div className="w-2 h-8 rounded-full bg-pink-500" />
                <div>
                  <p className="text-sm font-medium text-pink-500">Pomeriggio</p>
                  <p className="text-xs text-muted-foreground">14:00 - 22:00 (pausa 30 min)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
