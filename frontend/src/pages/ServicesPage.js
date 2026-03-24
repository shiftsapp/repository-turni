import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Building2, MapPin, Search } from 'lucide-react';

const MapPreview = ({ lat, lng, indirizzo }) => {
  if (!lat || !lng) {
    return (
      <div className="w-full h-[220px] rounded-lg bg-secondary/50 border border-border flex items-center justify-center" data-testid="map-placeholder">
        <div className="text-center text-muted-foreground">
          <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="text-xs">Inserisci un indirizzo e cerca per visualizzare la mappa</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-[220px] rounded-lg overflow-hidden border border-border" data-testid="map-display">
      <iframe
        title="Mappa"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.005},${lat - 0.003},${lng + 0.005},${lat + 0.003}&layer=mapnik&marker=${lat},${lng}`}
      />
    </div>
  );
};

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [formData, setFormData] = useState({ cdc: '', tipo_servizio: '', servizio: '', indirizzo: '', lat: null, lng: null });
  const [saving, setSaving] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [detailService, setDetailService] = useState(null);
  const [cdcList, setCdcList] = useState([]);

  useEffect(() => { fetchServices(); fetchCdc(); }, []);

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
      setServices(res.data);
    } catch (err) {
      toast.error('Errore nel caricamento servizi');
    } finally {
      setLoading(false);
    }
  };

  const geocodeAddress = useCallback(async (address) => {
    if (!address || address.length < 5) return;
    setGeocoding(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setFormData(prev => ({ ...prev, lat: parseFloat(lat), lng: parseFloat(lon) }));
        toast.success('Posizione trovata');
      } else {
        toast.error('Indirizzo non trovato');
        setFormData(prev => ({ ...prev, lat: null, lng: null }));
      }
    } catch {
      toast.error('Errore nella geocodifica');
    } finally {
      setGeocoding(false);
    }
  }, []);

  const openCreateDialog = () => {
    setEditingService(null);
    setFormData({ cdc: '', tipo_servizio: '', servizio: '', indirizzo: '', lat: null, lng: null });
    setDialogOpen(true);
  };

  const openEditDialog = (svc) => {
    setEditingService(svc);
    setFormData({
      cdc: svc.cdc,
      tipo_servizio: svc.tipo_servizio,
      servizio: svc.servizio,
      indirizzo: svc.indirizzo || '',
      lat: svc.lat || null,
      lng: svc.lng || null
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingService) {
        await api.put(`/services/${editingService.id}`, formData);
        toast.success('Servizio aggiornato');
      } else {
        await api.post('/services', formData);
        toast.success('Servizio creato');
      }
      setDialogOpen(false);
      fetchServices();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingService) return;
    try {
      await api.delete(`/services/${deletingService.id}`);
      toast.success('Servizio eliminato');
      setDeleteDialogOpen(false);
      setDeletingService(null);
      fetchServices();
    } catch (err) {
      toast.error("Errore nell'eliminazione");
    }
  };

  const filteredServices = services.filter(svc =>
    `${svc.cdc} ${svc.tipo_servizio} ${svc.servizio} ${svc.indirizzo}`.toLowerCase().includes(searchFilter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="services-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="services-title">Anagrafica Servizio</h1>
          <p className="text-muted-foreground mt-1">Censimento e gestione dei servizi</p>
        </div>
        <Button onClick={openCreateDialog} className="gap-2" data-testid="add-service-btn">
          <Plus className="w-4 h-4" />
          Nuovo Servizio
        </Button>
      </div>

      <Card data-testid="services-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-[Outfit] flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Servizi ({filteredServices.length})
            </CardTitle>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per CDC, servizio..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-9"
                data-testid="service-search-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredServices.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="no-services-msg">
              <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nessun servizio trovato</p>
            </div>
          ) : (
            <Table data-testid="services-table">
              <TableHeader>
                <TableRow>
                  <TableHead>CDC</TableHead>
                  <TableHead>Tipo Servizio</TableHead>
                  <TableHead>Servizio</TableHead>
                  <TableHead>Indirizzo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredServices.map((svc) => (
                  <TableRow
                    key={svc.id}
                    className="cursor-pointer"
                    onClick={() => setDetailService(detailService?.id === svc.id ? null : svc)}
                    data-testid={`service-row-${svc.id}`}
                  >
                    <TableCell className="font-mono text-xs">
                      <span>{svc.cdc}</span>
                      {(() => { const found = cdcList.find(c => c.codice === svc.cdc); return found ? <span className="ml-2 text-muted-foreground font-sans">— {found.descrizione}</span> : null; })()}
                    </TableCell>
                    <TableCell className="text-sm">{svc.tipo_servizio}</TableCell>
                    <TableCell className="font-medium">{svc.servizio}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[250px] truncate">{svc.indirizzo || '—'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {svc.lat && svc.lng && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); setDetailService(detailService?.id === svc.id ? null : svc); }}
                            data-testid={`map-service-${svc.id}`}
                          >
                            <MapPin className="w-4 h-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditDialog(svc); }} data-testid={`edit-service-${svc.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); setDeletingService(svc); setDeleteDialogOpen(true); }}
                          data-testid={`delete-service-${svc.id}`}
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

          {/* Inline map preview for selected service */}
          {detailService && detailService.lat && detailService.lng && (
            <div className="mt-4 p-4 rounded-lg bg-secondary/30 border border-border animate-fade-in-up" style={{ animationFillMode: 'forwards' }} data-testid="service-map-preview">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-medium">{detailService.servizio}</p>
                  <p className="text-xs text-muted-foreground">{detailService.indirizzo}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setDetailService(null)} data-testid="close-map-preview-btn">Chiudi</Button>
              </div>
              <div className="w-full h-[280px] rounded-lg overflow-hidden border border-border">
                <iframe
                  title="Mappa Servizio"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${detailService.lng - 0.008},${detailService.lat - 0.005},${detailService.lng + 0.008},${detailService.lat + 0.005}&layer=mapnik&marker=${detailService.lat},${detailService.lng}`}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl" data-testid="service-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">{editingService ? 'Modifica Servizio' : 'Nuovo Servizio'}</DialogTitle>
            <DialogDescription>
              {editingService ? 'Modifica i dati del servizio' : 'Inserisci i dati del nuovo servizio'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cdc">CDC</Label>
                <Select value={formData.cdc} onValueChange={(val) => setFormData({ ...formData, cdc: val })}>
                  <SelectTrigger data-testid="service-cdc-select">
                    <SelectValue placeholder="Seleziona CDC" />
                  </SelectTrigger>
                  <SelectContent>
                    {cdcList.map(c => (
                      <SelectItem key={c.id} value={c.codice} data-testid={`cdc-option-${c.id}`}>
                        {c.codice} — {c.descrizione}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tipo_servizio">Tipo Servizio</Label>
                <Input id="tipo_servizio" value={formData.tipo_servizio} onChange={(e) => setFormData({ ...formData, tipo_servizio: e.target.value })} placeholder="Es: Sanitario" required data-testid="service-tipo-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="servizio">Servizio</Label>
              <Input id="servizio" value={formData.servizio} onChange={(e) => setFormData({ ...formData, servizio: e.target.value })} placeholder="Es: Pronto Soccorso" required data-testid="service-servizio-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="indirizzo">Indirizzo</Label>
              <div className="flex gap-2">
                <Input
                  id="indirizzo"
                  value={formData.indirizzo}
                  onChange={(e) => setFormData({ ...formData, indirizzo: e.target.value })}
                  placeholder="Es: Via Roma 1, Milano"
                  className="flex-1"
                  data-testid="service-indirizzo-input"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => geocodeAddress(formData.indirizzo)}
                  disabled={geocoding || !formData.indirizzo}
                  className="gap-2 shrink-0"
                  data-testid="geocode-btn"
                >
                  {geocoding ? (
                    <div className="w-4 h-4 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                  Cerca
                </Button>
              </div>
            </div>
            <MapPreview lat={formData.lat} lng={formData.lng} indirizzo={formData.indirizzo} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="service-cancel-btn">Annulla</Button>
              <Button type="submit" disabled={saving} data-testid="service-submit-btn">
                {saving ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : editingService ? 'Aggiorna' : 'Crea'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent data-testid="delete-service-dialog">
          <DialogHeader>
            <DialogTitle className="font-[Outfit]">Conferma Eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare il servizio <strong>{deletingService?.servizio}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} data-testid="cancel-delete-service-btn">Annulla</Button>
            <Button variant="destructive" onClick={handleDelete} data-testid="confirm-delete-service-btn">Elimina</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
