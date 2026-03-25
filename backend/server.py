from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MODELS ============

class EmployeeCreate(BaseModel):
    nome: str
    cognome: str
    codice_fiscale: str
    ore_contrattuali: str = ""
    servizio: str = ""
    attivo: bool = True
    note: str = ""

class EmployeeUpdate(BaseModel):
    nome: Optional[str] = None
    cognome: Optional[str] = None
    codice_fiscale: Optional[str] = None
    ore_contrattuali: Optional[str] = None
    servizio: Optional[str] = None
    attivo: Optional[bool] = None
    note: Optional[str] = None

class EmployeeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    nome: str
    cognome: str
    codice_fiscale: str
    ore_contrattuali: str = ""
    servizio: str = ""
    attivo: bool
    note: str
    created_at: str

class HolidayCreate(BaseModel):
    nome: str
    data: str  # format: YYYY-MM-DD
    ricorrente: bool = True

class HolidayUpdate(BaseModel):
    nome: Optional[str] = None
    data: Optional[str] = None
    ricorrente: Optional[bool] = None

class HolidayResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    nome: str
    data: str
    ricorrente: bool

class ShiftCreate(BaseModel):
    employee_id: str
    data: Optional[str] = None  # YYYY-MM-DD single day
    data_inizio: Optional[str] = None  # YYYY-MM-DD range start
    data_fine: Optional[str] = None  # YYYY-MM-DD range end
    tipo: str

class ShiftResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    employee_id: str
    employee_nome: str
    employee_cognome: str
    data: str
    tipo: str
    permesso_tipo: Optional[str] = None
    permesso_durata_minuti: Optional[int] = None
    ore_extra_minuti: Optional[int] = None

class ServiceCreate(BaseModel):
    cdc: str
    tipo_servizio: str
    servizio: str
    indirizzo: str = ""
    lat: Optional[float] = None
    lng: Optional[float] = None

class ServiceUpdate(BaseModel):
    cdc: Optional[str] = None
    tipo_servizio: Optional[str] = None
    servizio: Optional[str] = None
    indirizzo: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None

class ServiceResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    cdc: str
    tipo_servizio: str
    servizio: str
    indirizzo: str = ""
    lat: Optional[float] = None
    lng: Optional[float] = None

class CdcCreate(BaseModel):
    codice: str
    descrizione: str

class CdcUpdate(BaseModel):
    codice: Optional[str] = None
    descrizione: Optional[str] = None

class CdcResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    codice: str
    descrizione: str

class AbsenceCreate(BaseModel):
    employee_id: str
    tipo: str  # ferie, permesso, malattia
    data_inizio: str  # YYYY-MM-DD
    data_fine: str  # YYYY-MM-DD

class AbsenceResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    employee_id: str
    employee_nome: str
    employee_cognome: str
    tipo: str
    data_inizio: str
    data_fine: str

class ShiftTypeCreate(BaseModel):
    nome: str
    ora_inizio: str  # HH:MM
    ora_fine: str    # HH:MM
    tipo_servizio: str  # SSN or LP

class ShiftTypeUpdate(BaseModel):
    nome: Optional[str] = None
    ora_inizio: Optional[str] = None
    ora_fine: Optional[str] = None
    tipo_servizio: Optional[str] = None

class ShiftTypeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    nome: str
    ora_inizio: str
    ora_fine: str
    tipo_servizio: str
    ore_totali: float

# ============ EMPLOYEE ROUTES ============

@api_router.get("/employees", response_model=List[EmployeeResponse])
async def get_employees():
    employees = await db.employees.find({}, {"_id": 0}).sort("cognome", 1).to_list(1000)
    return employees

@api_router.post("/employees", response_model=EmployeeResponse)
async def create_employee(emp: EmployeeCreate):
    existing = await db.employees.find_one({"codice_fiscale": emp.codice_fiscale.upper()}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Codice fiscale già presente")
    
    doc = {
        "id": str(uuid.uuid4()),
        "nome": emp.nome,
        "cognome": emp.cognome,
        "codice_fiscale": emp.codice_fiscale.upper(),
        "ore_contrattuali": emp.ore_contrattuali,
        "servizio": emp.servizio,
        "attivo": emp.attivo,
        "note": emp.note,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.employees.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/employees/{employee_id}", response_model=EmployeeResponse)
async def update_employee(employee_id: str, emp: EmployeeUpdate):
    update_data = {k: v for k, v in emp.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    
    if "codice_fiscale" in update_data:
        update_data["codice_fiscale"] = update_data["codice_fiscale"].upper()
    
    result = await db.employees.update_one({"id": employee_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    
    updated = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    return updated

@api_router.delete("/employees/{employee_id}")
async def delete_employee(employee_id: str):
    result = await db.employees.delete_one({"id": employee_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    await db.shifts.delete_many({"employee_id": employee_id})
    return {"message": "Dipendente eliminato"}

@api_router.patch("/employees/{employee_id}/toggle")
async def toggle_employee(employee_id: str):
    emp = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    
    new_status = not emp["attivo"]
    await db.employees.update_one({"id": employee_id}, {"$set": {"attivo": new_status}})
    return {"attivo": new_status}

# ============ HOLIDAY ROUTES ============

ITALIAN_HOLIDAYS = [
    {"nome": "Capodanno", "data": "01-01", "ricorrente": True},
    {"nome": "Epifania", "data": "01-06", "ricorrente": True},
    {"nome": "Festa della Liberazione", "data": "04-25", "ricorrente": True},
    {"nome": "Festa del Lavoro", "data": "05-01", "ricorrente": True},
    {"nome": "Festa della Repubblica", "data": "06-02", "ricorrente": True},
    {"nome": "Ferragosto", "data": "08-15", "ricorrente": True},
    {"nome": "Ognissanti", "data": "11-01", "ricorrente": True},
    {"nome": "Immacolata Concezione", "data": "12-08", "ricorrente": True},
    {"nome": "Natale", "data": "12-25", "ricorrente": True},
    {"nome": "Santo Stefano", "data": "12-26", "ricorrente": True},
]

@api_router.post("/holidays/seed")
async def seed_holidays():
    count = await db.holidays.count_documents({})
    if count > 0:
        return {"message": "Festività già presenti", "count": count}
    
    year = datetime.now(timezone.utc).year
    docs = []
    for h in ITALIAN_HOLIDAYS:
        docs.append({
            "id": str(uuid.uuid4()),
            "nome": h["nome"],
            "data": f"{year}-{h['data']}",
            "ricorrente": h["ricorrente"]
        })
    await db.holidays.insert_many(docs)
    return {"message": f"Inserite {len(docs)} festività", "count": len(docs)}

@api_router.get("/holidays", response_model=List[HolidayResponse])
async def get_holidays():
    holidays = await db.holidays.find({}, {"_id": 0}).sort("data", 1).to_list(1000)
    return holidays

@api_router.post("/holidays", response_model=HolidayResponse)
async def create_holiday(holiday: HolidayCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "nome": holiday.nome,
        "data": holiday.data,
        "ricorrente": holiday.ricorrente
    }
    await db.holidays.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/holidays/{holiday_id}", response_model=HolidayResponse)
async def update_holiday(holiday_id: str, holiday: HolidayUpdate):
    update_data = {k: v for k, v in holiday.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    
    result = await db.holidays.update_one({"id": holiday_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Festività non trovata")
    
    updated = await db.holidays.find_one({"id": holiday_id}, {"_id": 0})
    return updated

@api_router.delete("/holidays/{holiday_id}")
async def delete_holiday(holiday_id: str):
    result = await db.holidays.delete_one({"id": holiday_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Festività non trovata")
    return {"message": "Festività eliminata"}

# ============ CDC ROUTES ============

@api_router.get("/cdc", response_model=List[CdcResponse])
async def get_cdc():
    cdc_list = await db.cdc.find({}, {"_id": 0}).sort("codice", 1).to_list(1000)
    return cdc_list

@api_router.post("/cdc", response_model=CdcResponse)
async def create_cdc(cdc: CdcCreate):
    existing = await db.cdc.find_one({"codice": cdc.codice}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Codice CDC già presente")
    doc = {
        "id": str(uuid.uuid4()),
        "codice": cdc.codice,
        "descrizione": cdc.descrizione
    }
    await db.cdc.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/cdc/{cdc_id}", response_model=CdcResponse)
async def update_cdc(cdc_id: str, cdc: CdcUpdate):
    update_data = {k: v for k, v in cdc.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    result = await db.cdc.update_one({"id": cdc_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="CDC non trovato")
    updated = await db.cdc.find_one({"id": cdc_id}, {"_id": 0})
    return updated

@api_router.delete("/cdc/{cdc_id}")
async def delete_cdc(cdc_id: str):
    result = await db.cdc.delete_one({"id": cdc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="CDC non trovato")
    return {"message": "CDC eliminato"}

# ============ SERVICE ROUTES ============

@api_router.get("/services", response_model=List[ServiceResponse])
async def get_services():
    services = await db.services.find({}, {"_id": 0}).sort("servizio", 1).to_list(1000)
    return services

@api_router.post("/services", response_model=ServiceResponse)
async def create_service(svc: ServiceCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "cdc": svc.cdc,
        "tipo_servizio": svc.tipo_servizio,
        "servizio": svc.servizio,
        "indirizzo": svc.indirizzo,
        "lat": svc.lat,
        "lng": svc.lng
    }
    await db.services.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/services/{service_id}", response_model=ServiceResponse)
async def update_service(service_id: str, svc: ServiceUpdate):
    update_data = {k: v for k, v in svc.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    
    result = await db.services.update_one({"id": service_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    
    updated = await db.services.find_one({"id": service_id}, {"_id": 0})
    return updated

@api_router.delete("/services/{service_id}")
async def delete_service(service_id: str):
    result = await db.services.delete_one({"id": service_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    return {"message": "Servizio eliminato"}

# ============ SHIFT TYPE ROUTES (Anagrafica Turni) ============

def calc_hours(ora_inizio: str, ora_fine: str) -> float:
    h1, m1 = map(int, ora_inizio.split(':'))
    h2, m2 = map(int, ora_fine.split(':'))
    total_min = (h2 * 60 + m2) - (h1 * 60 + m1)
    if total_min < 0:
        total_min += 24 * 60
    total_min -= 30  # pausa 30 minuti
    if total_min < 0:
        total_min = 0
    return round(total_min / 60, 2)

@api_router.get("/shift-types", response_model=List[ShiftTypeResponse])
async def get_shift_types_list():
    items = await db.shift_types.find({}, {"_id": 0}).sort("nome", 1).to_list(1000)
    for item in items:
        item["ore_totali"] = calc_hours(item["ora_inizio"], item["ora_fine"])
    return items

@api_router.post("/shift-types", response_model=ShiftTypeResponse)
async def create_shift_type(st: ShiftTypeCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "nome": st.nome,
        "ora_inizio": st.ora_inizio,
        "ora_fine": st.ora_fine,
        "tipo_servizio": st.tipo_servizio,
        "ore_totali": calc_hours(st.ora_inizio, st.ora_fine)
    }
    await db.shift_types.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/shift-types/{st_id}", response_model=ShiftTypeResponse)
async def update_shift_type(st_id: str, st: ShiftTypeUpdate):
    update_data = {k: v for k, v in st.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    if "ora_inizio" in update_data or "ora_fine" in update_data:
        current = await db.shift_types.find_one({"id": st_id}, {"_id": 0})
        if current:
            inizio = update_data.get("ora_inizio", current["ora_inizio"])
            fine = update_data.get("ora_fine", current["ora_fine"])
            update_data["ore_totali"] = calc_hours(inizio, fine)
    result = await db.shift_types.update_one({"id": st_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Tipo turno non trovato")
    updated = await db.shift_types.find_one({"id": st_id}, {"_id": 0})
    updated["ore_totali"] = calc_hours(updated["ora_inizio"], updated["ora_fine"])
    return updated

@api_router.delete("/shift-types/{st_id}")
async def delete_shift_type(st_id: str):
    result = await db.shift_types.delete_one({"id": st_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tipo turno non trovato")
    return {"message": "Tipo turno eliminato"}

# ============ ABSENCE ROUTES ============

ABSENCE_TYPES = {
    "ferie": {"label": "Ferie"},
    "permesso": {"label": "Permesso"},
    "malattia": {"label": "Malattia"},
}

@api_router.get("/absences/types")
async def get_absence_types():
    return ABSENCE_TYPES

@api_router.get("/absences", response_model=List[AbsenceResponse])
async def get_absences(employee_id: Optional[str] = None):
    query = {}
    if employee_id:
        query["employee_id"] = employee_id
    absences = await db.absences.find(query, {"_id": 0}).sort("data_inizio", 1).to_list(5000)
    return absences

@api_router.get("/absences/month")
async def get_absences_by_month(year: int, month: int):
    start = f"{year}-{month:02d}-01"
    if month == 12:
        end = f"{year + 1}-01-01"
    else:
        end = f"{year}-{month + 1:02d}-01"
    absences = await db.absences.find(
        {"$or": [
            {"data_inizio": {"$gte": start, "$lt": end}},
            {"data_fine": {"$gte": start, "$lt": end}},
            {"data_inizio": {"$lt": start}, "data_fine": {"$gte": start}}
        ]},
        {"_id": 0}
    ).to_list(5000)
    return absences

@api_router.post("/absences", response_model=AbsenceResponse)
async def create_absence(absence: AbsenceCreate):
    if absence.tipo not in ABSENCE_TYPES:
        raise HTTPException(status_code=400, detail="Tipo assenza non valido")
    if absence.data_fine < absence.data_inizio:
        raise HTTPException(status_code=400, detail="La data fine non può essere precedente alla data inizio")
    
    emp = await db.employees.find_one({"id": absence.employee_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    
    doc = {
        "id": str(uuid.uuid4()),
        "employee_id": absence.employee_id,
        "employee_nome": emp["nome"],
        "employee_cognome": emp["cognome"],
        "tipo": absence.tipo,
        "data_inizio": absence.data_inizio,
        "data_fine": absence.data_fine
    }
    await db.absences.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.delete("/absences/{absence_id}")
async def delete_absence(absence_id: str):
    result = await db.absences.delete_one({"id": absence_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Assenza non trovata")
    return {"message": "Assenza eliminata"}

# ============ SHIFT ROUTES ============

SHIFT_TYPES = {
    "mattina": {"label": "Mattina", "orario": "07:00 - 15:00", "pausa": "30 min"},
    "centrale": {"label": "Centrale", "orario": "10:00 - 17:00", "pausa": "30 min"},
    "pomeriggio": {"label": "Pomeriggio", "orario": "14:00 - 22:00", "pausa": "30 min"},
}

@api_router.get("/shifts/types")
async def get_shift_types():
    return SHIFT_TYPES

@api_router.get("/shifts", response_model=List[ShiftResponse])
async def get_shifts(data: Optional[str] = None, employee_id: Optional[str] = None):
    query = {}
    if data:
        query["data"] = data
    if employee_id:
        query["employee_id"] = employee_id
    
    shifts = await db.shifts.find(query, {"_id": 0}).sort("data", 1).to_list(5000)
    return shifts

@api_router.get("/shifts/month")
async def get_shifts_by_month(year: int, month: int):
    start = f"{year}-{month:02d}-01"
    if month == 12:
        end = f"{year + 1}-01-01"
    else:
        end = f"{year}-{month + 1:02d}-01"
    
    shifts = await db.shifts.find(
        {"data": {"$gte": start, "$lt": end}},
        {"_id": 0}
    ).to_list(5000)
    return shifts

@api_router.post("/shifts")
async def create_shift(shift: ShiftCreate):
    from datetime import timedelta
    
    emp = await db.employees.find_one({"id": shift.employee_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    if not emp["attivo"]:
        raise HTTPException(status_code=400, detail="Il dipendente non è attivo e non può essere assegnato a turni")
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    if shift.data_inizio and shift.data_fine:
        start = datetime.strptime(shift.data_inizio, "%Y-%m-%d")
        end = datetime.strptime(shift.data_fine, "%Y-%m-%d")
        if end < start:
            raise HTTPException(status_code=400, detail="La data fine non può essere precedente alla data inizio")
        dates = []
        current = start
        while current <= end:
            dates.append(current.strftime("%Y-%m-%d"))
            current += timedelta(days=1)
    elif shift.data:
        dates = [shift.data]
    else:
        dates = [today]
    
    created = []
    skipped = 0
    for d in dates:
        existing = await db.shifts.find_one(
            {"employee_id": shift.employee_id, "data": d},
            {"_id": 0}
        )
        if existing:
            skipped += 1
            continue
        # Check absence conflict
        absence = await db.absences.find_one(
            {"employee_id": shift.employee_id, "data_inizio": {"$lte": d}, "data_fine": {"$gte": d}},
            {"_id": 0}
        )
        if absence:
            tipo_label = {"ferie": "Ferie", "permesso": "Permesso", "malattia": "Malattia"}.get(absence.get("tipo"), absence.get("tipo", ""))
            raise HTTPException(
                status_code=400,
                detail=f"Il dipendente risulta assente ({tipo_label}) per il giorno {d}. Impossibile assegnare il turno."
            )
        doc = {
            "id": str(uuid.uuid4()),
            "employee_id": shift.employee_id,
            "employee_nome": emp["nome"],
            "employee_cognome": emp["cognome"],
            "data": d,
            "tipo": shift.tipo
        }
        await db.shifts.insert_one(doc)
        del doc["_id"]
        created.append(doc)
    
    if not created and skipped > 0:
        raise HTTPException(status_code=400, detail=f"Il dipendente ha già turni assegnati per le date selezionate")
    
    if len(created) == 1:
        return created[0]
    
    return {"message": f"Creati {len(created)} turni" + (f" ({skipped} già esistenti)" if skipped else ""), "count": len(created)}

@api_router.delete("/shifts/{shift_id}")
async def delete_shift(shift_id: str):
    result = await db.shifts.delete_one({"id": shift_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Turno non trovato")
    return {"message": "Turno eliminato"}

class ShiftUpdate(BaseModel):
    employee_id: Optional[str] = None
    tipo: Optional[str] = None
    data_inizio: Optional[str] = None
    data_fine: Optional[str] = None
    permesso_tipo: Optional[str] = None
    permesso_durata_minuti: Optional[int] = None
    ore_extra_minuti: Optional[int] = None

@api_router.put("/shifts/{shift_id}")
async def update_shift(shift_id: str, shift: ShiftUpdate):
    from datetime import timedelta
    
    existing = await db.shifts.find_one({"id": shift_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Turno non trovato")
    
    emp_id = shift.employee_id or existing["employee_id"]
    tipo = shift.tipo or existing["tipo"]
    data_inizio = shift.data_inizio or existing["data"]
    data_fine = shift.data_fine or data_inizio
    permesso_tipo = shift.permesso_tipo
    permesso_durata_minuti = shift.permesso_durata_minuti
    ore_extra_minuti = shift.ore_extra_minuti
    
    # Resolve employee
    emp = await db.employees.find_one({"id": emp_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    if not emp["attivo"]:
        raise HTTPException(status_code=400, detail="Il dipendente non è attivo")
    
    if data_fine < data_inizio:
        raise HTTPException(status_code=400, detail="La data fine non può essere precedente alla data inizio")
    
    # Delete original shift
    await db.shifts.delete_one({"id": shift_id})
    
    # Generate date range
    start = datetime.strptime(data_inizio, "%Y-%m-%d")
    end = datetime.strptime(data_fine, "%Y-%m-%d")
    dates = []
    current = start
    while current <= end:
        dates.append(current.strftime("%Y-%m-%d"))
        current += timedelta(days=1)
    
    created = []
    skipped = 0
    for d in dates:
        conflict = await db.shifts.find_one(
            {"employee_id": emp_id, "data": d},
            {"_id": 0}
        )
        if conflict:
            skipped += 1
            continue
        # Check absence conflict
        absence = await db.absences.find_one(
            {"employee_id": emp_id, "data_inizio": {"$lte": d}, "data_fine": {"$gte": d}},
            {"_id": 0}
        )
        if absence:
            tipo_label = {"ferie": "Ferie", "permesso": "Permesso", "malattia": "Malattia"}.get(absence.get("tipo"), absence.get("tipo", ""))
            raise HTTPException(
                status_code=400,
                detail=f"Il dipendente risulta assente ({tipo_label}) per il giorno {d}. Impossibile assegnare il turno."
            )
        doc = {
            "id": str(uuid.uuid4()),
            "employee_id": emp_id,
            "employee_nome": emp["nome"],
            "employee_cognome": emp["cognome"],
            "data": d,
            "tipo": tipo,
            "permesso_tipo": permesso_tipo,
            "permesso_durata_minuti": permesso_durata_minuti,
            "ore_extra_minuti": ore_extra_minuti
        }
        await db.shifts.insert_one(doc)
        del doc["_id"]
        created.append(doc)
    
    if not created and skipped > 0:
        raise HTTPException(status_code=400, detail=f"Il dipendente ha già turni assegnati per tutte le date selezionate ({skipped} conflitti)")
    
    msg = f"Aggiornato: {len(created)} turni"
    if skipped > 0:
        msg += f" ({skipped} date saltate per conflitti)"
    return {"message": msg, "count": len(created)}

# ============ DASHBOARD STATS ============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    total_employees = await db.employees.count_documents({})
    active_employees = await db.employees.count_documents({"attivo": True})
    inactive_employees = total_employees - active_employees
    today_shifts = await db.shifts.count_documents({"data": today})
    total_holidays = await db.holidays.count_documents({})
    
    today_shift_list = await db.shifts.find({"data": today}, {"_id": 0}).to_list(100)
    
    return {
        "total_employees": total_employees,
        "active_employees": active_employees,
        "inactive_employees": inactive_employees,
        "today_shifts": today_shifts,
        "total_holidays": total_holidays,
        "today_shift_list": today_shift_list,
        "today": today
    }

# ============ APP SETUP ============

# ============ REPORT ROUTES ============

@api_router.get("/reports/monthly-hours")
async def report_monthly_hours(year: int, month: int):
    start = f"{year}-{month:02d}-01"
    if month == 12:
        end = f"{year + 1}-01-01"
    else:
        end = f"{year}-{month + 1:02d}-01"
    
    shifts = await db.shifts.find(
        {"data": {"$gte": start, "$lt": end}},
        {"_id": 0}
    ).to_list(10000)
    
    shift_types = {}
    for st in await db.shift_types.find({}, {"_id": 0}).to_list(1000):
        st["ore_totali"] = calc_hours(st["ora_inizio"], st["ora_fine"])
        shift_types[st["nome"]] = st
    
    employees = {}
    for emp in await db.employees.find({}, {"_id": 0}).to_list(5000):
        employees[emp["id"]] = emp
    
    emp_hours = {}
    for s in shifts:
        eid = s["employee_id"]
        st = shift_types.get(s.get("tipo", ""), {})
        ore = st.get("ore_totali", 0)
        # Subtract permission duration if present
        permesso_min = s.get("permesso_durata_minuti") or 0
        extra_min = s.get("ore_extra_minuti") or 0
        ore_nette = round(ore - (permesso_min / 60) + (extra_min / 60), 2)
        if eid not in emp_hours:
            emp_data = employees.get(eid, {})
            emp_hours[eid] = {
                "employee_id": eid,
                "cognome": emp_data.get("cognome", ""),
                "nome": emp_data.get("nome", ""),
                "ore_contrattuali": emp_data.get("ore_contrattuali", ""),
                "servizio": emp_data.get("servizio", ""),
                "turni": 0,
                "ore_totali": 0,
                "ore_permessi": 0,
                "ore_extra": 0,
                "dettaglio_turni": {}
            }
        emp_hours[eid]["turni"] += 1
        emp_hours[eid]["ore_totali"] = round(emp_hours[eid]["ore_totali"] + ore_nette, 2)
        emp_hours[eid]["ore_permessi"] = round(emp_hours[eid]["ore_permessi"] + (permesso_min / 60), 2)
        emp_hours[eid]["ore_extra"] = round(emp_hours[eid]["ore_extra"] + (extra_min / 60), 2)
        tipo_nome = s.get("tipo", "Altro")
        emp_hours[eid]["dettaglio_turni"][tipo_nome] = emp_hours[eid]["dettaglio_turni"].get(tipo_nome, 0) + 1
    
    result = sorted(emp_hours.values(), key=lambda x: x["cognome"])
    return result


@api_router.get("/reports/absence-hours")
async def report_absence_hours(year: int, month: int):
    from datetime import date, timedelta
    
    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1)
    else:
        month_end = date(year, month + 1, 1)
    
    start_str = month_start.isoformat()
    end_str = month_end.isoformat()
    
    absences = await db.absences.find(
        {"$or": [
            {"data_inizio": {"$gte": start_str, "$lt": end_str}},
            {"data_fine": {"$gte": start_str, "$lt": end_str}},
            {"data_inizio": {"$lt": start_str}, "data_fine": {"$gte": start_str}}
        ]},
        {"_id": 0}
    ).to_list(10000)
    
    employees = {}
    for emp in await db.employees.find({}, {"_id": 0}).to_list(5000):
        employees[emp["id"]] = emp
    
    emp_absences = {}
    for a in absences:
        eid = a["employee_id"]
        if eid not in emp_absences:
            emp_data = employees.get(eid, {})
            emp_absences[eid] = {
                "employee_id": eid,
                "cognome": emp_data.get("cognome", ""),
                "nome": emp_data.get("nome", ""),
                "servizio": emp_data.get("servizio", ""),
                "ferie": 0,
                "permesso": 0,
                "malattia": 0,
                "totale_giorni": 0
            }
        
        a_start = date.fromisoformat(a["data_inizio"])
        a_end = date.fromisoformat(a["data_fine"])
        eff_start = max(a_start, month_start)
        eff_end = min(a_end, month_end - timedelta(days=1))
        if eff_start <= eff_end:
            days = (eff_end - eff_start).days + 1
            tipo = a.get("tipo", "")
            if tipo in emp_absences[eid]:
                emp_absences[eid][tipo] += days
            emp_absences[eid]["totale_giorni"] += days
    
    result = sorted(emp_absences.values(), key=lambda x: x["cognome"])
    return result


@api_router.get("/")
async def root():
    return {"message": "TurniFy API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
