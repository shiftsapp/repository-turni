# TurniGuard - Gestione Turnistica del Personale

## Problema
Applicazione per la gestione della turnistica del personale sanitario.

## Architettura
- **Frontend**: React + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI + MongoDB (motor asincrono)
- **Mappe**: react-leaflet + OpenStreetMap
- **PDF**: jsPDF + jspdf-autotable
- **Autenticazione**: Nessuna (accesso diretto amministratore)

## Requisiti Core
1. Anagrafica Dipendenti (nome, cognome, CF, ore contrattuali, servizio, stato attivo)
2. Anagrafica Servizi (CDC, tipo servizio, servizio, indirizzo, mappa)
3. Anagrafica CDC (codice, descrizione)
4. Anagrafica Tipi di Turno (nome, ora inizio/fine, tipo servizio SSN/LP, durata auto-calcolata -30min pausa)
5. Gestione Turni - Calendario con filtri per servizio, creazione/modifica/eliminazione, range date, controllo conflitti
6. Gestione Assenze - Calendario simile ai turni (ferie, permesso, malattia)
7. Calendario Festivita
8. Tema UI chiaro/scuro
9. Sidebar navigazione con anagrafiche raggruppate
10. Report mensili esportabili in PDF (ore lavorate + assenze per tipologia)
11. Permesso in modifica turno (tipo permesso + durata ore/minuti, sottratto dal report ore)

## Completato
- [x] MVP completo con tutte le anagrafiche CRUD
- [x] Calendario turni con filtri servizio, range date, controllo conflitti
- [x] Calendario assenze con cognome completo nei badge
- [x] Calendario festivita
- [x] Sidebar con menu anagrafiche espandibile
- [x] Tema chiaro/scuro
- [x] Mappa servizi con react-leaflet
- [x] Dropdown dinamici collegati tra anagrafiche
- [x] Visualizzazione turni: cognome completo, orari, colore dinamico, ordinamento ora
- [x] Modifica turni futuri dal calendario
- [x] Focus settimana corrente nella maschera turni
- [x] Persistenza tab servizio selezionato (localStorage)
- [x] Controllo assenze nella creazione/modifica turni
- [x] Report ore mensili per dipendente con esportazione PDF
- [x] Report assenze per dipendente per tipologia con esportazione PDF
- [x] Campi permesso in modifica turno (tipo + durata ore/minuti)
- [x] Ore permessi sottratte dal report e visualizzate in colonna dedicata

## Backlog
- **P1**: Calcolo festivita mobili (Pasqua/Pasquetta)
- **P2**: Refactoring componente CalendarGrid condiviso Turni/Assenze

## Schema DB
- `employees`: {nome, cognome, cf, attivo, ore_contrattuali, servizio_id}
- `services`: {cdc_id, tipo_servizio, servizio, indirizzo, lat, lon}
- `cdcs`: {codice, descrizione}
- `shift_types`: {nome, ora_inizio, ora_fine, tipo_servizio, durata}
- `shifts`: {employee_id, data, tipo, shift_type_id, permesso_tipo, permesso_durata_minuti}
- `absences`: {employee_id, tipo, data_inizio, data_fine}
- `holidays`: {data, nome, ricorrente}

## API Endpoints
- `/api/employees` (GET, POST, PUT, DELETE)
- `/api/services` (GET, POST, PUT, DELETE)
- `/api/cdcs` (GET, POST, PUT, DELETE)
- `/api/shift-types` (GET, POST, PUT, DELETE)
- `/api/shifts` (GET, POST, PUT, DELETE) - PUT include permesso_tipo e permesso_durata_minuti
- `/api/absences` (GET, POST, PUT, DELETE)
- `/api/holidays` (GET, POST, PUT, DELETE)
- `/api/reports/monthly-hours` (GET) - Report ore mensili con ore permessi
- `/api/reports/absence-hours` (GET) - Report assenze per tipologia

## File Principali
- `/app/backend/server.py`
- `/app/frontend/src/App.js`
- `/app/frontend/src/components/Sidebar.js`
- `/app/frontend/src/components/ThemeProvider.js`
- `/app/frontend/src/pages/ShiftsPage.js`
- `/app/frontend/src/pages/AbsencesPage.js`
- `/app/frontend/src/pages/EmployeesPage.js`
- `/app/frontend/src/pages/ServicesPage.js`
- `/app/frontend/src/pages/CdcPage.js`
- `/app/frontend/src/pages/ShiftTypesPage.js`
- `/app/frontend/src/pages/ThemePage.js`
- `/app/frontend/src/pages/DashboardPage.js`
- `/app/frontend/src/pages/CalendarPage.js`
- `/app/frontend/src/pages/HolidaysPage.js`
- `/app/frontend/src/pages/ReportPage.js`
