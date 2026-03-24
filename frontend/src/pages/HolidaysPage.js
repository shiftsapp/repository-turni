import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, PartyPopper, Download } from 'lucide-react';

export default function HolidaysPage() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [deletingHoliday, setDeletingHoliday] = useState(null);
  const [formData, setFormData] = useState({ nome: '', data: '', ricorrente: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchHolidays(); }, []);

  const fetchHolidays = async () => {
    try {
      const res = await api.get('/holidays');
      setHolidays(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento festività');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedHolidays = async () => {
    try {
      const res = await api.post('/holidays/seed');
      toast.success(res.data.message);
      fetchHolidays();
    } catch (err) {
      toast.error('Errore nel caricamento festività predefinite');
    }
  };

  const openCreateDialog = () => {
    setEditingHoliday(null);
    setFormData({ nome: '', data: '', ricorrente: true });
    setDialogOpen(true);
  };

  const openEditDialog = (h) => {
    setEditingHoliday(h);
    setFormData({ nome: h.nome, data: h.data, ricorrente: h.ricorrente });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingHoliday) {
        await api.put(`/holidays/${editingHoliday.id}`, formData);
        toast.success('Festività aggiornata');
      } else {
        await api.post('/holidays', formData);
        toast.success('Festività creata');
      }
      setDialogOpen(false);
      fetchHolidays();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingHoliday) return;
    try {
      await api.delete(`/holidays/${deletingHoliday.id}`);
      toast.success('Festività eliminata');
      setDeleteDialogOpen(false);
      setDeletingHoliday(null);
      fetchHolidays();
    } catch (err) {
      toast.error('Errore nell\'eliminazione');
    }
  };

  const formatDate = (dateStr) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="holidays-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="holidays-title">Gestione Festività</h1>
          <p className="text-muted-foreground mt-1">Gestisci le festività e i giorni non lavorativi</p>
        </div>
        <div className="flex gap-2">
          {holidays.length === 0 && (
            <Button variant="outline" onClick={handleSeedHolidays} className="gap-2" data-testid="seed-holidays-btn">
              <Download className="w-4 h-4" />
              Carica Festività Italiane
            </Button>
          )}
          <Button onClick={openCreateDialog} className="gap-2" data-testid="add-holiday-btn">
            <Plus className="w-4 h-4" />
            Nuova Festività
          </Button>
        </div>
      </div>

      <Card data-testid="holidays-card">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
            <PartyPopper className="w-5 h-5" />
            Festività ({holidays.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {holidays.length === 0 ? (
            <div className="text-center py-12" data-testid="no-holidays-msg">
              <PartyPopper className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="text-muted-foreground mb-4">Nessuna festività presente</p>
              <Button variant="outline" onClick={handleSeedHolidays} className="gap-2" data-testid="seed-holidays-empty-btn">
                <Download className="w-4 h-4" />
                Carica Festività Italiane Predefinite
              </Button>
            </div>
          ) : (
            <Table data-testid="holidays-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Ricorrente</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holidays.map((h) => (
                  <TableRow key={h.id} data-testid={`holiday-row-${h.id}`}>
                    <TableCell className="font-medium">{h.nome}</TableCell>
                    <TableCell className="font-mono text-sm">{formatDate(h.data)}</TableCell>
                    <TableCell>
                      <Badge className={`${h.ricorrente ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'} border-0 text-xs`}>
                        {h.ricorrente ? 'Annuale' : 'Una tantum'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(h)} data-testid={`edit-holiday-${h.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { setDeletingHoliday(h); setDeleteDialogOpen(true); }}
                          data-testid={`delete-holiday-${h.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="holiday-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">{editingHoliday ? 'Modifica Festività' : 'Nuova Festività'}</DialogTitle>
            <DialogDescription>
              {editingHoliday ? 'Modifica i dati della festività' : 'Inserisci i dati della nuova festività'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nome-h">Nome Festività</Label>
              <Input id="nome-h" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder="Es: Capodanno" required data-testid="holiday-nome-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="data-h">Data</Label>
              <Input id="data-h" type="date" value={formData.data} onChange={(e) => setFormData({ ...formData, data: e.target.value })} required data-testid="holiday-data-input" />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={formData.ricorrente} onCheckedChange={(checked) => setFormData({ ...formData, ricorrente: checked })} data-testid="holiday-ricorrente-switch" />
              <Label>Ricorrente ogni anno</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="holiday-cancel-btn">Annulla</Button>
              <Button type="submit" disabled={saving} data-testid="holiday-submit-btn">
                {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingHoliday ? 'Aggiorna' : 'Crea'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent data-testid="delete-holiday-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">Conferma Eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare la festività <strong>{deletingHoliday?.nome}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} data-testid="cancel-delete-holiday-btn">Annulla</Button>
            <Button variant="destructive" onClick={handleDelete} data-testid="confirm-delete-holiday-btn">Elimina</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
