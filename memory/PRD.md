# TurniGuard - Gestione Turnistica del Personale

## Problema
Applicazione per la gestione della turnistica del personale sanitario.

## Architettura
- **Frontend**: React + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI + MongoDB (motor asincrono)
- **Mappe**: react-leaflet + OpenStreetMap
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

## Completato
- [x] MVP completo con tutte le anagrafiche CRUD
- [x] Calendario turni con filtri servizio, range date, controllo conflitti
- [x] Calendario assenze
- [x] Calendario festivita
- [x] Sidebar con menu anagrafiche espandibile
- [x] Tema chiaro/scuro
- [x] Mappa servizi con react-leaflet
- [x] Dropdown dinamici collegati tra anagrafiche
- [x] Visualizzazione turni: cognome completo, orari, colore dinamico, ordinamento ora
- [x] Modifica turni futuri dal calendario
- [x] Focus settimana corrente nella maschera turni (auto-scroll + evidenziazione visiva)

## Backlog
- **P1**: Esportazione turni (CSV/PDF)
- **P1**: Calcolo festivita mobili (Pasqua/Pasquetta)
- **P2**: Statistiche ore mensili per dipendente
- **P2**: Report assenze per dipendente
- **Refactoring**: Componente CalendarGrid condiviso Turni/Assenze

## Schema DB
- `employees`: {nome, cognome, cf, attivo, ore_contrattuali, servizio_id}
- `services`: {cdc_id, tipo_servizio, servizio, indirizzo, lat, lon}
- `cdcs`: {codice, descrizione}
- `shift_types`: {nome, ora_inizio, ora_fine, tipo_servizio, durata}
- `shifts`: {employee_id, data, tipo, shift_type_id}
- `absences`: {employee_id, tipo, data_inizio, data_fine}
- `holidays`: {data, nome, ricorrente}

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
