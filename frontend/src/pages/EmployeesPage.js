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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Search, Users } from 'lucide-react';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(null);
  const [formData, setFormData] = useState({ nome: '', cognome: '', codice_fiscale: '', ore_contrattuali: '', servizio: '', attivo: true, note: '' });
  const [saving, setSaving] = useState(false);
  const [servicesList, setServicesList] = useState([]);
  const [cdcList, setCdcList] = useState([]);

  useEffect(() => { fetchEmployees(); fetchServices(); fetchCdc(); }, []);

  const fetchCdc = async () => {
    try {
      const res = await api.get('/cdc');
      setCdcList(res.data);
    } catch (err) {
      console.error('Errore caricamento CDC');
    }
  };

  const fetchServices = async () => {
    try {
      const res = await api.get('/services');
      setServicesList(res.data);
    } catch (err) {
      console.error('Errore caricamento servizi');
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento dipendenti');
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingEmployee(null);
    setFormData({ nome: '', cognome: '', codice_fiscale: '', ore_contrattuali: '', servizio: '', attivo: true, note: '' });
    setDialogOpen(true);
  };

  const openEditDialog = (emp) => {
    setEditingEmployee(emp);
    setFormData({ nome: emp.nome, cognome: emp.cognome, codice_fiscale: emp.codice_fiscale, ore_contrattuali: emp.ore_contrattuali || '', servizio: emp.servizio || '', attivo: emp.attivo, note: emp.note || '' });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEmployee) {
        await api.put(`/employees/${editingEmployee.id}`, formData);
        toast.success('Dipendente aggiornato');
      } else {
        await api.post('/employees', formData);
        toast.success('Dipendente creato');
      }
      setDialogOpen(false);
      fetchEmployees();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (emp) => {
    try {
      await api.patch(`/employees/${emp.id}/toggle`);
      fetchEmployees();
      toast.success(`${emp.nome} ${emp.cognome} — ${emp.attivo ? 'Disattivato' : 'Attivato'}`);
    } catch (err) {
      toast.error('Errore nel cambio stato');
    }
  };

  const handleDelete = async () => {
    if (!deletingEmployee) return;
    try {
      await api.delete(`/employees/${deletingEmployee.id}`);
      toast.success('Dipendente eliminato');
      setDeleteDialogOpen(false);
      setDeletingEmployee(null);
      fetchEmployees();
    } catch (err) {
      toast.error('Errore nell\'eliminazione');
    }
  };

  const filteredEmployees = employees.filter(emp =>
    `${emp.nome} ${emp.cognome} ${emp.codice_fiscale}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="employees-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="employees-title">Anagrafica Dipendenti</h1>
          <p className="text-muted-foreground mt-1">Gestione dipendenti e risorse</p>
        </div>
        <Button onClick={openCreateDialog} className="gap-2" data-testid="add-employee-btn">
          <Plus className="w-4 h-4" />
          Nuovo Dipendente
        </Button>
      </div>

      <Card data-testid="employees-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
              <Users className="w-5 h-5" />
              Dipendenti ({filteredEmployees.length})
            </CardTitle>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome, cognome o CF..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="employee-search-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredEmployees.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="no-employees-msg">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nessun dipendente trovato</p>
            </div>
          ) : (
            <Table data-testid="employees-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cognome</TableHead>
                  <TableHead>Codice Fiscale</TableHead>
                  <TableHead>Ore</TableHead>
                  <TableHead>Servizio</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map((emp) => (
                  <TableRow key={emp.id} data-testid={`employee-row-${emp.id}`}>
                    <TableCell className="font-medium">{emp.nome}</TableCell>
                    <TableCell>{emp.cognome}</TableCell>
                    <TableCell className="font-mono text-xs">{emp.codice_fiscale}</TableCell>
                    <TableCell className="text-sm">{emp.ore_contrattuali || '—'}</TableCell>
                    <TableCell className="text-sm">{emp.servizio || '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={emp.attivo}
                          onCheckedChange={() => handleToggle(emp)}
                          data-testid={`toggle-employee-${emp.id}`}
                        />
                        <Badge className={`${emp.attivo ? 'status-active' : 'status-inactive'} border-0 text-xs`}>
                          {emp.attivo ? 'Attivo' : 'Inattivo'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                      {emp.note || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(emp)} data-testid={`edit-employee-${emp.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { setDeletingEmployee(emp); setDeleteDialogOpen(true); }}
                          data-testid={`delete-employee-${emp.id}`}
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
        <DialogContent data-testid="employee-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">{editingEmployee ? 'Modifica Dipendente' : 'Nuovo Dipendente'}</DialogTitle>
            <DialogDescription>
              {editingEmployee ? 'Modifica i dati del dipendente' : 'Inserisci i dati del nuovo dipendente'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome</Label>
                <Input id="nome" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required data-testid="employee-nome-input" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cognome">Cognome</Label>
                <Input id="cognome" value={formData.cognome} onChange={(e) => setFormData({ ...formData, cognome: e.target.value })} required data-testid="employee-cognome-input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cf">Codice Fiscale</Label>
                <Input id="cf" value={formData.codice_fiscale} onChange={(e) => setFormData({ ...formData, codice_fiscale: e.target.value })} required className="uppercase font-mono" data-testid="employee-cf-input" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ore">Ore Contrattuali</Label>
                <Input id="ore" type="text" inputMode="numeric" pattern="[0-9]*" value={formData.ore_contrattuali} onChange={(e) => { const val = e.target.value; if (val === '' || /^\d+$/.test(val)) setFormData({ ...formData, ore_contrattuali: val }); }} placeholder="Es: 36" data-testid="employee-ore-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="servizio">Servizio</Label>
              <Select value={formData.servizio} onValueChange={(val) => setFormData({ ...formData, servizio: val })}>
                <SelectTrigger data-testid="employee-servizio-select">
                  <SelectValue placeholder="Seleziona servizio" />
                </SelectTrigger>
                <SelectContent>
                  {servicesList.map(svc => {
                    const cdcDesc = cdcList.find(c => c.codice === svc.cdc)?.descrizione;
                    return (
                      <SelectItem key={svc.id} value={svc.servizio} data-testid={`servizio-option-${svc.id}`}>
                        {svc.servizio}{cdcDesc ? ` (${cdcDesc})` : ''}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={formData.attivo} onCheckedChange={(checked) => setFormData({ ...formData, attivo: checked })} data-testid="employee-attivo-switch" />
              <Label>Attivo</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note (motivo assenza/permesso)</Label>
              <Textarea id="note" value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })} placeholder="Es: In ferie dal 10/01 al 20/01" rows={3} data-testid="employee-note-input" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="employee-cancel-btn">Annulla</Button>
              <Button type="submit" disabled={saving} data-testid="employee-submit-btn">
                {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingEmployee ? 'Aggiorna' : 'Crea'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent data-testid="delete-employee-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">Conferma Eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare <strong>{deletingEmployee?.nome} {deletingEmployee?.cognome}</strong>? Questa azione è irreversibile e cancellerà anche tutti i turni associati.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} data-testid="cancel-delete-btn">Annulla</Button>
            <Button variant="destructive" onClick={handleDelete} data-testid="confirm-delete-btn">Elimina</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
