# TurniGuard - PRD (Product Requirements Document)

## Problem Statement
App per la gestione della turnistica delle risorse con anagrafica dipendenti, gestione festività italiane e assegnazione turni.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT (email/password)

## User Personas
- HR Manager / Responsabile turni che gestisce il personale e i turni

## Core Requirements
- Anagrafica dipendenti (nome, cognome, CF, stato attivo/inattivo, note)
- Gestione festività (italiane pre-caricate + personalizzate)
- Assegnazione turni: Mattina (07-15), Centrale (10-17), Pomeriggio (14-22), pausa 30 min
- Calendario con visualizzazione turni e festività
- Autenticazione JWT

## What's Been Implemented (Feb 2026)
- [x] JWT Auth (login/register)
- [x] Dashboard con metriche (dipendenti attivi, turni oggi, festività)
- [x] Anagrafica CRUD completa con toggle attivo/inattivo e note
- [x] Gestione festività CRUD + seed festività italiane
- [x] Assegnazione turni con calendario mensile
- [x] Pagina calendario con visualizzazione turni e festività
- [x] Validazione: dipendente inattivo non può essere assegnato a turni
- [x] Dark theme completo
- [x] Test: 100% backend + frontend

## Prioritized Backlog
### P0 (Critical)
- (none - MVP complete)

### P1 (Important)
- Export turni in PDF/Excel
- Gestione turni ricorrenti (es: ogni lunedì)
- Calcolo ore lavorate per dipendente

### P2 (Nice to have)
- Notifiche email per turni assegnati
- Vista settimanale dei turni
- Report mensile automatico
- Stampa calendario turni
- Multi-sede support

## Next Tasks
- Aggiungere Pasqua e Pasquetta (date variabili) alle festività
- Export dati turni
- Statistiche mensili per dipendente
