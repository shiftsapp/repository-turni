import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Hash, Search } from 'lucide-react';

export default function CdcPage() {
  const [cdcList, setCdcList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingCdc, setEditingCdc] = useState(null);
  const [deletingCdc, setDeletingCdc] = useState(null);
  const [formData, setFormData] = useState({ codice: '', descrizione: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchCdc(); }, []);

  const fetchCdc = async () => {
    try {
      const res = await api.get('/cdc');
      setCdcList(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento CDC');
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingCdc(null);
    setFormData({ codice: '', descrizione: '' });
    setDialogOpen(true);
  };

  const openEditDialog = (cdc) => {
    setEditingCdc(cdc);
    setFormData({ codice: cdc.codice, descrizione: cdc.descrizione });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCdc) {
        await api.put(`/cdc/${editingCdc.id}`, formData);
        toast.success('CDC aggiornato');
      } else {
        await api.post('/cdc', formData);
        toast.success('CDC creato');
      }
      setDialogOpen(false);
      fetchCdc();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCdc) return;
    try {
      await api.delete(`/cdc/${deletingCdc.id}`);
      toast.success('CDC eliminato');
      setDeleteDialogOpen(false);
      setDeletingCdc(null);
      fetchCdc();
    } catch (err) {
      toast.error("Errore nell'eliminazione");
    }
  };

  const filteredCdc = cdcList.filter(c =>
    `${c.codice} ${c.descrizione}`.toLowerCase().includes(searchFilter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="cdc-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="cdc-title">CDC</h1>
          <p className="text-muted-foreground mt-1">Centri di Costo</p>
        </div>
        <Button onClick={openCreateDialog} className="gap-2" data-testid="add-cdc-btn">
          <Plus className="w-4 h-4" />
          Nuovo CDC
        </Button>
      </div>

      <Card data-testid="cdc-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
              <Hash className="w-5 h-5" />
              CDC ({filteredCdc.length})
            </CardTitle>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per codice o descrizione..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-9"
                data-testid="cdc-search-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredCdc.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="no-cdc-msg">
              <Hash className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nessun CDC trovato</p>
            </div>
          ) : (
            <Table data-testid="cdc-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Codice</TableHead>
                  <TableHead>Descrizione</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCdc.map((cdc) => (
                  <TableRow key={cdc.id} data-testid={`cdc-row-${cdc.id}`}>
                    <TableCell className="font-mono text-sm font-medium">{cdc.codice}</TableCell>
                    <TableCell>{cdc.descrizione}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(cdc)} data-testid={`edit-cdc-${cdc.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { setDeletingCdc(cdc); setDeleteDialogOpen(true); }}
                          data-testid={`delete-cdc-${cdc.id}`}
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
        <DialogContent data-testid="cdc-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">{editingCdc ? 'Modifica CDC' : 'Nuovo CDC'}</DialogTitle>
            <DialogDescription>
              {editingCdc ? 'Modifica i dati del Centro di Costo' : 'Inserisci i dati del nuovo Centro di Costo'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="codice">Codice</Label>
              <Input id="codice" value={formData.codice} onChange={(e) => setFormData({ ...formData, codice: e.target.value })} placeholder="Es: 1001" required data-testid="cdc-codice-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descrizione">Descrizione</Label>
              <Input id="descrizione" value={formData.descrizione} onChange={(e) => setFormData({ ...formData, descrizione: e.target.value })} placeholder="Es: Direzione Sanitaria" required data-testid="cdc-descrizione-input" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="cdc-cancel-btn">Annulla</Button>
              <Button type="submit" disabled={saving} data-testid="cdc-submit-btn">
                {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingCdc ? 'Aggiorna' : 'Crea'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent data-testid="delete-cdc-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">Conferma Eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare il CDC <strong>{deletingCdc?.codice} — {deletingCdc?.descrizione}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} data-testid="cancel-delete-cdc-btn">Annulla</Button>
            <Button variant="destructive" onClick={handleDelete} data-testid="confirm-delete-cdc-btn">Elimina</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
