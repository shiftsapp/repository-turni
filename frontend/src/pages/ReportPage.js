import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { FileDown, Clock, UserX, ChevronLeft, ChevronRight } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MONTHS_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

export default function ReportPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [hoursData, setHoursData] = useState([]);
  const [absenceData, setAbsenceData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('hours');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, aRes] = await Promise.all([
        api.get(`/reports/monthly-hours?year=${year}&month=${month}`),
        api.get(`/reports/absence-hours?year=${year}&month=${month}`)
      ]);
      setHoursData(hRes.data);
      setAbsenceData(aRes.data);
    } catch (err) {
      toast.error('Errore nel caricamento report');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const totalHours = hoursData.reduce((sum, r) => sum + r.ore_totali, 0);
  const totalShifts = hoursData.reduce((sum, r) => sum + r.turni, 0);
  const totalPermessi = hoursData.reduce((sum, r) => sum + (r.ore_permessi || 0), 0);
  const totalExtra = hoursData.reduce((sum, r) => sum + (r.ore_extra || 0), 0);
  const totalAbsDays = absenceData.reduce((sum, r) => sum + r.totale_giorni, 0);

  const exportHoursPDF = () => {
    const doc = new jsPDF();
    const title = `Report Ore Mensili - ${MONTHS_IT[month - 1]} ${year}`;
    doc.setFontSize(16);
    doc.text(title, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generato il ${new Date().toLocaleDateString('it-IT')}`, 14, 28);

    const headers = [['Cognome', 'Nome', 'Servizio', 'Turni', 'Ore Permessi', 'Ore Extra', 'Ore Totali', 'Ore Contrattuali']];
    const rows = hoursData.map(r => [
      r.cognome, r.nome, r.servizio || '-', r.turni, r.ore_permessi || 0, r.ore_extra || 0, r.ore_totali, r.ore_contrattuali || '-'
    ]);
    rows.push(['', '', 'TOTALE', totalShifts, totalPermessi.toFixed(2), totalExtra.toFixed(2), totalHours.toFixed(2), '']);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 34,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [236, 240, 241], textColor: [0, 0, 0], fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 },
      didParseCell: (data) => {
        if (data.row.index === rows.length - 1) {
          data.cell.styles.fillColor = [236, 240, 241];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    doc.save(`report_ore_${MONTHS_IT[month - 1].toLowerCase()}_${year}.pdf`);
    toast.success('PDF esportato');
  };

  const exportAbsencePDF = () => {
    const doc = new jsPDF();
    const title = `Report Assenze - ${MONTHS_IT[month - 1]} ${year}`;
    doc.setFontSize(16);
    doc.text(title, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generato il ${new Date().toLocaleDateString('it-IT')}`, 14, 28);

    const headers = [['Cognome', 'Nome', 'Servizio', 'Ferie (gg)', 'Permesso (gg)', 'Malattia (gg)', 'Totale (gg)']];
    const rows = absenceData.map(r => [
      r.cognome, r.nome, r.servizio || '-', r.ferie, r.permesso, r.malattia, r.totale_giorni
    ]);
    const totFerie = absenceData.reduce((s, r) => s + r.ferie, 0);
    const totPermesso = absenceData.reduce((s, r) => s + r.permesso, 0);
    const totMalattia = absenceData.reduce((s, r) => s + r.malattia, 0);
    rows.push(['', '', 'TOTALE', totFerie, totPermesso, totMalattia, totalAbsDays]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 34,
      theme: 'grid',
      headStyles: { fillColor: [192, 57, 43], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 },
      didParseCell: (data) => {
        if (data.row.index === rows.length - 1) {
          data.cell.styles.fillColor = [236, 240, 241];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    doc.save(`report_assenze_${MONTHS_IT[month - 1].toLowerCase()}_${year}.pdf`);
    toast.success('PDF esportato');
  };

  return (
    <div data-testid="report-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="report-title">Report</h1>
          <p className="text-muted-foreground mt-1">Report mensili ore lavorate e assenze</p>
        </div>
      </div>

      {/* Month selector */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" onClick={prevMonth} data-testid="report-prev-month">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-lg font-semibold font-[Outfit] min-w-[200px] text-center" data-testid="report-month-label">
          {MONTHS_IT[month - 1]} {year}
        </span>
        <Button variant="outline" size="icon" onClick={nextMonth} data-testid="report-next-month">
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4" data-testid="report-tabs">
          <TabsTrigger value="hours" className="gap-2" data-testid="tab-hours">
            <Clock className="w-4 h-4" /> Ore Mensili
          </TabsTrigger>
          <TabsTrigger value="absences" className="gap-2" data-testid="tab-absences">
            <UserX className="w-4 h-4" /> Assenze
          </TabsTrigger>
        </TabsList>

        {/* ====== REPORT ORE MENSILI ====== */}
        <TabsContent value="hours">
          <Card data-testid="hours-report-card">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle className="text-lg font-[Outfit]">Ore Lavorate per Dipendente</CardTitle>
              <Button onClick={exportHoursPDF} variant="outline" size="sm" className="gap-2" data-testid="export-hours-pdf">
                <FileDown className="w-4 h-4" /> Esporta PDF
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : hoursData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nessun turno registrato per questo mese</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-testid="hours-table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Cognome</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Nome</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Servizio</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Turni</th>
                        <th className="text-center py-3 px-3 font-medium text-amber-400">Ore Permessi</th>
                        <th className="text-center py-3 px-3 font-medium text-emerald-400">Ore Extra</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Ore Totali</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Ore Contrattuali</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hoursData.map(r => (
                        <tr key={r.employee_id} className="border-b border-border/50 hover:bg-muted/30 transition-colors" data-testid={`hours-row-${r.employee_id}`}>
                          <td className="py-3 px-3 font-medium">{r.cognome}</td>
                          <td className="py-3 px-3">{r.nome}</td>
                          <td className="py-3 px-3 text-muted-foreground">{r.servizio || '-'}</td>
                          <td className="py-3 px-3 text-center">{r.turni}</td>
                          <td className="py-3 px-3 text-center text-amber-400">{r.ore_permessi || '-'}</td>
                          <td className="py-3 px-3 text-center text-emerald-400">{r.ore_extra || '-'}</td>
                          <td className="py-3 px-3 text-center font-semibold text-primary">{r.ore_totali}</td>
                          <td className="py-3 px-3 text-center text-muted-foreground">{r.ore_contrattuali || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-muted/20 font-semibold">
                        <td className="py-3 px-3" colSpan={3}>Totale</td>
                        <td className="py-3 px-3 text-center">{totalShifts}</td>
                        <td className="py-3 px-3 text-center text-amber-400">{totalPermessi > 0 ? totalPermessi.toFixed(2) : '-'}</td>
                        <td className="py-3 px-3 text-center text-emerald-400">{totalExtra > 0 ? totalExtra.toFixed(2) : '-'}</td>
                        <td className="py-3 px-3 text-center text-primary">{totalHours.toFixed(2)}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ====== REPORT ASSENZE ====== */}
        <TabsContent value="absences">
          <Card data-testid="absences-report-card">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle className="text-lg font-[Outfit]">Assenze per Dipendente e Tipologia</CardTitle>
              <Button onClick={exportAbsencePDF} variant="outline" size="sm" className="gap-2" data-testid="export-absences-pdf">
                <FileDown className="w-4 h-4" /> Esporta PDF
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : absenceData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nessuna assenza registrata per questo mese</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-testid="absences-table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Cognome</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Nome</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Servizio</th>
                        <th className="text-center py-3 px-3 font-medium text-emerald-400">Ferie (gg)</th>
                        <th className="text-center py-3 px-3 font-medium text-amber-400">Permesso (gg)</th>
                        <th className="text-center py-3 px-3 font-medium text-red-400">Malattia (gg)</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Totale (gg)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {absenceData.map(r => (
                        <tr key={r.employee_id} className="border-b border-border/50 hover:bg-muted/30 transition-colors" data-testid={`absence-row-${r.employee_id}`}>
                          <td className="py-3 px-3 font-medium">{r.cognome}</td>
                          <td className="py-3 px-3">{r.nome}</td>
                          <td className="py-3 px-3 text-muted-foreground">{r.servizio || '-'}</td>
                          <td className="py-3 px-3 text-center text-emerald-400 font-medium">{r.ferie || '-'}</td>
                          <td className="py-3 px-3 text-center text-amber-400 font-medium">{r.permesso || '-'}</td>
                          <td className="py-3 px-3 text-center text-red-400 font-medium">{r.malattia || '-'}</td>
                          <td className="py-3 px-3 text-center font-semibold">{r.totale_giorni}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-muted/20 font-semibold">
                        <td className="py-3 px-3" colSpan={3}>Totale</td>
                        <td className="py-3 px-3 text-center text-emerald-400">{absenceData.reduce((s, r) => s + r.ferie, 0) || '-'}</td>
                        <td className="py-3 px-3 text-center text-amber-400">{absenceData.reduce((s, r) => s + r.permesso, 0) || '-'}</td>
                        <td className="py-3 px-3 text-center text-red-400">{absenceData.reduce((s, r) => s + r.malattia, 0) || '-'}</td>
                        <td className="py-3 px-3 text-center">{totalAbsDays}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
