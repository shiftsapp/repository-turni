import React, { useState, useEffect, useMemo } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Timer, Search } from 'lucide-react';

function calcOre(inizio, fine) {
  if (!inizio || !fine) return '';
  const [h1, m1] = inizio.split(':').map(Number);
  const [h2, m2] = fine.split(':').map(Number);
  let totalMin = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (totalMin < 0) totalMin += 24 * 60;
  totalMin -= 30; // pausa 30 minuti
  if (totalMin < 0) totalMin = 0;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function calcOreNum(inizio, fine) {
  if (!inizio || !fine) return 0;
  const [h1, m1] = inizio.split(':').map(Number);
  const [h2, m2] = fine.split(':').map(Number);
  let totalMin = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (totalMin < 0) totalMin += 24 * 60;
  totalMin -= 30; // pausa 30 minuti
  if (totalMin < 0) totalMin = 0;
  return Math.round(totalMin / 60 * 100) / 100;
}

export default function ShiftTypesPage() {
  const [shiftTypes, setShiftTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [formData, setFormData] = useState({ nome: '', ora_inizio: '', ora_fine: '', tipo_servizio: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/shift-types');
      setShiftTypes(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento turni');
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingItem(null);
    setFormData({ nome: '', ora_inizio: '', ora_fine: '', tipo_servizio: '' });
    setDialogOpen(true);
  };

  const openEditDialog = (item) => {
    setEditingItem(item);
    setFormData({ nome: item.nome, ora_inizio: item.ora_inizio, ora_fine: item.ora_fine, tipo_servizio: item.tipo_servizio });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await api.put(`/shift-types/${editingItem.id}`, formData);
        toast.success('Turno aggiornato');
      } else {
        await api.post('/shift-types', formData);
        toast.success('Turno creato');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    try {
      await api.delete(`/shift-types/${deletingItem.id}`);
      toast.success('Turno eliminato');
      setDeleteDialogOpen(false);
      setDeletingItem(null);
      fetchData();
    } catch (err) {
      toast.error("Errore nell'eliminazione");
    }
  };

  const oreCalcolate = useMemo(() => calcOre(formData.ora_inizio, formData.ora_fine), [formData.ora_inizio, formData.ora_fine]);
  const oreNum = useMemo(() => calcOreNum(formData.ora_inizio, formData.ora_fine), [formData.ora_inizio, formData.ora_fine]);

  const filteredItems = shiftTypes.filter(st =>
    `${st.nome} ${st.tipo_servizio}`.toLowerCase().includes(searchFilter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="shift-types-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="shift-types-title">Turni</h1>
          <p className="text-muted-foreground mt-1">Anagrafica tipologie di turno</p>
        </div>
        <Button onClick={openCreateDialog} className="gap-2" data-testid="add-shift-type-btn">
          <Plus className="w-4 h-4" />
          Crea Turno
        </Button>
      </div>

      <Card data-testid="shift-types-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
              <Timer className="w-5 h-5" />
              Turni ({filteredItems.length})
            </CardTitle>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome o tipo..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-9"
                data-testid="shift-type-search-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredItems.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="no-shift-types-msg">
              <Timer className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nessun turno configurato</p>
            </div>
          ) : (
            <Table data-testid="shift-types-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Turno</TableHead>
                  <TableHead>Inizio</TableHead>
                  <TableHead>Fine</TableHead>
                  <TableHead>Ore</TableHead>
                  <TableHead>Servizio</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((st) => (
                  <TableRow key={st.id} data-testid={`shift-type-row-${st.id}`}>
                    <TableCell className="font-medium">{st.nome}</TableCell>
                    <TableCell className="font-mono text-sm">{st.ora_inizio}</TableCell>
                    <TableCell className="font-mono text-sm">{st.ora_fine}</TableCell>
                    <TableCell>
                      <Badge className="bg-primary/15 text-primary border-0 text-xs font-semibold">
                        {calcOre(st.ora_inizio, st.ora_fine)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`border-0 text-xs ${st.tipo_servizio === 'SSN' ? 'bg-blue-500/15 text-blue-400' : 'bg-purple-500/15 text-purple-400'}`}>
                        {st.tipo_servizio}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(st)} data-testid={`edit-shift-type-${st.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { setDeletingItem(st); setDeleteDialogOpen(true); }}
                          data-testid={`delete-shift-type-${st.id}`}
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
        <DialogContent data-testid="shift-type-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">{editingItem ? 'Modifica Turno' : 'Crea Turno'}</DialogTitle>
            <DialogDescription>
              {editingItem ? 'Modifica i dati del turno' : 'Inserisci i dati del nuovo turno'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nome-turno">Nome Turno</Label>
              <Input id="nome-turno" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder="Es: Mattina" required data-testid="shift-type-nome-input" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ora-inizio">Inizio Ora</Label>
                <Input id="ora-inizio" type="time" value={formData.ora_inizio} onChange={(e) => setFormData({ ...formData, ora_inizio: e.target.value })} required data-testid="shift-type-inizio-input" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ora-fine">Fine Ora</Label>
                <Input id="ora-fine" type="time" value={formData.ora_fine} onChange={(e) => setFormData({ ...formData, ora_fine: e.target.value })} required data-testid="shift-type-fine-input" />
              </div>
            </div>
            {/* Calcolo ore */}
            {formData.ora_inizio && formData.ora_fine && (
              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20" data-testid="ore-calcolate-box">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Ore calcolate <span className="text-xs opacity-60">(pausa 30min inclusa)</span>:</span>
                  <span className="text-lg font-bold text-primary font-[Outfit]">{oreCalcolate}</span>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Servizio</Label>
              <Select value={formData.tipo_servizio} onValueChange={(val) => setFormData({ ...formData, tipo_servizio: val })}>
                <SelectTrigger data-testid="shift-type-servizio-select">
                  <SelectValue placeholder="Seleziona tipo servizio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SSN" data-testid="shift-type-ssn">SSN</SelectItem>
                  <SelectItem value="LP" data-testid="shift-type-lp">LP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="shift-type-cancel-btn">Annulla</Button>
              <Button type="submit" disabled={saving} data-testid="shift-type-submit-btn">
                {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingItem ? 'Aggiorna' : 'Crea'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent data-testid="delete-shift-type-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">Conferma Eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare il turno <strong>{deletingItem?.nome}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} data-testid="cancel-delete-shift-type-btn">Annulla</Button>
            <Button variant="destructive" onClick={handleDelete} data-testid="confirm-delete-shift-type-btn">Elimina</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
