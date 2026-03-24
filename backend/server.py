from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'turniguard-secret-key-2026')
JWT_ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MODELS ============

class UserRegister(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str

class EmployeeCreate(BaseModel):
    nome: str
    cognome: str
    codice_fiscale: str
    attivo: bool = True
    note: str = ""

class EmployeeUpdate(BaseModel):
    nome: Optional[str] = None
    cognome: Optional[str] = None
    codice_fiscale: Optional[str] = None
    attivo: Optional[bool] = None
    note: Optional[str] = None

class EmployeeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    nome: str
    cognome: str
    codice_fiscale: str
    attivo: bool
    note: str
    created_at: str

class HolidayCreate(BaseModel):
    nome: str
    data: str  # format: YYYY-MM-DD
    ricorrente: bool = True  # recurring yearly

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
    data: str  # YYYY-MM-DD
    tipo: str  # mattina, centrale, pomeriggio

class ShiftResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    employee_id: str
    employee_nome: str
    employee_cognome: str
    data: str
    tipo: str

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc).timestamp() + 86400 * 7  # 7 days
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token scaduto")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token non valido")

# ============ AUTH ROUTES ============

@api_router.post("/auth/register")
async def register(user: UserRegister):
    existing = await db.users.find_one({"email": user.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email già registrata")
    
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": user.email,
        "name": user.name,
        "password": hash_password(user.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(doc)
    token = create_token(user_id, user.email)
    return {"token": token, "user": {"id": user_id, "email": user.email, "name": user.name}}

@api_router.post("/auth/login")
async def login(user: UserLogin):
    found = await db.users.find_one({"email": user.email}, {"_id": 0})
    if not found or not verify_password(user.password, found["password"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    
    token = create_token(found["id"], found["email"])
    return {"token": token, "user": {"id": found["id"], "email": found["email"], "name": found["name"]}}

@api_router.get("/auth/me")
async def get_me(current_user=Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Utente non trovato")
    return user

# ============ EMPLOYEE ROUTES ============

@api_router.get("/employees", response_model=List[EmployeeResponse])
async def get_employees(current_user=Depends(get_current_user)):
    employees = await db.employees.find({}, {"_id": 0}).sort("cognome", 1).to_list(1000)
    return employees

@api_router.post("/employees", response_model=EmployeeResponse)
async def create_employee(emp: EmployeeCreate, current_user=Depends(get_current_user)):
    existing = await db.employees.find_one({"codice_fiscale": emp.codice_fiscale}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Codice fiscale già presente")
    
    doc = {
        "id": str(uuid.uuid4()),
        "nome": emp.nome,
        "cognome": emp.cognome,
        "codice_fiscale": emp.codice_fiscale.upper(),
        "attivo": emp.attivo,
        "note": emp.note,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.employees.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/employees/{employee_id}", response_model=EmployeeResponse)
async def update_employee(employee_id: str, emp: EmployeeUpdate, current_user=Depends(get_current_user)):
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
async def delete_employee(employee_id: str, current_user=Depends(get_current_user)):
    result = await db.employees.delete_one({"id": employee_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    # Also delete shifts for this employee
    await db.shifts.delete_many({"employee_id": employee_id})
    return {"message": "Dipendente eliminato"}

@api_router.patch("/employees/{employee_id}/toggle")
async def toggle_employee(employee_id: str, current_user=Depends(get_current_user)):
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
async def seed_holidays(current_user=Depends(get_current_user)):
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
async def get_holidays(current_user=Depends(get_current_user)):
    holidays = await db.holidays.find({}, {"_id": 0}).sort("data", 1).to_list(1000)
    return holidays

@api_router.post("/holidays", response_model=HolidayResponse)
async def create_holiday(holiday: HolidayCreate, current_user=Depends(get_current_user)):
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
async def update_holiday(holiday_id: str, holiday: HolidayUpdate, current_user=Depends(get_current_user)):
    update_data = {k: v for k, v in holiday.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    
    result = await db.holidays.update_one({"id": holiday_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Festività non trovata")
    
    updated = await db.holidays.find_one({"id": holiday_id}, {"_id": 0})
    return updated

@api_router.delete("/holidays/{holiday_id}")
async def delete_holiday(holiday_id: str, current_user=Depends(get_current_user)):
    result = await db.holidays.delete_one({"id": holiday_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Festività non trovata")
    return {"message": "Festività eliminata"}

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
async def get_shifts(data: Optional[str] = None, employee_id: Optional[str] = None, current_user=Depends(get_current_user)):
    query = {}
    if data:
        query["data"] = data
    if employee_id:
        query["employee_id"] = employee_id
    
    shifts = await db.shifts.find(query, {"_id": 0}).sort("data", 1).to_list(5000)
    return shifts

@api_router.get("/shifts/month")
async def get_shifts_by_month(year: int, month: int, current_user=Depends(get_current_user)):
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

@api_router.post("/shifts", response_model=ShiftResponse)
async def create_shift(shift: ShiftCreate, current_user=Depends(get_current_user)):
    if shift.tipo not in SHIFT_TYPES:
        raise HTTPException(status_code=400, detail="Tipo turno non valido")
    
    # Check employee exists and is active
    emp = await db.employees.find_one({"id": shift.employee_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Dipendente non trovato")
    if not emp["attivo"]:
        raise HTTPException(status_code=400, detail="Il dipendente non è attivo e non può essere assegnato a turni")
    
    # Check if employee already has a shift on this date
    existing = await db.shifts.find_one(
        {"employee_id": shift.employee_id, "data": shift.data},
        {"_id": 0}
    )
    if existing:
        raise HTTPException(status_code=400, detail="Il dipendente ha già un turno assegnato per questa data")
    
    doc = {
        "id": str(uuid.uuid4()),
        "employee_id": shift.employee_id,
        "employee_nome": emp["nome"],
        "employee_cognome": emp["cognome"],
        "data": shift.data,
        "tipo": shift.tipo
    }
    await db.shifts.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.delete("/shifts/{shift_id}")
async def delete_shift(shift_id: str, current_user=Depends(get_current_user)):
    result = await db.shifts.delete_one({"id": shift_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Turno non trovato")
    return {"message": "Turno eliminato"}

# ============ DASHBOARD STATS ============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    total_employees = await db.employees.count_documents({})
    active_employees = await db.employees.count_documents({"attivo": True})
    inactive_employees = total_employees - active_employees
    today_shifts = await db.shifts.count_documents({"data": today})
    total_holidays = await db.holidays.count_documents({})
    
    # Get today's shifts details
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

@api_router.get("/")
async def root():
    return {"message": "TurniGuard API"}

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
